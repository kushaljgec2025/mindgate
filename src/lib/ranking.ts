export type QuestionDifficulty = "Easy" | "Medium" | "Hard";

export type MissingDifficultyStrategy = "zero" | "renormalize";

export interface MindGateWeights {
  overall: number;
  easy: number;
  medium: number;
  hard: number;
  volume: number;
}

export interface MindGateConfig {
  minValidAttempts: number;
  volumeCap: number;
  weights: MindGateWeights;
  missingDifficultyStrategy: MissingDifficultyStrategy;
}

export const DEFAULT_MINDGATE_MIN_VALID_ATTEMPTS = 3;
export const DEFAULT_MINDGATE_VOLUME_CAP = 100;

/**
 * Safely parses a positive integer env/config value with a fallback default.
 */
export function parsePositiveIntConfig(
  raw: string | number | undefined | null,
  fallback: number
): number {
  if (raw === undefined || raw === null || raw === "") {
    return fallback;
  }
  const parsed =
    typeof raw === "number" ? raw : Number.parseInt(String(raw), 10);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }
  return parsed;
}

/**
 * Configurable MindGate Ranking System parameters.
 * Weights sum to 1.00 so final MindGate Score is normalized cleanly to [0, 100].
 *
 * Strictly independent of the Accuracy-Based Ranking System.
 */
export const DEFAULT_MINDGATE_CONFIG: MindGateConfig = {
  minValidAttempts: parsePositiveIntConfig(
    typeof process !== "undefined"
      ? process.env.MINDGATE_MIN_VALID_ATTEMPTS
      : undefined,
    DEFAULT_MINDGATE_MIN_VALID_ATTEMPTS
  ),
  volumeCap: parsePositiveIntConfig(
    typeof process !== "undefined" ? process.env.MINDGATE_VOLUME_CAP : undefined,
    DEFAULT_MINDGATE_VOLUME_CAP
  ),
  weights: {
    overall: 0.25,
    easy: 0.10,
    medium: 0.20,
    hard: 0.30,
    volume: 0.15,
  },
  missingDifficultyStrategy: "zero",
};

/**
 * Shared student stats input holding both overall counts and independent
 * per-difficulty counters. Contains NO timestamp/speed/time fields.
 */
export interface DifficultyStats {
  attempted: number;
  correct: number;
  accuracy: number | null;
  formattedAccuracy: string;
}

export interface StudentPerformanceInput {
  userId: string;
  displayName?: string;
  totalCorrect: number;
  totalValidAttempts: number;
  easyCorrect?: number;
  easyAttempts?: number;
  mediumCorrect?: number;
  mediumAttempts?: number;
  hardCorrect?: number;
  hardAttempts?: number;
  testsAttempted?: number;
}

export interface NormalizedStudentPerformance {
  userId: string;
  displayName: string;
  totalCorrect: number;
  totalValidAttempts: number;
  overallAccuracy: number | null;
  formattedOverallAccuracy: string;
  easy: DifficultyStats;
  medium: DifficultyStats;
  hard: DifficultyStats;
  testsAttempted: number;
}

/**
 * Output row for System 1: Accuracy-Based Ranking System.
 * - NO qualification threshold
 * - NO difficulty weighting
 * - NO time/timestamp consideration
 */
export interface AccuracyRankedStudent {
  userId: string;
  displayName: string;
  /** 1-based standard competition rank (1, 1, 3, ...), or null if 0 attempts. */
  rank: number | null;
  totalCorrect: number;
  totalValidAttempts: number;
  /** Exact floating-point accuracy in [0, 100], or null if 0 attempts. */
  accuracy: number | null;
  formattedAccuracy: string;
}

export interface AccuracyLeaderboardResult {
  entries: AccuracyRankedStudent[];
  allByUserId: Record<string, AccuracyRankedStudent>;
}

/**
 * Output row for System 2: MindGate Ranking System.
 * - Minimum 3 valid attempts (configurable) to qualify
 * - Considers overall, Easy, Medium, Hard accuracy + log-saturated valid attempts
 * - NO time/timestamp consideration
 */
