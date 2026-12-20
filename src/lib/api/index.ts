/*
 * API service layer. Every screen talks to the data through these functions only.
 * Today they run against sample data in the browser; each one names the REST endpoint
 * it maps to, so it can be swapped for a fetch() call to the Express backend later.
 * The role and ownership checks here mirror what the backend middleware must enforce.
 */
import {
  canStudentAccess,
  scoreAttempt,
  studentStatus,
  violationOutcome,
  windowStatus,
  YEARS,
  DEPARTMENTS,
} from "../rules";
import {
  assessmentSchema,
  firstIssue,
  questionSchema,
  registerSchema,
  settingsSchema,
  studentUpdateSchema,
  type AssessmentInput,
  type QuestionInput,
  type RegisterInput,
  type StudentUpdateInput,
} from "../schemas";
import type {
  Assessment,
  Attempt,
  ExamQuestion,
  ProctorEventType,
  ProctorLog,
  PublicUser,
  Question,
  Result,
  Role,
  Settings,
  StudentAssessmentStatus,
  SubmitReason,
  User,
  WindowStatus,
  Year,
} from "../types";
import type { Db } from "./seed";
import { db, newId, persist, resetDb, sessionUser, setSession, toPublic } from "./store";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const wait = () => new Promise<void>((r) => setTimeout(r, 120));
const nowIso = () => new Date().toISOString();

function requireUser(role?: Role): User {
  const u = sessionUser();
  if (!u) throw new ApiError(401, "Please sign in to continue.");
  if (role && u.role !== role) throw new ApiError(403, "You do not have permission to do that.");
  return u;
}
function find<T extends { id: string }>(list: T[], id: string, what: string): T {
  const x = list.find((i) => i.id === id);
  if (!x) throw new ApiError(404, `${what} not found.`);
  return x;
}

export interface Performer {
  studentId: string;
  name: string;
  year: Year | null;
  department: string;
  score: number;
  tests: number;
  rank: number;
}
function leaderboard(d: Db): Performer[] {
  const best = new Map<string, Map<string, number>>();
  for (const r of d.results) {
    const m = best.get(r.studentId) ?? new Map<string, number>();
    m.set(r.assessmentId, Math.max(m.get(r.assessmentId) ?? 0, r.percentage));
    best.set(r.studentId, m);
  }
  const rows: Performer[] = [];
  for (const u of d.users) {
    const m = best.get(u.id);
    if (u.role !== "student" || !u.active || !m || m.size === 0) continue;
    const vals = [...m.values()];
    const score = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
    rows.push({
      studentId: u.id,
      name: u.name,
      year: u.year,
      department: u.department,
      score,
      tests: vals.length,
      rank: 0,
    });
  }
  rows.sort((a, b) => b.score - a.score || b.tests - a.tests || a.name.localeCompare(b.name));
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}
const avg = (xs: number[]) =>
  xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0;

function finalize(d: Db, attempt: Attempt, reason: SubmitReason): Result {
  const existing = d.results.find((r) => r.attemptId === attempt.id);
  if (existing) return existing;
  const a = find(d.assessments, attempt.assessmentId, "Assessment");
  const qs = d.questions.filter((q) => q.assessmentId === a.id);
  const score = scoreAttempt(qs, attempt.answers, a.negativeMarks, d.settings.passPercentage);
  attempt.status = "submitted";
  attempt.submitReason = reason;
  attempt.submittedAt = nowIso();
  const result: Result = {
    id: newId("res"),
    attemptId: attempt.id,
    assessmentId: a.id,
    studentId: attempt.studentId,
    ...score,
    submittedAt: attempt.submittedAt,
  };
  d.results.push(result);
  return result;
}
/** Closes attempts whose time ran out while the student was away. */
function sweep(d: Db) {
  const t = Date.now();
  let changed = false;
  for (const at of d.attempts) {
    if (at.status === "in_progress" && new Date(at.deadline).getTime() + 5000 < t) {
      finalize(d, at, "timeout");
      changed = true;
    }
  }
  if (changed) persist();
}
const submittedCount = (d: Db, studentId: string, assessmentId: string) =>
  d.attempts.filter(
    (x) => x.studentId === studentId && x.assessmentId === assessmentId && x.status === "submitted",
  ).length;

