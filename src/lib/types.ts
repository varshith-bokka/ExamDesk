// Shared data shapes. They mirror the MongoDB collections planned for the
// Express backend: Users, Assessments, Questions, Assessment Attempts, Results, Proctoring Logs.
export type Role = "admin" | "student";
export type Year = 1 | 2 | 3 | 4;

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  /** Sample-data only. The real backend stores a bcrypt hash and never returns it. */
  password: string;
  rollNumber: string;
  year: Year | null;
  department: string;
  section: string;
  active: boolean;
  createdAt: string;
}
export type PublicUser = Omit<User, "password">;

export interface Assessment {
  id: string;
  name: string;
  description: string;
  year: Year;
  department: string | null;
  section: string | null;
  durationMinutes: number;
  totalMarks: number;
  startAt: string;
  endAt: string;
  maxAttempts: number;
  /** Marks deducted for each wrong answer. 0 turns negative marking off. */
  negativeMarks: number;
  instructions: string;
  published: boolean;
  createdAt: string;
}

export interface Question {
  id: string;
  assessmentId: string;
  text: string;
  options: string[];
  correctIndex: number;
  marks: number;
}
/** What a student receives during an exam: never includes the correct answer. */
export type ExamQuestion = Omit<Question, "correctIndex">;

export type SubmitReason = "manual" | "timeout" | "violations";
export interface Attempt {
  id: string;
  assessmentId: string;
  studentId: string;
  startedAt: string;
  deadline: string;
  submittedAt: string | null;
  status: "in_progress" | "submitted";
  submitReason: SubmitReason | null;
  answers: Record<string, number>;
  marked: string[];
  violations: number;
  flagged: boolean;
}

export type PerformanceStatus = "Excellent" | "Good" | "Pass" | "Fail";
export interface Result {
  id: string;
  attemptId: string;
  assessmentId: string;
  studentId: string;
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  status: PerformanceStatus;
  submittedAt: string;
}

// "webcam" is reserved so webcam monitoring can be added without changing the log shape.
export type ProctorEventType =
  | "fullscreen_exit"
  | "tab_switch"
  | "window_blur"
  | "auto_submit"
  | "flagged"
  | "webcam";
export interface ProctorLog {
  id: string;
  attemptId: string;
  assessmentId: string;
  studentId: string;
  type: ProctorEventType;
  message: string;
  at: string;
}

export type LimitAction = "auto_submit" | "flag";
export interface Settings {
  warningLimit: number;
  limitAction: LimitAction;
  passPercentage: number;
}

export type WindowStatus = "draft" | "upcoming" | "active" | "expired";
export type StudentAssessmentStatus = "upcoming" | "active" | "completed" | "expired";
