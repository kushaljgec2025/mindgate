import { z } from "zod";
import {
  DAILY_STUDY_HOURS,
  findActiveCatalogEntry,
  PREPARATION_STAGES,
  PREPARATION_TYPES,
  type DailyStudyHours,
  type PreparationStage,
  type PreparationType,
} from "./exam-catalog";

const optionalTrimmedString = (maxLength: number) =>
  z.preprocess((val) => {
    if (val === undefined || val === null) return null;
    if (typeof val !== "string") return val;
    const trimmed = val.trim();
    return trimmed.length === 0 ? null : trimmed;
  }, z.string().max(maxLength, `Must be at most ${maxLength} characters.`).nullable());

const optionalIntInRange = (min: number, max: number, label: string) =>
  z.preprocess((val) => {
    if (val === undefined || val === null || val === "") return null;
    const num = typeof val === "number" ? val : Number(val);
    return Number.isNaN(num) ? val : num;
  }, z.number().int(`${label} must be a whole number.`).min(min, `${label} must be at least ${min}.`).max(max, `${label} must be at most ${max}.`).nullable());

const optionalEnumField = <T extends readonly [string, ...string[]]>(
  values: T
) =>
  z.preprocess((val) => {
    if (val === undefined || val === null || val === "") return null;
    return val;
  }, z.enum(values).nullable());

export const studentProfileInputSchema = z
  .object({
    // Section A — Personal & Academic
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name must be at most 120 characters."),
    mobileNumber: z
      .string()
      .trim()
      .min(10, "Mobile number must be at least 10 characters.")
      .max(20, "Mobile number must be at most 20 characters.")
      .refine((val) => {
        const digits = val.replace(/\D/g, "");
        return /^[+\d\s()-]+$/.test(val) && digits.length >= 10 && digits.length <= 15;
      }, "Enter a valid mobile number (10–15 digits)."),
    collegeName: optionalTrimmedString(160),
    degree: optionalTrimmedString(40),
    graduationYear: optionalIntInRange(1990, 2040, "Graduation year"),

    // Section B — Exam Information
    examCode: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .default("GATE"),
    streamCode: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .default("CSE"),
    targetYear: z.coerce
      .number()
      .int("Target year must be a whole number.")
      .min(2025, "Target year must be 2025 or later.")
      .max(2035, "Target year must be 2035 or earlier."),
    expectedRank: optionalIntInRange(1, 1_000_000, "Expected rank"),

    // Section C — Preparation Information
    preparationType: z.enum(PREPARATION_TYPES),
    preparationStage: optionalEnumField(PREPARATION_STAGES),
    dailyStudyHours: optionalEnumField(DAILY_STUDY_HOURS),
  })
  .superRefine((data, ctx) => {
    const match = findActiveCatalogEntry(data.examCode, data.streamCode);
    if (!match) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["streamCode"],
        message: `Unsupported or inactive exam/stream: ${data.examCode} ${data.streamCode}. Currently only GATE CSE is active.`,
      });
    }
  });

export type StudentProfileInput = z.infer<typeof studentProfileInputSchema>;

export type StudentRecord = {
  $id: string;
  userId: string;
  fullName: string;
  mobileNumber: string;
  collegeName: string | null;
  degree: string | null;
  graduationYear: number | null;
  profileCompleted: boolean;
  $createdAt: string;
  $updatedAt: string;
};

export type ExamProfileRecord = {
  $id: string;
  studentId: string;
  examCode: string;
  streamCode: string;
  preparationType: PreparationType;
  targetYear: number;
  expectedRank: number | null;
  preparationStage: PreparationStage | null;
  dailyStudyHours: DailyStudyHours | null;
  isActive: boolean;
  $createdAt: string;
  $updatedAt: string;
};

export type StudentProfileBundle = {
  student: StudentRecord;
  examProfile: ExamProfileRecord | null;
  examProfiles: ExamProfileRecord[];
};

export function extractZodFieldErrors(
  issues: z.ZodIssue[]
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