/* ───────────── Auth ───────────── */

/** GET /api/auth/me */
export function currentUser(): PublicUser | null {
  const u = sessionUser();
  return u ? toPublic(u) : null;
}

/** POST /api/auth/login */
export async function login(email: string, password: string, role: Role): Promise<PublicUser> {
  await wait();
  const u = db().users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
  if (!u || u.password !== password || u.role !== role)
    throw new ApiError(401, "Incorrect email or password.");
  if (!u.active)
    throw new ApiError(
      403,
      "This account has been deactivated. Please contact your administrator.",
    );
  setSession(u.id);
  return toPublic(u);
}

/** POST /api/auth/register */
export async function register(input: RegisterInput): Promise<PublicUser> {
  await wait();
  const p = registerSchema.safeParse(input);
  if (!p.success) throw new ApiError(400, firstIssue(p.error));
  const d = db();
  const v = p.data;
  if (d.users.some((u) => u.email.toLowerCase() === v.email.toLowerCase()))
    throw new ApiError(409, "An account with this email already exists.");
  if (
    d.users.some((u) => u.rollNumber && u.rollNumber.toLowerCase() === v.rollNumber.toLowerCase())
  )
    throw new ApiError(409, "This roll number is already registered.");
  const u: User = {
    id: newId("stu"),
    role: "student",
    ...v,
    email: v.email.toLowerCase(),
    active: true,
    createdAt: nowIso(),
  };
  d.users.push(u);
  persist();
  setSession(u.id);
  return toPublic(u);
}

/** POST /api/auth/logout */
export async function logout() {
  setSession(null);
}

/** PATCH /api/users/me — students may change only their name; year, roll number and department stay with the admin. */
export async function updateMyProfile(input: {
  name: string;
  email?: string;
}): Promise<PublicUser> {
  await wait();
  const me = requireUser();
  const name = input.name.trim();
  if (name.length < 2) throw new ApiError(400, "Enter your full name.");
  me.name = name.slice(0, 80);
  if (me.role === "admin" && input.email) {
    const email = input.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new ApiError(400, "Enter a valid email address.");
    if (db().users.some((u) => u.id !== me.id && u.email.toLowerCase() === email))
      throw new ApiError(409, "That email is already in use.");
    me.email = email;
  }
  persist();
  return toPublic(me);
}

/** POST /api/users/me/password */
export async function changeMyPassword(current: string, next: string) {
  await wait();
  const me = requireUser();
  if (me.password !== current) throw new ApiError(400, "Your current password is incorrect.");
  if (next.length < 6) throw new ApiError(400, "New password must be at least 6 characters.");
  me.password = next.slice(0, 72);
  persist();
}

/* ───────────── Student ───────────── */

export interface StudentAssessmentRow {
  assessment: Assessment;
  questionCount: number;
  status: StudentAssessmentStatus;
  attemptsUsed: number;
  inProgress: boolean;
  lastResultId: string | null;
  lastPercentage: number | null;
}
function studentRows(d: Db, me: User): StudentAssessmentRow[] {
  const now = new Date();
  return d.assessments
    .filter((a) => canStudentAccess(me, a))
    .map((a) => {
      const mine = d.results
        .filter((r) => r.studentId === me.id && r.assessmentId === a.id)
        .sort((x, y) => y.submittedAt.localeCompare(x.submittedAt));
      const used = submittedCount(d, me.id, a.id);
      return {
        assessment: a,
        questionCount: d.questions.filter((q) => q.assessmentId === a.id).length,
        status: studentStatus(a, used, now),
        attemptsUsed: used,
        inProgress: d.attempts.some(
          (x) => x.studentId === me.id && x.assessmentId === a.id && x.status === "in_progress",
        ),
        lastResultId: mine[0]?.id ?? null,
        lastPercentage: mine[0]?.percentage ?? null,
      };
    })
    .sort((x, y) => x.assessment.startAt.localeCompare(y.assessment.startAt));
}

