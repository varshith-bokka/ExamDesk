import { describe, expect, it } from "vitest";
import {
  canStudentAccess,
  scoreAttempt,
  studentStatus,
  violationOutcome,
  windowStatus,
} from "@/lib/rules";

const base = { published: true, year: 2 as const, department: null, section: null };
const student = { year: 2 as const, department: "CSE", section: "A" };

describe("academic-year access", () => {
  it("lets a student open an assessment for their own year", () => {
    expect(canStudentAccess(student, base)).toBe(true);
  });
  it("blocks assessments of every other year", () => {
    for (const year of [1, 3, 4] as const)
      expect(canStudentAccess(student, { ...base, year })).toBe(false);
  });
  it("applies department and section restrictions when set", () => {
    expect(canStudentAccess(student, { ...base, department: "ECE" })).toBe(false);
    expect(canStudentAccess(student, { ...base, department: "CSE", section: "B" })).toBe(false);
    expect(canStudentAccess(student, { ...base, department: "CSE", section: "A" })).toBe(true);
  });
  it("hides unpublished assessments", () => {
    expect(canStudentAccess(student, { ...base, published: false })).toBe(false);
  });
});

describe("scoring", () => {
  const qs = [
    { id: "a", correctIndex: 0, marks: 2 },
    { id: "b", correctIndex: 1, marks: 2 },
    { id: "c", correctIndex: 2, marks: 2 },
    { id: "d", correctIndex: 3, marks: 4 },
  ];
  it("counts correct, incorrect and unanswered questions", () => {
    const s = scoreAttempt(qs, { a: 0, b: 3, d: 3 }, 0, 40);
    expect(s).toMatchObject({
      totalQuestions: 4,
      attempted: 3,
      correct: 2,
      incorrect: 1,
      unanswered: 1,
      totalMarks: 10,
      obtainedMarks: 6,
      percentage: 60,
      status: "Pass",
    });
  });
  it("deducts negative marks for wrong answers only, never below zero", () => {
    expect(scoreAttempt(qs, { a: 0, b: 3, d: 3 }, 0.5, 40).obtainedMarks).toBe(5.5);
    expect(scoreAttempt(qs, { a: 1, b: 0 }, 2, 40).obtainedMarks).toBe(0);
  });
  it("fails below the pass percentage", () => {
    expect(scoreAttempt(qs, { a: 0 }, 0, 40).status).toBe("Fail");
    expect(scoreAttempt(qs, { a: 0, b: 1, c: 2, d: 3 }, 0, 40).status).toBe("Excellent");
  });
});

describe("assessment status", () => {
  const now = new Date("2026-12-16T10:00:00Z");
  const win = {
    published: true,
    startAt: "2026-12-16T09:00:00Z",
    endAt: "2026-12-16T12:00:00Z",
    maxAttempts: 1,
  };
  it("follows the start and end time", () => {
    expect(windowStatus(win, now)).toBe("active");
    expect(
      windowStatus({ ...win, startAt: "2026-12-17T09:00:00Z", endAt: "2026-12-18T09:00:00Z" }, now),
    ).toBe("upcoming");
    expect(windowStatus({ ...win, endAt: "2026-12-16T09:30:00Z" }, now)).toBe("expired");
    expect(windowStatus({ ...win, published: false }, now)).toBe("draft");
  });
  it("shows completed once the student has no attempts left", () => {
    expect(studentStatus(win, 0, now)).toBe("active");
    expect(studentStatus(win, 1, now)).toBe("completed");
    expect(studentStatus({ ...win, maxAttempts: 2 }, 1, now)).toBe("active");
    expect(studentStatus({ ...win, endAt: "2026-12-16T09:30:00Z" }, 0, now)).toBe("expired");
  });
});

describe("proctoring warning limit", () => {
  it("warns below the limit and acts when it is reached", () => {
    expect(violationOutcome(2, 3, "auto_submit")).toBe("warn");
    expect(violationOutcome(3, 3, "auto_submit")).toBe("auto_submit");
    expect(violationOutcome(3, 3, "flag")).toBe("flag");
  });
});
