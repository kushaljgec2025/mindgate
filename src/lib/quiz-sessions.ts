import crypto from "node:crypto";
import type { VerifiableQuestion } from "./ranking";

export interface GeneratedQuestionPayload {
  id: number;
  questionId: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
}

interface SignedSessionPayload {
  v: 1;
  sessionId: string;
  userId: string;
  issuedAt: number;
  expiresAt: number;
  questions: VerifiableQuestion[];
}

export const SESSION_TTL_MS = 3 * 60 * 60 * 1000; // 3 hours
const MAX_TRACKED_SESSIONS = 10_000;
const MAX_TRACKED_USERS = 10_000;

// In-memory replay & duplicate-question tracking (single-instance).
// Cleared automatically when entries expire.
const submittedSessions = new Map<string, number>();
const userAnsweredFingerprints = new Map<string, Set<string>>();

function getSessionSecret(overrideSecret?: string): string {
  const secret =
    overrideSecret?.trim() ||
    process.env.QUIZ_SESSION_SECRET?.trim() ||
    process.env.CLERK_SECRET_KEY?.trim();

  if (!secret) {
    throw new Error(
      "Missing QUIZ_SESSION_SECRET or CLERK_SECRET_KEY for quiz session signing."
    );
  }
  return secret;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Generates a deterministic SHA-256 fingerprint for a question based on its
 * text and options so duplicate questions cannot inflate a student's attempts
 * across repeated sessions. Difficulty is intentionally excluded.
 */
export function computeQuestionFingerprint(
  question: string,
  options: string[]
): string {
  const canonical = JSON.stringify({
    q: normalizeText(String(question ?? "")),
    o: (Array.isArray(options) ? options : []).map((opt) =>
      normalizeText(String(opt ?? ""))
    ),
  });
  return crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 24);
}

/**
 * Validates raw Gemini output items and attaches canonical questionIds.
 */