/** GET /api/assessments?year= — the backend must reject any year other than the student's own. */
export async function listMyAssessments(year: Year): Promise<StudentAssessmentRow[]> {
  await wait();
  const me = requireUser("student");
  if (year !== me.year)
    throw new ApiError(403, "You can only open assessments for your own academic year.");
  const d = db();
  sweep(d);
  return studentRows(d, me);
}

/** GET /api/student/home */
export async function getStudentHome() {
  await wait();
  const me = requireUser("student");
  const d = db();
  sweep(d);
  const rows = studentRows(d, me);
  const board = leaderboard(d);
  const mine = d.results.filter((r) => r.studentId === me.id);
  return {
    user: toPublic(me),
    topPerformers: board.slice(0, 10),
    myRank: board.find((b) => b.studentId === me.id)?.rank ?? null,
    stats: {
      active: rows.filter((r) => r.status === "active").length,
      upcoming: rows.filter((r) => r.status === "upcoming").length,
      completed: new Set(mine.map((r) => r.assessmentId)).size,
      average: avg(mine.map((r) => r.percentage)),
    },
    next: rows.filter((r) => r.status === "active" || r.status === "upcoming").slice(0, 4),
  };
}

export interface ExamPayload {
  assessment: Assessment;
  questions: ExamQuestion[];
  attempt: Attempt | null;
  attemptsUsed: number;
  status: StudentAssessmentStatus;
  proctoring: Pick<Settings, "warningLimit" | "limitAction">;
}
/** GET /api/assessments/:id/exam — questions are sent without the correct answers. */
export async function getExam(assessmentId: string): Promise<ExamPayload> {
  await wait();
  const me = requireUser("student");
  const d = db();
  sweep(d);
  const a = find(d.assessments, assessmentId, "Assessment");
  if (!canStudentAccess(me, a))
    throw new ApiError(403, "This assessment is not assigned to your academic year.");
  const used = submittedCount(d, me.id, a.id);
  return {
    assessment: a,
    questions: d.questions
      .filter((q) => q.assessmentId === a.id)
      .map(({ correctIndex: _hidden, ...q }) => q),
    attempt:
      d.attempts.find(
        (x) => x.studentId === me.id && x.assessmentId === a.id && x.status === "in_progress",
      ) ?? null,
    attemptsUsed: used,
    status: studentStatus(a, used, new Date()),
    proctoring: { warningLimit: d.settings.warningLimit, limitAction: d.settings.limitAction },
  };
}

/** POST /api/assessments/:id/attempts */
export async function startAttempt(assessmentId: string): Promise<Attempt> {
  await wait();
  const me = requireUser("student");
  const d = db();
  sweep(d);
  const a = find(d.assessments, assessmentId, "Assessment");
  if (!canStudentAccess(me, a))
    throw new ApiError(403, "This assessment is not assigned to your academic year.");
  const open = d.attempts.find(
    (x) => x.studentId === me.id && x.assessmentId === a.id && x.status === "in_progress",
  );
  if (open) return open;
  const w = windowStatus(a, new Date());
  if (w === "upcoming") throw new ApiError(400, "This assessment has not started yet.");
  if (w !== "active") throw new ApiError(400, "This assessment is closed.");
  if (submittedCount(d, me.id, a.id) >= a.maxAttempts)
    throw new ApiError(400, "You have used all your attempts for this assessment.");
  if (!d.questions.some((q) => q.assessmentId === a.id))
    throw new ApiError(400, "This assessment has no questions yet.");
  const start = Date.now();
  const deadline = Math.min(start + a.durationMinutes * 60_000, new Date(a.endAt).getTime());
  const at: Attempt = {
    id: newId("att"),
    assessmentId: a.id,
    studentId: me.id,
    startedAt: new Date(start).toISOString(),
    deadline: new Date(deadline).toISOString(),
    submittedAt: null,
    status: "in_progress",
    submitReason: null,
    answers: {},
    marked: [],
    violations: 0,
    flagged: false,
  };
  d.attempts.push(at);
  persist();
  return at;
}

