import { z } from "zod";

const year = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)], {
  error: "Choose an academic year",
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.email("Enter a valid email address").max(120),
  password: z.string().min(6, "Password must be at least 6 characters").max(72),
  rollNumber: z.string().trim().min(3, "Enter your roll number").max(20),
  year,
  department: z.string().trim().min(2, "Choose a department").max(20),
  section: z.string().trim().min(1, "Choose a section").max(5),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const assessmentSchema = z
  .object({
    name: z.string().trim().min(3, "Name must be at least 3 characters").max(120),
    description: z.string().trim().max(500),
    year,
    department: z.string().nullable(),
    section: z.string().nullable(),
    durationMinutes: z.number().int().min(1, "Duration must be at least 1 minute").max(600),
    totalMarks: z.number().min(1, "Total marks must be at least 1").max(1000),
    startAt: z.string().min(1, "Choose a start date and time"),
    endAt: z.string().min(1, "Choose an end date and time"),
    maxAttempts: z.number().int().min(1, "Allow at least 1 attempt").max(10),
    negativeMarks: z.number().min(0, "Negative marks cannot be below 0").max(10),
    instructions: z.string().trim().max(2000),
    published: z.boolean(),
  })
  .refine((a) => new Date(a.endAt).getTime() > new Date(a.startAt).getTime(), {
    message: "End time must be after the start time",
    path: ["endAt"],
  });
export type AssessmentInput = z.infer<typeof assessmentSchema>;

export const questionSchema = z.object({
  text: z.string().trim().min(3, "Enter the question").max(1000),
  options: z
    .array(z.string().trim().min(1, "All four options are required").max(300))
    .length(4, "Four options are required"),
  correctIndex: z
    .number()
    .int()
    .min(0, "Choose the correct answer")
    .max(3, "Choose the correct answer"),
  marks: z.number().min(0.5, "Marks must be at least 0.5").max(100),
});
export type QuestionInput = z.infer<typeof questionSchema>;

export const studentUpdateSchema = registerSchema.omit({ password: true });
export type StudentUpdateInput = z.infer<typeof studentUpdateSchema>;

export const settingsSchema = z.object({
  warningLimit: z.number().int().min(1, "Limit must be at least 1").max(20),
  limitAction: z.enum(["auto_submit", "flag"]),
  passPercentage: z.number().min(1).max(100),
});

export function firstIssue(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Please check the form";
}
export function issueMap(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) {
    const k = String(i.path[0] ?? "form");
    if (!(k in out)) out[k] = i.message;
  }
  return out;
}