export interface MindGateRankedStudent {
  userId: string;
  displayName: string;
  /** 1-based MindGate competition rank among qualified students; null if unqualified. */
  mindGateRank: number | null;
  /** Normalized MindGate score in [0, 100]; null if 0 attempts. */
  mindGateScore: number | null;
  formattedMindGateScore: string;
  overall: DifficultyStats;
  easy: DifficultyStats;
  medium: DifficultyStats;
  hard: DifficultyStats;
  totalCorrect: number;
  totalValidAttempts: number;
  testsAttempted: number;
  qualified: boolean;
  minValidAttempts: number;
  attemptsRemaining: number;
  /** Breakdown of points contributed by each of the 5 weighted metrics. */
  scoreBreakdown: {
    overallPoints: number;
    easyPoints: number;
    mediumPoints: number;
    hardPoints: number;
    volumePoints: number;
    volumeFactor: number;
  };
}

export interface MindGateLeaderboardResult {
  config: MindGateConfig;
  qualified: MindGateRankedStudent[];
  unqualified: MindGateRankedStudent[];
  allByUserId: Record<string, MindGateRankedStudent>;
}

/**
 * Normalizes and validates raw attempt/correct counts so negative, NaN, or
 * impossible values (correct > attempted) never distort accuracy or rankings.
 */
export function normalizeAttemptCounts(
  correctRaw: unknown,
  attemptsRaw: unknown
): { totalCorrect: number; totalValidAttempts: number; isValid: boolean } {
  const attemptsNum = Number(attemptsRaw);
  const correctNum = Number(correctRaw);

  if (!Number.isFinite(attemptsNum) || !Number.isFinite(correctNum)) {
    return { totalCorrect: 0, totalValidAttempts: 0, isValid: false };
  }

  const attempts = Math.trunc(attemptsNum);
  const correct = Math.trunc(correctNum);

  if (attempts < 0 || correct < 0 || correct > attempts) {
    return {
      totalCorrect: Math.max(0, Math.min(correct, Math.max(0, attempts))),
      totalValidAttempts: Math.max(0, attempts),
      isValid: false,
    };
  }

  return { totalCorrect: correct, totalValidAttempts: attempts, isValid: true };
}

/**
 * Formula: Accuracy (%) = (Total Correct Answers / Total Valid Attempts) * 100
 * - Returns null when totalValidAttempts <= 0 (never 100%).
 * - Uses floating-point division (never integer division).
 * - Unrounded value used for exact logic; format with formatAccuracy() for UI.
 */
export function calculateAccuracy(
  totalCorrect: number,
  totalValidAttempts: number
): number | null {
  const { totalCorrect: correct, totalValidAttempts: attempts, isValid } =
    normalizeAttemptCounts(totalCorrect, totalValidAttempts);

  if (!isValid || attempts <= 0) {
    return null;
  }

  return (correct / attempts) * 100;
}

/**
 * Formats an accuracy percentage for UI display only.
 */
export function formatAccuracy(
  accuracy: number | null,
  decimalPlaces = 2
): string {
  if (accuracy === null || !Number.isFinite(accuracy)) {
    return "N/A";
  }
  return `${accuracy.toFixed(decimalPlaces)}%`;
}

export function formatScore(
  score: number | null,
  decimalPlaces = 2
): string {
  if (score === null || !Number.isFinite(score)) {
    return "N/A";
  }
  return score.toFixed(decimalPlaces);
}

/**
 * Exact ratio comparison via BigInt cross-multiplication:
 *   (aCorrect / aAttempts) vs (bCorrect / bAttempts)
 * Returns < 0 if a > b, > 0 if b > a, 0 if mathematically equal.
 */
export function compareAccuracyExact(
  aCorrect: number,
  aAttempts: number,
  bCorrect: number,
  bAttempts: number
): number {
  const aHas = aAttempts > 0;
  const bHas = bAttempts > 0;

  if (!aHas && !bHas) return 0;
  if (aHas && !bHas) return -1;
  if (!aHas && bHas) return 1;

  const lhs = BigInt(aCorrect) * BigInt(bAttempts);
  const rhs = BigInt(bCorrect) * BigInt(aAttempts);

  if (lhs > rhs) return -1;
  if (lhs < rhs) return 1;
  return 0;
}