function myOpenAttempt(d: Db, me: User, attemptId: string): Attempt {
  const at = find(d.attempts, attemptId, "Attempt");
  if (at.studentId !== me.id) throw new ApiError(403, "This attempt belongs to another student.");
  return at;
}

/** PUT /api/attempts/:id/answers — called automatically as the student answers. */
export async function saveAnswers(
  attemptId: string,
  answers: Record<string, number>,
  marked: string[],
) {
  const me = requireUser("student");
  const d = db();
  const at = myOpenAttempt(d, me, attemptId);
  if (at.status !== "in_progress") return;
  const valid = new Map(
    d.questions
      .filter((q) => q.assessmentId === at.assessmentId)
      .map((q) => [q.id, q.options.length]),
  );
  const clean: Record<string, number> = {};
  for (const [qid, idx] of Object.entries(answers)) {
    const n = valid.get(qid);
    if (n !== undefined && Number.isInteger(idx) && idx >= 0 && idx < n) clean[qid] = idx;
  }
  at.answers = clean;
  at.marked = marked.filter((id) => valid.has(id));
  persist();
}

/** POST /api/attempts/:id/submit */
export async function submitAttempt(attemptId: string, reason: SubmitReason): Promise<Result> {
  await wait();
  const me = requireUser("student");
  const d = db();
  const at = myOpenAttempt(d, me, attemptId);
  const r = finalize(d, at, reason);
  persist();
  return r;
}

export interface ViolationResponse {
  count: number;
  limit: number;
  outcome: "warn" | "auto_submit" | "flag";
  resultId: string | null;
}
/** POST /api/attempts/:id/violations */
export async function logViolation(
  attemptId: string,
  type: ProctorEventType,
  message: string,
): Promise<ViolationResponse> {
  const me = requireUser("student");
  const d = db();
  const at = myOpenAttempt(d, me, attemptId);
  const { warningLimit, limitAction } = d.settings;
  if (at.status !== "in_progress")
    return { count: at.violations, limit: warningLimit, outcome: "warn", resultId: null };
  const base = { attemptId: at.id, assessmentId: at.assessmentId, studentId: me.id };
  at.violations += 1;
  d.logs.push({ id: newId("log"), ...base, type, message, at: nowIso() });
  const outcome = violationOutcome(at.violations, warningLimit, limitAction);
  let resultId: string | null = null;
  if (outcome === "auto_submit") {
    d.logs.push({
      id: newId("log"),
      ...base,
      type: "auto_submit",
      message: "Warning limit reached – assessment submitted automatically",
      at: nowIso(),
    });
    resultId = finalize(d, at, "violations").id;
  } else if (outcome === "flag" && !at.flagged) {
    at.flagged = true;
    d.logs.push({
      id: newId("log"),
      ...base,
      type: "flagged",
      message: "Warning limit reached – attempt flagged for review",
      at: nowIso(),
    });
  }
  persist();
  return { count: at.violations, limit: warningLimit, outcome, resultId };
}

export interface ResultRow {
  result: Result;
  assessmentName: string;
  submitReason: SubmitReason | null;
}
/** GET /api/results/me */
export async function listMyResults(): Promise<ResultRow[]> {
  await wait();
  const me = requireUser("student");
  const d = db();
  sweep(d);
  return d.results
    .filter((r) => r.studentId === me.id)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .map((r) => ({
      result: r,
      assessmentName:
        d.assessments.find((a) => a.id === r.assessmentId)?.name ?? "Removed assessment",
      submitReason: d.attempts.find((x) => x.id === r.attemptId)?.submitReason ?? null,
    }));
}

