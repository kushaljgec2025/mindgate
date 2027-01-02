export type ExamCatalogEntry = {
  examCode: "GATE";
  examName: string;
  streamCode: "CSE";
  streamName: string;
  /** Matches the stream label used by /practice and question banks */
  practiceStreamName: string;
  isActive: boolean;
};

/**
 * Code-first exam catalog for v1 (avoids an extra DB table while keeping
 * exam_profiles extensible for future exams like NEET/JEE or other GATE streams).
 */
export const EXAM_CATALOG: readonly ExamCatalogEntry[] = [
  {
    examCode: "GATE",
    examName: "Graduate Aptitude Test in Engineering",
    streamCode: "CSE",
    streamName: "Computer Science",
    practiceStreamName: "Computer Science",
    isActive: true,
  },
] as const;

export const PREPARATION_TYPES = [
  "Self-study",
  "Coaching",
  "Online course",
  "Hybrid",
] as const;

export type PreparationType = (typeof PREPARATION_TYPES)[number];

export const PREPARATION_STAGES = [
  "Beginner",
  "Intermediate",
  "Advanced",
] as const;

export type PreparationStage = (typeof PREPARATION_STAGES)[number];

export const DAILY_STUDY_HOURS = ["1-2", "3-4", "5-6", "7+"] as const;

export type DailyStudyHours = (typeof DAILY_STUDY_HOURS)[number];

export const DAILY_STUDY_HOURS_LABELS: Record<DailyStudyHours, string> = {
  "1-2": "1–2 hours",
  "3-4": "3–4 hours",
  "5-6": "5–6 hours",
  "7+": "7+ hours",
};

export const DEGREE_OPTIONS = [
  "B.Tech",
  "B.E.",
  "B.Sc / BCA",
  "M.Tech / M.E.",
  "M.Sc / MCA",
  "Working Professional",
  "Other",
] as const;

export const TARGET_YEARS = [2027, 2028, 2029, 2030] as const;

export function findActiveCatalogEntry(
  examCode: string,
  streamCode: string
): ExamCatalogEntry | undefined {
  return EXAM_CATALOG.find(
    (entry) =>
      entry.isActive &&
      entry.examCode === examCode.toUpperCase() &&
      entry.streamCode === streamCode.toUpperCase()
  );
}