function compareUserIdStable(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function buildDifficultyStats(
  correctRaw: unknown,
  attemptsRaw: unknown
): DifficultyStats {
  const { totalCorrect, totalValidAttempts } = normalizeAttemptCounts(
    correctRaw ?? 0,
    attemptsRaw ?? 0
  );
  const accuracy = calculateAccuracy(totalCorrect, totalValidAttempts);
  return {
    attempted: totalValidAttempts,
    correct: totalCorrect,
    accuracy,
    formattedAccuracy: formatAccuracy(accuracy),
  };
}

export function normalizeStudentPerformance(
  input: StudentPerformanceInput
): NormalizedStudentPerformance {
  const overall = buildDifficultyStats(
    input.totalCorrect,
    input.totalValidAttempts
  );
  const easy = buildDifficultyStats(input.easyCorrect, input.easyAttempts);
  const medium = buildDifficultyStats(
    input.mediumCorrect,
    input.mediumAttempts
  );
  const hard = buildDifficultyStats(input.hardCorrect, input.hardAttempts);

  return {
    userId: input.userId.trim(),
    displayName: input.displayName?.trim() || "Student",
    totalCorrect: overall.correct,
    totalValidAttempts: overall.attempted,
    overallAccuracy: overall.accuracy,
    formattedOverallAccuracy: overall.formattedAccuracy,
    easy,
    medium,
    hard,
    testsAttempted: Math.max(
      0,
      Math.trunc(Number(input.testsAttempted ?? 0)) || 0
    ),
  };
}

function deduplicateByUserId(
  records: StudentPerformanceInput[]
): StudentPerformanceInput[] {
  const byId = new Map<string, StudentPerformanceInput>();
  for (const record of records) {
    if (!record || typeof record.userId !== "string") continue;
    const id = record.userId.trim();
    if (!id) continue;

    const existing = byId.get(id);
    if (!existing) {
      byId.set(id, { ...record, userId: id });
      continue;
    }

    const prevNorm = normalizeAttemptCounts(
      existing.totalCorrect,
      existing.totalValidAttempts
    );
    const currNorm = normalizeAttemptCounts(
      record.totalCorrect,
      record.totalValidAttempts
    );
    if (currNorm.totalValidAttempts > prevNorm.totalValidAttempts) {
      byId.set(id, { ...record, userId: id });
    }
  }
  return Array.from(byId.values());
}

/* ============================================================================
 * SYSTEM 1: ACCURACY-BASED RANKING SYSTEM
 * - Overall accuracy ONLY
 * - NO minimum attempt / qualification threshold (>= 1 valid attempt eligible)
 * - NO difficulty weighting
 * - NO time / timestamp consideration
 * - Standard competition ranking (1, 1, 3, ...) for equal accuracy
 * ============================================================================ */

export function buildAccuracyStanding(
  input: StudentPerformanceInput
): AccuracyRankedStudent {
  const norm = normalizeStudentPerformance(input);
  return {
    userId: norm.userId,
    displayName: norm.displayName,
    rank: null,
    totalCorrect: norm.totalCorrect,
    totalValidAttempts: norm.totalValidAttempts,
    accuracy: norm.overallAccuracy,
    formattedAccuracy: norm.formattedOverallAccuracy,
  };
}

export function computeAccuracyLeaderboard(
  records: StudentPerformanceInput[]
): AccuracyLeaderboardResult {
  const unique = deduplicateByUserId(records);
  const allByUserId: Record<string, AccuracyRankedStudent> = {};
  const eligible: AccuracyRankedStudent[] = [];

  for (const record of unique) {
    const standing = buildAccuracyStanding(record);
    allByUserId[standing.userId] = standing;
    // Every student with at least 1 valid attempt is eligible; 0 attempts excluded.
    if (standing.totalValidAttempts >= 1) {
      eligible.push(standing);
    }
  }

  // Sort strictly by descending exact overall accuracy (no difficulty, no attempts, no time).
  // userId is used ONLY for deterministic row ordering when accuracy is exactly tied.
  eligible.sort((a, b) => {
    const accCmp = compareAccuracyExact(
      a.totalCorrect,
      a.totalValidAttempts,
      b.totalCorrect,
      b.totalValidAttempts
    );
    if (accCmp !== 0) return accCmp;
    return compareUserIdStable(a.userId, b.userId);
  });

  // Standard competition ranking: identical accuracy shares the same rank (1, 1, 3, ...).
  const entries: AccuracyRankedStudent[] = [];
  for (let i = 0; i < eligible.length; i += 1) {
    const curr = eligible[i];
    let rank = i + 1;
    if (i > 0) {
      const prev = entries[i - 1];
      const isTie =
        compareAccuracyExact(
          prev.totalCorrect,
          prev.totalValidAttempts,
          curr.totalCorrect,
          curr.totalValidAttempts
        ) === 0;
      if (isTie && prev.rank !== null) {
        rank = prev.rank;
      }
    }
    const ranked: AccuracyRankedStudent = { ...curr, rank };
    entries.push(ranked);
    allByUserId[ranked.userId] = ranked;
  }

  return { entries, allByUserId };
}

/* ============================================================================
 * SYSTEM 2: MINDGATE RANKING SYSTEM
 * - Qualification threshold: minValidAttempts (default 3, configurable)
 * - 5 normalized metrics (weights sum to 1.00 -> score in [0, 100]):
 *     0.25 * overallRatio
 *   + 0.10 * effectiveEasyRatio
 *   + 0.20 * effectiveMediumRatio
 *   + 0.30 * effectiveHardRatio
 *   + 0.15 * min(1, ln(1 + N) / ln(1 + volumeCap))
 * - Default missingDifficultyStrategy = "zero" (unattempted difficulty contributes
 *   0 to its weighted slot while displaying "N/A" in UI)
 * - NO time / timestamp consideration anywhere
 * ============================================================================ */

export function resolveMindGateConfig(
  override?: Partial<MindGateConfig>
): MindGateConfig {
  const weights: MindGateWeights = {
    overall: override?.weights?.overall ?? DEFAULT_MINDGATE_CONFIG.weights.overall,
    easy: override?.weights?.easy ?? DEFAULT_MINDGATE_CONFIG.weights.easy,
    medium: override?.weights?.medium ?? DEFAULT_MINDGATE_CONFIG.weights.medium,
    hard: override?.weights?.hard ?? DEFAULT_MINDGATE_CONFIG.weights.hard,
    volume: override?.weights?.volume ?? DEFAULT_MINDGATE_CONFIG.weights.volume,
  };

  return {
    minValidAttempts: parsePositiveIntConfig(
      override?.minValidAttempts,
      DEFAULT_MINDGATE_CONFIG.minValidAttempts
    ),
    volumeCap: parsePositiveIntConfig(
      override?.volumeCap,
      DEFAULT_MINDGATE_CONFIG.volumeCap
    ),
    weights,
    missingDifficultyStrategy:
      override?.missingDifficultyStrategy ??
      DEFAULT_MINDGATE_CONFIG.missingDifficultyStrategy,
  };
}

/**
 * Logarithmic volume saturation curve normalized to [0, 1]:
 *   V(N) = min(1, ln(1 + N) / ln(1 + volumeCap))
 */
export function calculateVolumeFactor(
  totalValidAttempts: number,
  volumeCap: number = DEFAULT_MINDGATE_VOLUME_CAP
): number {
  const n = Math.max(0, Math.trunc(Number(totalValidAttempts) || 0));
  if (n <= 0) return 0;
  const cap = parsePositiveIntConfig(volumeCap, DEFAULT_MINDGATE_VOLUME_CAP);
  return Math.min(1, Math.log(1 + n) / Math.log(1 + cap));
}

export function calculateMindGateScore(
  input: StudentPerformanceInput,
  configOverride?: Partial<MindGateConfig>
): {
  mindGateScore: number | null;
  scoreBreakdown: MindGateRankedStudent["scoreBreakdown"];
} {
  const config = resolveMindGateConfig(configOverride);
  const norm = normalizeStudentPerformance(input);
  const { weights } = config;

  if (norm.totalValidAttempts <= 0) {
    return {
      mindGateScore: null,
      scoreBreakdown: {
        overallPoints: 0,
        easyPoints: 0,
        mediumPoints: 0,
        hardPoints: 0,
        volumePoints: 0,
        volumeFactor: 0,
      },
    };
  }

  const overallRatio = norm.totalCorrect / norm.totalValidAttempts;
  const easyRatio =
    norm.easy.attempted > 0 ? norm.easy.correct / norm.easy.attempted : null;
  const mediumRatio =
    norm.medium.attempted > 0
      ? norm.medium.correct / norm.medium.attempted
      : null;
  const hardRatio =
    norm.hard.attempted > 0 ? norm.hard.correct / norm.hard.attempted : null;

  const volumeFactor = calculateVolumeFactor(
    norm.totalValidAttempts,
    config.volumeCap
  );

  let effectiveEasyWeight = weights.easy;
  let effectiveMediumWeight = weights.medium;
  let effectiveHardWeight = weights.hard;

  if (config.missingDifficultyStrategy === "renormalize") {
    const totalDiffWeight = weights.easy + weights.medium + weights.hard;
    const presentDiffWeight =
      (easyRatio !== null ? weights.easy : 0) +
      (mediumRatio !== null ? weights.medium : 0) +
      (hardRatio !== null ? weights.hard : 0);

    if (presentDiffWeight > 0) {
      const scale = totalDiffWeight / presentDiffWeight;
      effectiveEasyWeight = easyRatio !== null ? weights.easy * scale : 0;
      effectiveMediumWeight = mediumRatio !== null ? weights.medium * scale : 0;
      effectiveHardWeight = hardRatio !== null ? weights.hard * scale : 0;
    } else {
      effectiveEasyWeight = 0;
      effectiveMediumWeight = 0;
      effectiveHardWeight = 0;
    }
  }

  const overallPoints = 100 * weights.overall * overallRatio;
  const easyPoints =
    easyRatio !== null ? 100 * effectiveEasyWeight * easyRatio : 0;
  const mediumPoints =
    mediumRatio !== null ? 100 * effectiveMediumWeight * mediumRatio : 0;
  const hardPoints =
    hardRatio !== null ? 100 * effectiveHardWeight * hardRatio : 0;
  const volumePoints = 100 * weights.volume * volumeFactor;

  const totalScore =
    overallPoints + easyPoints + mediumPoints + hardPoints + volumePoints;

  return {
    mindGateScore: totalScore,
    scoreBreakdown: {
      overallPoints,
      easyPoints,
      mediumPoints,
      hardPoints,
      volumePoints,
      volumeFactor,
    },
  };
}

export function buildMindGateStanding(
  input: StudentPerformanceInput,
  configOverride?: Partial<MindGateConfig>
): MindGateRankedStudent {
  const config = resolveMindGateConfig(configOverride);
  const norm = normalizeStudentPerformance(input);
  const { mindGateScore, scoreBreakdown } = calculateMindGateScore(
    input,
    config
  );
  const qualified = norm.totalValidAttempts >= config.minValidAttempts;

  return {
    userId: norm.userId,
    displayName: norm.displayName,
    mindGateRank: null,
    mindGateScore,
    formattedMindGateScore: formatScore(mindGateScore),
    overall: {
      attempted: norm.totalValidAttempts,
      correct: norm.totalCorrect,
      accuracy: norm.overallAccuracy,
      formattedAccuracy: norm.formattedOverallAccuracy,
    },
    easy: norm.easy,
    medium: norm.medium,
    hard: norm.hard,
    totalCorrect: norm.totalCorrect,
    totalValidAttempts: norm.totalValidAttempts,
    testsAttempted: norm.testsAttempted,
    qualified,
    minValidAttempts: config.minValidAttempts,
    attemptsRemaining: Math.max(
      0,
      config.minValidAttempts - norm.totalValidAttempts
    ),
    scoreBreakdown,
  };
}

const SCORE_EPSILON = 1e-12;

function compareMindGateStudents(
  a: MindGateRankedStudent,
  b: MindGateRankedStudent
): number {
  const aScore = a.mindGateScore ?? -1;
  const bScore = b.mindGateScore ?? -1;
  if (Math.abs(aScore - bScore) > SCORE_EPSILON) {
    return bScore - aScore;
  }

  // Deterministic non-time tie-breakers:
  const overallCmp = compareAccuracyExact(
    a.overall.correct,
    a.overall.attempted,
    b.overall.correct,
    b.overall.attempted
  );
  if (overallCmp !== 0) return overallCmp;

  const hardCmp = compareAccuracyExact(
    a.hard.correct,
    a.hard.attempted,
    b.hard.correct,
    b.hard.attempted
  );
  if (hardCmp !== 0) return hardCmp;

  const medCmp = compareAccuracyExact(
    a.medium.correct,
    a.medium.attempted,
    b.medium.correct,
    b.medium.attempted
  );
  if (medCmp !== 0) return medCmp;

  if (b.totalValidAttempts !== a.totalValidAttempts) {
    return b.totalValidAttempts - a.totalValidAttempts;
  }

  return compareUserIdStable(a.userId, b.userId);
}

function areMindGateTied(
  a: MindGateRankedStudent,
  b: MindGateRankedStudent
): boolean {
  const aScore = a.mindGateScore ?? -1;
  const bScore = b.mindGateScore ?? -1;
  if (Math.abs(aScore - bScore) > SCORE_EPSILON) return false;
  if (
    compareAccuracyExact(
      a.overall.correct,
      a.overall.attempted,
      b.overall.correct,
      b.overall.attempted
    ) !== 0
  ) {
    return false;
  }
  if (
    compareAccuracyExact(
      a.hard.correct,
      a.hard.attempted,
      b.hard.correct,
      b.hard.attempted
    ) !== 0
  ) {
    return false;
  }
  if (
    compareAccuracyExact(
      a.medium.correct,
      a.medium.attempted,
      b.medium.correct,
      b.medium.attempted
    ) !== 0
  ) {
    return false;
  }
  return a.totalValidAttempts === b.totalValidAttempts;
}

export function computeMindGateLeaderboard(
  records: StudentPerformanceInput[],
  configOverride?: Partial<MindGateConfig>
): MindGateLeaderboardResult {
  const config = resolveMindGateConfig(configOverride);
  const unique = deduplicateByUserId(records);
  const qualifiedRaw: MindGateRankedStudent[] = [];
  const unqualifiedRaw: MindGateRankedStudent[] = [];
  const allByUserId: Record<string, MindGateRankedStudent> = {};

  for (const record of unique) {
    const standing = buildMindGateStanding(record, config);
    if (standing.qualified) {
      qualifiedRaw.push(standing);
    } else {
      unqualifiedRaw.push(standing);
    }
  }

  qualifiedRaw.sort(compareMindGateStudents);
  const qualified: MindGateRankedStudent[] = [];
  for (let i = 0; i < qualifiedRaw.length; i += 1) {
    const curr = qualifiedRaw[i];
    let mindGateRank = i + 1;
    if (i > 0 && areMindGateTied(qualified[i - 1], curr)) {
      mindGateRank = qualified[i - 1].mindGateRank ?? i + 1;
    }
    const ranked: MindGateRankedStudent = { ...curr, mindGateRank };
    qualified.push(ranked);
    allByUserId[ranked.userId] = ranked;
  }

  unqualifiedRaw.sort(compareMindGateStudents);
  const unqualified: MindGateRankedStudent[] = unqualifiedRaw.map((student) => {
    const row = { ...student, mindGateRank: null };
    allByUserId[row.userId] = row;
    return row;
  });

  return { config, qualified, unqualified, allByUserId };
}

/* ============================================================================
 * SERVER-SIDE QUIZ SUBMISSION EVALUATOR
 * Tracks overall AND per-difficulty (Easy / Medium / Hard) counts accurately.
 * Excludes unanswered, invalid, and duplicate submissions.
 * ============================================================================ */

export interface VerifiableQuestion {
  questionId: string;
  correctIndex: number;
  optionCount: number;
  fingerprint: string;
  difficulty: QuestionDifficulty;
}

export interface AnswerSubmissionItem {
  questionId: string;
  selectedIndex: number | null | undefined;
}

export interface DifficultyDelta {
  attempted: number;
  correct: number;
}

export interface EvaluatedQuizSubmission {
  validAttempts: number;
  validCorrect: number;
  accuracy: number | null;
  byDifficulty: {
    Easy: DifficultyDelta;
    Medium: DifficultyDelta;
    Hard: DifficultyDelta;
  };
  ignoredUnanswered: number;
  ignoredDuplicates: number;
  ignoredInvalid: number;
  acceptedQuestionIds: string[];
  acceptedFingerprints: string[];
  resultsByQuestionId: Record<
    string,
    {
      selectedIndex: number;
      correctIndex: number;
      isCorrect: boolean;
      difficulty: QuestionDifficulty;
    }
  >;
}

export function evaluateQuizSubmission(
  questions: VerifiableQuestion[],
  submittedAnswers: AnswerSubmissionItem[],
  previouslyAnsweredFingerprints?: ReadonlySet<string>
): EvaluatedQuizSubmission {
  const questionMap = new Map<string, VerifiableQuestion>();
  for (const q of questions) {
    if (q && q.questionId) {
      questionMap.set(q.questionId, q);
    }
  }

  const seenQuestionIds = new Set<string>();
  const seenSessionFingerprints = new Set<string>();

  let validAttempts = 0;
  let validCorrect = 0;
  let ignoredUnanswered = 0;
  let ignoredDuplicates = 0;
  let ignoredInvalid = 0;

  const byDifficulty: EvaluatedQuizSubmission["byDifficulty"] = {
    Easy: { attempted: 0, correct: 0 },
    Medium: { attempted: 0, correct: 0 },
    Hard: { attempted: 0, correct: 0 },
  };

  const acceptedQuestionIds: string[] = [];
  const acceptedFingerprints: string[] = [];
  const resultsByQuestionId: EvaluatedQuizSubmission["resultsByQuestionId"] = {};

  if (!Array.isArray(submittedAnswers)) {
    return {
      validAttempts: 0,
      validCorrect: 0,
      accuracy: null,
      byDifficulty,
      ignoredUnanswered: 0,
      ignoredDuplicates: 0,
      ignoredInvalid: 0,
      acceptedQuestionIds,
      acceptedFingerprints,
      resultsByQuestionId,
    };
  }

  for (const item of submittedAnswers) {
    if (
      !item ||
      typeof item.questionId !== "string" ||
      !item.questionId.trim()
    ) {
      ignoredInvalid += 1;
      continue;
    }

    const question = questionMap.get(item.questionId);
    if (!question) {
      ignoredInvalid += 1;
      continue;
    }

    // Unanswered questions do not count as attempts.
    if (
      item.selectedIndex === null ||
      item.selectedIndex === undefined ||
      item.selectedIndex === -1
    ) {
      ignoredUnanswered += 1;
      continue;
    }

    const selected = Number(item.selectedIndex);
    if (
      !Number.isInteger(selected) ||
      selected < 0 ||
      selected >= question.optionCount
    ) {
      ignoredInvalid += 1;
      continue;
    }

    // Prevent duplicate submissions of the same question ID or identical content.
    if (
      seenQuestionIds.has(question.questionId) ||
      seenSessionFingerprints.has(question.fingerprint) ||
      previouslyAnsweredFingerprints?.has(question.fingerprint)
    ) {
      ignoredDuplicates += 1;
      continue;
    }

    seenQuestionIds.add(question.questionId);
    seenSessionFingerprints.add(question.fingerprint);

    const isCorrect = selected === question.correctIndex;
    const diff: QuestionDifficulty =
      question.difficulty === "Easy" ||
      question.difficulty === "Medium" ||
      question.difficulty === "Hard"
        ? question.difficulty
        : "Medium";

    validAttempts += 1;
    byDifficulty[diff].attempted += 1;
    if (isCorrect) {
      validCorrect += 1;
      byDifficulty[diff].correct += 1;
    }

    acceptedQuestionIds.push(question.questionId);
    acceptedFingerprints.push(question.fingerprint);
    resultsByQuestionId[question.questionId] = {
      selectedIndex: selected,
      correctIndex: question.correctIndex,
      isCorrect,
      difficulty: diff,
    };
  }

  return {
    validAttempts,
    validCorrect,
    accuracy: calculateAccuracy(validCorrect, validAttempts),
    byDifficulty,
    ignoredUnanswered,
    ignoredDuplicates,
    ignoredInvalid,
    acceptedQuestionIds,
    acceptedFingerprints,
    resultsByQuestionId,
  };
}