export interface ReviewItem {
  text: string;
  options: string[];
  marks: number;
  chosen: number | null;
  correctIndex: number;
}
/** GET /api/results/:id — a student can open only their own result. */
export async function getMyResult(resultId: string) {
  await wait();
  const me = requireUser("student");
  const d = db();
  const r = find(d.results, resultId, "Result");
  if (r.studentId !== me.id) throw new ApiError(403, "You can only view your own results.");
  const a = d.assessments.find((x) => x.id === r.assessmentId) ?? null;
  const at = d.attempts.find((x) => x.id === r.attemptId) ?? null;
  // Answers are revealed only once the student can no longer retake the paper.
  const closed =
    !a ||
    windowStatus(a, new Date()) === "expired" ||
    submittedCount(d, me.id, a.id) >= a.maxAttempts;
  const review: ReviewItem[] | null =
    closed && at
      ? d.questions
          .filter((q) => q.assessmentId === r.assessmentId)
          .map((q) => ({
            text: q.text,
            options: q.options,
            marks: q.marks,
            chosen: at.answers[q.id] ?? null,
            correctIndex: q.correctIndex,
          }))
      : null;
  return {
    result: r,
    studentName: me.name,
    assessmentName: a?.name ?? "Removed assessment",
    negativeMarks: a?.negativeMarks ?? 0,
    submitReason: at?.submitReason ?? null,
    violations: at?.violations ?? 0,
    review,
  };
}

/** GET /api/performance/me */
export async function getMyPerformance() {
  await wait();
  const me = requireUser("student");
  const d = db();
  const history = d.results
    .filter((r) => r.studentId === me.id)
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    .map((r) => ({
      result: r,
      assessmentName:
        d.assessments.find((a) => a.id === r.assessmentId)?.name ?? "Removed assessment",
    }));
  const board = leaderboard(d);
  const inYear = board.filter((b) => b.year === me.year);
  const pcts = history.map((h) => h.result.percentage);
  return {
    history,
    average: avg(pcts),
    best: pcts.length ? Math.max(...pcts) : 0,
    passed: history.filter((h) => h.result.status !== "Fail").length,
    rank: board.find((b) => b.studentId === me.id)?.rank ?? null,
    yearRank: inYear.findIndex((b) => b.studentId === me.id) + 1 || null,
    yearSize: inYear.length,
  };
}

/* ───────────── Admin ───────────── */

export interface AdminResultRow {
  result: Result;
  studentName: string;
  rollNumber: string;
  year: Year | null;
  department: string;
  section: string;
  assessmentName: string;
  violations: number;
  flagged: boolean;
  submitReason: SubmitReason | null;
}
function adminResultRows(d: Db): AdminResultRow[] {
  const users = new Map(d.users.map((u) => [u.id, u]));
  const asm = new Map(d.assessments.map((a) => [a.id, a]));
  const att = new Map(d.attempts.map((a) => [a.id, a]));
  return d.results
    .map((r) => {
      const u = users.get(r.studentId);
      const at = att.get(r.attemptId);
      return {
        result: r,
        studentName: u?.name ?? "Removed student",
        rollNumber: u?.rollNumber ?? "",
        year: u?.year ?? null,
        department: u?.department ?? "",
        section: u?.section ?? "",
        assessmentName: asm.get(r.assessmentId)?.name ?? "Removed assessment",
        violations: at?.violations ?? 0,
        flagged: at?.flagged ?? false,
        submitReason: at?.submitReason ?? null,
      };
    })
    .sort((a, b) => b.result.submittedAt.localeCompare(a.result.submittedAt));
}

/** GET /api/admin/dashboard */
export async function getAdminDashboard() {
  await wait();
  requireUser("admin");
  const d = db();
  sweep(d);
  const now = new Date();
  const students = d.users.filter((u) => u.role === "student");
  const rows = adminResultRows(d);
  return {
    totals: {
      students: students.length,
      assessments: d.assessments.length,
      completed: d.results.length,
      active: d.assessments.filter((a) => windowStatus(a, now) === "active").length,
    },
    yearStats: YEARS.map((y) => ({
      year: y,
      students: students.filter((s) => s.year === y).length,
      assessments: d.assessments.filter((a) => a.year === y).length,
      average: avg(rows.filter((r) => r.year === y).map((r) => r.result.percentage)),
    })),
    recent: rows.slice(0, 8),
    topPerformers: leaderboard(d).slice(0, 5),
  };
}