<<<<<<< HEAD
export function attachQuestionIds<
  T extends {
    id?: number | string;
=======
export function attachQuestionIds(
  rawQuestions: Array<{
    id?: number;
>>>>>>> main
    question: string;
    options: string[];
    correct: number;
    explanation: string;
    topic: string;
    difficulty: "Easy" | "Medium" | "Hard";
<<<<<<< HEAD
  },
>(
  rawQuestions: T[]
): {
  questions: Array<T & { questionId: string; id: number | string }>;
  verifiableQuestions: VerifiableQuestion[];
} {
  const questions: Array<T & { questionId: string; id: number | string }> = [];
=======
  }>
): {
  questions: GeneratedQuestionPayload[];
  verifiableQuestions: VerifiableQuestion[];
} {
  const questions: GeneratedQuestionPayload[] = [];
>>>>>>> main
  const verifiableQuestions: VerifiableQuestion[] = [];

  for (let idx = 0; idx < rawQuestions.length; idx += 1) {
    const item = rawQuestions[idx];
    if (!item || typeof item.question !== "string" || !Array.isArray(item.options)) {
      continue;
    }
    const optionCount = item.options.length;
    const correctIndex = Number(item.correct);
    if (
      optionCount < 2 ||
      !Number.isInteger(correctIndex) ||
      correctIndex < 0 ||
      correctIndex >= optionCount
    ) {
      continue;
    }

    const fingerprint = computeQuestionFingerprint(item.question, item.options);
    const questionId = `q_${idx + 1}_${fingerprint.slice(0, 12)}`;
<<<<<<< HEAD
    const normalizedDifficulty =
      item.difficulty === "Easy" ||
      item.difficulty === "Medium" ||
      item.difficulty === "Hard"
        ? item.difficulty
        : "Medium";

    questions.push({
      ...item,
      id:
        typeof item.id === "number" || typeof item.id === "string"
          ? item.id
          : idx + 1,
      questionId,
      correct: correctIndex,
      explanation: String(item.explanation ?? ""),
      topic: String(item.topic ?? "General"),
      difficulty: normalizedDifficulty,
=======

    questions.push({
      id: typeof item.id === "number" ? item.id : idx + 1,
      questionId,
      question: item.question,
      options: item.options,
      correct: correctIndex,
      explanation: String(item.explanation ?? ""),
      topic: String(item.topic ?? "General"),
      difficulty:
        item.difficulty === "Easy" ||
        item.difficulty === "Medium" ||
        item.difficulty === "Hard"
          ? item.difficulty
          : "Medium",
>>>>>>> main
    });

    verifiableQuestions.push({
      questionId,
      correctIndex,
      optionCount,
      fingerprint,
<<<<<<< HEAD
      difficulty: normalizedDifficulty,
=======
      difficulty:
        item.difficulty === "Easy" ||
        item.difficulty === "Medium" ||
        item.difficulty === "Hard"
          ? item.difficulty
          : "Medium",
>>>>>>> main
    });
  }

  return { questions, verifiableQuestions };
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

/**
 * Issues a tamper-proof HMAC-SHA256 quiz session token bound to a Clerk userId.
 */
export function createQuizSessionToken(
  userId: string,
  verifiableQuestions: VerifiableQuestion[],
  options?: { secret?: string; nowMs?: number; ttlMs?: number; sessionId?: string }
): { sessionId: string; sessionToken: string; expiresAt: number } {
  const secret = getSessionSecret(options?.secret);
  const nowMs = options?.nowMs ?? Date.now();
  const ttlMs = options?.ttlMs ?? SESSION_TTL_MS;
  const sessionId = options?.sessionId ?? crypto.randomUUID();
  const expiresAt = nowMs + ttlMs;

  const payload: SignedSessionPayload = {
    v: 1,
    sessionId,
    userId,
    issuedAt: nowMs,
    expiresAt,
    questions: verifiableQuestions,
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(encoded, secret);

  return {
    sessionId,
    sessionToken: `${encoded}.${signature}`,
    expiresAt,
  };
}

export type VerifySessionResult =
  | { ok: true; payload: SignedSessionPayload }
  | { ok: false; code: "INVALID_TOKEN" | "EXPIRED" | "USER_MISMATCH"; error: string };

/**
 * Verifies the signature, expiration, structure, and owning user of a quiz session token.
 */
export function verifyQuizSessionToken(
  token: string,
  expectedUserId: string,
  options?: { secret?: string; nowMs?: number }
): VerifySessionResult {
  if (typeof token !== "string" || !token.includes(".")) {
    return {
      ok: false,
      code: "INVALID_TOKEN",
      error: "Invalid quiz session token.",
    };
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      ok: false,
      code: "INVALID_TOKEN",
      error: "Malformed quiz session token.",
    };
  }

  let secret: string;
  try {
    secret = getSessionSecret(options?.secret);
  } catch {
    return {
      ok: false,
      code: "INVALID_TOKEN",
      error: "Server session signing key is not configured.",
    };
  }

  const expectedSig = signPayload(parts[0], secret);
  const providedBuf = Buffer.from(parts[1], "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      ok: false,
      code: "INVALID_TOKEN",
      error: "Quiz session signature verification failed.",
    };
  }

  let parsed: SignedSessionPayload;
  try {
    parsed = JSON.parse(
      Buffer.from(parts[0], "base64url").toString("utf8")
    ) as SignedSessionPayload;
  } catch {
    return {
      ok: false,
      code: "INVALID_TOKEN",
      error: "Quiz session payload could not be parsed.",
    };
  }

  if (
    !parsed ||
    parsed.v !== 1 ||
    typeof parsed.sessionId !== "string" ||
    typeof parsed.userId !== "string" ||
    !Array.isArray(parsed.questions) ||
    typeof parsed.expiresAt !== "number"
  ) {
    return {
      ok: false,
      code: "INVALID_TOKEN",
      error: "Quiz session payload is invalid.",
    };
  }

  const nowMs = options?.nowMs ?? Date.now();
  if (nowMs > parsed.expiresAt) {
    return {
      ok: false,
      code: "EXPIRED",
      error: "Quiz session has expired. Please start a new practice session.",
    };
  }

  if (parsed.userId !== expectedUserId) {
    return {
      ok: false,
      code: "USER_MISMATCH",
      error: "This quiz session belongs to a different user.",
    };
  }

  return { ok: true, payload: parsed };
}

function pruneExpiredSessions(nowMs: number): void {
  for (const [id, expiresAt] of submittedSessions.entries()) {
    if (nowMs > expiresAt) {
      submittedSessions.delete(id);
    }
  }
  while (submittedSessions.size > MAX_TRACKED_SESSIONS) {
    const oldestKey = submittedSessions.keys().next().value;
    if (!oldestKey) break;
    submittedSessions.delete(oldestKey);
  }
}

export function isSessionAlreadySubmitted(sessionId: string): boolean {
  pruneExpiredSessions(Date.now());
  return submittedSessions.has(sessionId);
}

export function markSessionSubmitted(
  sessionId: string,
  expiresAt: number
): void {
  pruneExpiredSessions(Date.now());
  submittedSessions.set(sessionId, expiresAt);
}

export function getUserAnsweredFingerprints(userId: string): Set<string> {
  return userAnsweredFingerprints.get(userId) ?? new Set<string>();
}

export function recordUserAnsweredFingerprints(
  userId: string,
  fingerprints: string[]
): void {
  if (fingerprints.length === 0) return;

  let set = userAnsweredFingerprints.get(userId);
  if (!set) {
    if (userAnsweredFingerprints.size >= MAX_TRACKED_USERS) {
      const oldestUser = userAnsweredFingerprints.keys().next().value;
      if (oldestUser) userAnsweredFingerprints.delete(oldestUser);
    }
    set = new Set<string>();
    userAnsweredFingerprints.set(userId, set);
  }

  for (const fp of fingerprints) {
    set.add(fp);
  }
}

/**
 * Test helper to reset in-memory dedup tracking between test cases.
 */
export function __resetSessionTrackingForTests(): void {
  submittedSessions.clear();
  userAnsweredFingerprints.clear();
}
