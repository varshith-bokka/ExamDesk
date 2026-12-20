// Pure business rules, shared by the screens and the sample-data API, and covered by tests.
import type {
  Assessment,
  LimitAction,
  PerformanceStatus,
  Question,
  StudentAssessmentStatus,
  WindowStatus,
  Year,
} from "./types";

export const YEARS: Year[] = [1, 2, 3, 4];
export const DEPARTMENTS = ["CSE", "IT", "ECE", "EEE", "MECH", "CIVIL"];
export const SECTIONS = ["A", "B", "C"];

const YEAR_NAMES: Record<Year, string> = {
  1: "First Year",
  2: "Second Year",
  3: "Third Year",
  4: "Fourth Year",
};
const YEAR_SHORT: Record<Year, string> = {
  1: "1st Year",
  2: "2nd Year",
  3: "3rd Year",
  4: "4th Year",
};
export const yearName = (y: Year) => YEAR_NAMES[y];
export const yearShort = (y: Year | null) => (y ? YEAR_SHORT[y] : "—");
export const toYear = (v: unknown): Year | null => {
  const n = Number(v);
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : null;
};

export function windowStatus(
  a: Pick<Assessment, "published" | "startAt" | "endAt">,
  now: Date,
): WindowStatus {
  if (!a.published) return "draft";
  const t = now.getTime();
  if (t < new Date(a.startAt).getTime()) return "upcoming";
  if (t > new Date(a.endAt).getTime()) return "expired";
  return "active";
}

/** A student may only see an assessment for their own year, and their department/section when set. */
export function canStudentAccess(
  student: { year: Year | null; department: string; section: string },
  a: Pick<Assessment, "published" | "year" | "department" | "section">,
): boolean {
  if (!a.published) return false;
  if (student.year !== a.year) return false;
  if (a.department && a.department !== student.department) return false;
  if (a.section && a.section !== student.section) return false;
  return true;
}

export function studentStatus(
  a: Pick<Assessment, "published" | "startAt" | "endAt" | "maxAttempts">,
  submittedAttempts: number,
  now: Date,
): StudentAssessmentStatus {
  const w = windowStatus(a, now);
  if (w === "active" && submittedAttempts < a.maxAttempts) return "active";
  if (submittedAttempts > 0) return "completed";
  if (w === "upcoming") return "upcoming";
  if (w === "active") return "completed";
  return "expired";
}

export function performanceStatus(percentage: number, passPercentage: number): PerformanceStatus {
  if (percentage < passPercentage) return "Fail";
  if (percentage >= 85) return "Excellent";
  if (percentage >= 70) return "Good";
  return "Pass";
}

export interface Score {
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  status: PerformanceStatus;
}

export function scoreAttempt(
  questions: Pick<Question, "id" | "correctIndex" | "marks">[],
  answers: Record<string, number>,
  negativeMarks: number,
  passPercentage: number,
): Score {
  let correct = 0;
  let incorrect = 0;
  let earned = 0;
  let totalMarks = 0;
  for (const q of questions) {
    totalMarks += q.marks;
    const chosen = answers[q.id];
    if (chosen === undefined) continue;
    if (chosen === q.correctIndex) {
      correct += 1;
      earned += q.marks;
    } else {
      incorrect += 1;
    }
  }
  const obtainedMarks = Math.max(0, Math.round((earned - incorrect * negativeMarks) * 100) / 100);
  const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 10000) / 100 : 0;
  const attempted = correct + incorrect;
  return {
    totalQuestions: questions.length,
    attempted,
    correct,
    incorrect,
    unanswered: questions.length - attempted,
    totalMarks,
    obtainedMarks,
    percentage,
    status: performanceStatus(percentage, passPercentage),
  };
}

/** What happens after the n-th proctoring violation. */
export function violationOutcome(
  count: number,
  warningLimit: number,
  limitAction: LimitAction,
): "warn" | "auto_submit" | "flag" {
  if (count < warningLimit) return "warn";
  return limitAction;
}