export interface AdminAssessmentRow {
  assessment: Assessment;
  status: WindowStatus;
  questionCount: number;
  questionMarks: number;
  submissions: number;
  average: number;
}
function adminAssessmentRow(d: Db, a: Assessment): AdminAssessmentRow {
  const qs = d.questions.filter((q) => q.assessmentId === a.id);
  const rs = d.results.filter((r) => r.assessmentId === a.id);
  return {
    assessment: a,
    status: windowStatus(a, new Date()),
    questionCount: qs.length,
    questionMarks: qs.reduce((t, q) => t + q.marks, 0),
    submissions: rs.length,
    average: avg(rs.map((r) => r.percentage)),
  };
}

/** GET /api/admin/assessments */
export async function listAssessments(): Promise<AdminAssessmentRow[]> {
  await wait();
  requireUser("admin");
  const d = db();
  return [...d.assessments]
    .sort((a, b) => b.startAt.localeCompare(a.startAt))
    .map((a) => adminAssessmentRow(d, a));
}

/** GET /api/admin/assessments/:id — includes correct answers, admins only. */
export async function getAssessmentDetail(id: string) {
  await wait();
  requireUser("admin");
  const d = db();
  const a = find(d.assessments, id, "Assessment");
  return {
    ...adminAssessmentRow(d, a),
    questions: d.questions.filter((q) => q.assessmentId === id),
    results: adminResultRows(d).filter((r) => r.result.assessmentId === id),
  };
}

/** POST /api/admin/assessments, PUT /api/admin/assessments/:id */
export async function saveAssessment(input: AssessmentInput, id?: string): Promise<Assessment> {
  await wait();
  requireUser("admin");
  const p = assessmentSchema.safeParse(input);
  if (!p.success) throw new ApiError(400, firstIssue(p.error));
  const d = db();
  const v = { ...p.data, department: p.data.department || null, section: p.data.section || null };
  if (v.published && id && !d.questions.some((q) => q.assessmentId === id))
    throw new ApiError(400, "Add at least one question before publishing.");
  if (id) {
    const a = find(d.assessments, id, "Assessment");
    Object.assign(a, v);
    persist();
    return a;
  }
  const a: Assessment = { id: newId("asm"), ...v, published: false, createdAt: nowIso() };
  d.assessments.push(a);
  persist();
  return a;
}

/** PATCH /api/admin/assessments/:id/publish */
export async function setPublished(id: string, published: boolean) {
  await wait();
  requireUser("admin");
  const d = db();
  const a = find(d.assessments, id, "Assessment");
  if (published && !d.questions.some((q) => q.assessmentId === id))
    throw new ApiError(400, "Add at least one question before publishing.");
  a.published = published;
  persist();
}

/** DELETE /api/admin/assessments/:id */
export async function deleteAssessment(id: string) {
  await wait();
  requireUser("admin");
  const d = db();
  find(d.assessments, id, "Assessment");
  d.assessments = d.assessments.filter((a) => a.id !== id);
  d.questions = d.questions.filter((q) => q.assessmentId !== id);
  d.attempts = d.attempts.filter((q) => q.assessmentId !== id);
  d.results = d.results.filter((q) => q.assessmentId !== id);
  d.logs = d.logs.filter((q) => q.assessmentId !== id);
  persist();
}

/** POST /api/admin/assessments/:id/questions, PUT /api/admin/questions/:id */
export async function saveQuestion(
  assessmentId: string,
  input: QuestionInput,
  id?: string,
): Promise<Question> {
  await wait();
  requireUser("admin");
  const p = questionSchema.safeParse(input);
  if (!p.success) throw new ApiError(400, firstIssue(p.error));
  const d = db();
  find(d.assessments, assessmentId, "Assessment");
  if (id) {
    const q = find(d.questions, id, "Question");
    Object.assign(q, p.data);
    persist();
    return q;
  }
  const q: Question = { id: newId("q"), assessmentId, ...p.data };
  d.questions.push(q);
  persist();
  return q;
}

/** DELETE /api/admin/questions/:id */
export async function deleteQuestion(id: string) {
  await wait();
  requireUser("admin");
  const d = db();
  d.questions = d.questions.filter((q) => q.id !== id);
  persist();
}

/** POST /api/admin/assessments/:id/questions/bulk */
export async function importQuestions(
  assessmentId: string,
  rows: QuestionInput[],
): Promise<number> {
  await wait();
  requireUser("admin");
  const d = db();
  find(d.assessments, assessmentId, "Assessment");
  let n = 0;
  for (const row of rows) {
    const p = questionSchema.safeParse(row);
    if (!p.success) continue;
    d.questions.push({ id: newId("q"), assessmentId, ...p.data });
    n++;
  }
  persist();
  return n;
}

export interface StudentRow {
  student: PublicUser;
  tests: number;
  average: number;
}
/** GET /api/admin/students */
export async function listStudents(): Promise<StudentRow[]> {
  await wait();
  requireUser("admin");
  const d = db();
  return d.users
    .filter((u) => u.role === "student")
    .map((u) => {
      const rs = d.results.filter((r) => r.studentId === u.id);
      return { student: toPublic(u), tests: rs.length, average: avg(rs.map((r) => r.percentage)) };
    })
    .sort((a, b) => a.student.name.localeCompare(b.student.name));
}

/** GET /api/admin/students/:id */
export async function getStudentDetail(id: string) {
  await wait();
  requireUser("admin");
  const d = db();
  const u = find(d.users, id, "Student");
  const results = adminResultRows(d).filter((r) => r.result.studentId === id);
  return {
    student: toPublic(u),
    results,
    average: avg(results.map((r) => r.result.percentage)),
    rank: leaderboard(d).find((b) => b.studentId === id)?.rank ?? null,
  };
}

/** PUT /api/admin/students/:id */
export async function updateStudent(id: string, input: StudentUpdateInput) {
  await wait();
  requireUser("admin");
  const p = studentUpdateSchema.safeParse(input);
  if (!p.success) throw new ApiError(400, firstIssue(p.error));
  const d = db();
  const u = find(d.users, id, "Student");
  const v = p.data;
  if (d.users.some((x) => x.id !== id && x.email.toLowerCase() === v.email.toLowerCase()))
    throw new ApiError(409, "That email is already in use.");
  if (d.users.some((x) => x.id !== id && x.rollNumber.toLowerCase() === v.rollNumber.toLowerCase()))
    throw new ApiError(409, "That roll number is already in use.");
  Object.assign(u, v, { email: v.email.toLowerCase() });
  persist();
}

/** PATCH /api/admin/students/:id/active */
export async function setStudentActive(id: string, active: boolean) {
  await wait();
  requireUser("admin");
  const u = find(db().users, id, "Student");
  if (u.role !== "student") throw new ApiError(400, "Only student accounts can be changed here.");
  u.active = active;
  persist();
}

/** POST /api/admin/students/bulk */
export async function importStudents(
  rows: RegisterInput[],
): Promise<{ imported: number; skipped: number }> {
  await wait();
  requireUser("admin");
  const d = db();
  let imported = 0;
  let skipped = 0;
  for (const row of rows) {
    const p = registerSchema.safeParse(row);
    const dup =
      p.success &&
      d.users.some(
        (u) =>
          u.email.toLowerCase() === p.data.email.toLowerCase() ||
          u.rollNumber.toLowerCase() === p.data.rollNumber.toLowerCase(),
      );
    if (!p.success || dup) {
      skipped++;
      continue;
    }
    d.users.push({
      id: newId("stu"),
      role: "student",
      ...p.data,
      email: p.data.email.toLowerCase(),
      active: true,
      createdAt: nowIso(),
    });
    imported++;
  }
  persist();
  return { imported, skipped };
}

/** GET /api/admin/students/identifiers — used to spot duplicates before a bulk import. */
export async function listTakenIdentifiers() {
  requireUser("admin");
  const us = db().users;
  return {
    emails: us.map((u) => u.email.toLowerCase()),
    rolls: us.map((u) => u.rollNumber.toLowerCase()).filter(Boolean),
  };
}

/** GET /api/admin/results */
export async function listResults(): Promise<AdminResultRow[]> {
  await wait();
  requireUser("admin");
  const d = db();
  sweep(d);
  return adminResultRows(d);
}

/** GET /api/admin/reports */
export async function getReports() {
  await wait();
  requireUser("admin");
  const d = db();
  const rows = adminResultRows(d);
  const group = (label: string, rs: AdminResultRow[]) => ({
    label,
    submissions: rs.length,
    average: avg(rs.map((r) => r.result.percentage)),
    passRate: rs.length
      ? Math.round((rs.filter((r) => r.result.status !== "Fail").length / rs.length) * 100)
      : 0,
  });
  const depts = [...new Set([...DEPARTMENTS, ...rows.map((r) => r.department)])].filter(Boolean);
  return {
    yearWise: YEARS.map((y) => ({
      year: y,
      ...group(
        String(y),
        rows.filter((r) => r.year === y),
      ),
    })),
    departmentWise: depts
      .map((dep) =>
        group(
          dep,
          rows.filter((r) => r.department === dep),
        ),
      )
      .filter((g) => g.submissions > 0),
    assessmentWise: d.assessments
      .map((a) => ({
        year: a.year,
        ...group(
          a.name,
          rows.filter((r) => r.result.assessmentId === a.id),
        ),
      }))
      .filter((g) => g.submissions > 0),
    topPerformers: leaderboard(d).slice(0, 10),
    bands: (["Excellent", "Good", "Pass", "Fail"] as const).map((s) => ({
      label: s,
      count: rows.filter((r) => r.result.status === s).length,
    })),
  };
}

export interface ProctorRow {
  log: ProctorLog;
  studentName: string;
  rollNumber: string;
  assessmentName: string;
}
/** GET /api/admin/proctoring */
export async function listProctorLogs() {
  await wait();
  requireUser("admin");
  const d = db();
  const users = new Map(d.users.map((u) => [u.id, u]));
  const asm = new Map(d.assessments.map((a) => [a.id, a]));
  const logs: ProctorRow[] = [...d.logs]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((log) => ({
      log,
      studentName: users.get(log.studentId)?.name ?? "Removed student",
      rollNumber: users.get(log.studentId)?.rollNumber ?? "",
      assessmentName: asm.get(log.assessmentId)?.name ?? "Removed assessment",
    }));
  return {
    logs,
    settings: d.settings,
    attemptsWithViolations: d.attempts.filter((a) => a.violations > 0).length,
    autoSubmitted: d.attempts.filter((a) => a.submitReason === "violations").length,
    flagged: d.attempts.filter((a) => a.flagged).length,
  };
}

/** GET /api/admin/academic-years */
export async function getYearOverview() {
  await wait();
  requireUser("admin");
  const d = db();
  const now = new Date();
  const rows = adminResultRows(d);
  return YEARS.map((y) => {
    const students = d.users.filter((u) => u.role === "student" && u.year === y);
    const asms = d.assessments.filter((a) => a.year === y);
    const byDept = new Map<string, number>();
    for (const s of students) byDept.set(s.department, (byDept.get(s.department) ?? 0) + 1);
    return {
      year: y,
      students: students.length,
      activeStudents: students.filter((s) => s.active).length,
      departments: [...byDept.entries()]
        .map(([department, count]) => ({ department, count }))
        .sort((a, b) => b.count - a.count),
      assessments: asms.map((a) => ({ id: a.id, name: a.name, status: windowStatus(a, now) })),
      average: avg(rows.filter((r) => r.year === y).map((r) => r.result.percentage)),
      submissions: rows.filter((r) => r.year === y).length,
    };
  });
}

/** GET /api/admin/settings */
export async function getSettings(): Promise<Settings> {
  await wait();
  requireUser("admin");
  return { ...db().settings };
}
/** PUT /api/admin/settings */
export async function saveSettings(input: Settings) {
  await wait();
  requireUser("admin");
  const p = settingsSchema.safeParse(input);
  if (!p.success) throw new ApiError(400, firstIssue(p.error));
  db().settings = p.data;
  persist();
}
/** Sample-data only: puts every list back to how it started. */
export async function resetSampleData() {
  await wait();
  requireUser("admin");
  resetDb();
  setSession(null);
}

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Please try again.";
