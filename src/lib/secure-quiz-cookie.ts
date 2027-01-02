import crypto from "node:crypto";
import zlib from "node:zlib";
import type { NextResponse } from "next/server";
import type { Question } from "@/lib/question-types";

export const QUIZ_KEY_COOKIE_PREFIX = "mindgate_quiz_key";
export const QUIZ_KEY_COUNT_COOKIE = "mindgate_quiz_key_n";
export const QUIZ_SESSION_COOKIE = "mindgate_quiz_session";
const MAX_COOKIE_CHUNK_SIZE = 3400;
const MAX_COOKIE_CHUNKS = 12;
const COOKIE_MAX_AGE_SECONDS = 3 * 60 * 60; // 3 hours

export interface StoredQuestionSolution {
  questionId: string;
  correct: number;
  explanation: string;
}

interface SealedSolutionPayload {
  v: 1;
  userId: string;
  sessionId: string;
  startedAt: number;
  allowedDurationSec: number;
  expiresAt: number;
  solutions: StoredQuestionSolution[];
}

function getEncryptionKey(overrideSecret?: string): Buffer {
  const secret =
    overrideSecret?.trim() ||
    process.env.QUIZ_SESSION_SECRET?.trim() ||
    process.env.CLERK_SECRET_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();

  if (!secret) {
    throw new Error(
      "Missing QUIZ_SESSION_SECRET or CLERK_SECRET_KEY for quiz encryption."
    );
  }
  return crypto.createHash("sha256").update(secret).digest();
}

/**
 * Strips `correct` and `explanation` from every question before sending to
 * the browser or persisting in client-side state / localStorage.
 */
export function stripSensitiveQuestionFields<T extends Partial<Question>>(
  questions: T[]
): Array<Omit<T, "correct" | "explanation">> {
  return questions.map((q) => {
    const { correct: _c, explanation: _e, ...safe } = q as T & {
      correct?: unknown;
      explanation?: unknown;
    };
    void _c;
    void _e;
    return safe as Omit<T, "correct" | "explanation">;
  });
}

/**
 * Compresses (deflateRaw) and encrypts (AES-256-GCM) an arbitrary JSON payload
 * into an opaque, tamper-proof base64url string.
 */
export function sealEncryptedPayload<T>(
  payload: T,
  overrideSecret?: string
): string {
  const key = getEncryptionKey(overrideSecret);
  const iv = crypto.randomBytes(12);
  const compressed = zlib.deflateRawSync(
    Buffer.from(JSON.stringify(payload), "utf8")
  );
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(compressed), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString("base64url");
}

/**
 * Decrypts and verifies an AES-256-GCM sealed payload. Returns `null` if the
 * ciphertext is malformed, modified, or encrypted with a different key.
 */
export function unsealEncryptedPayload<T>(
  token: string,
  overrideSecret?: string
): T | null {
  if (typeof token !== "string" || token.length < 32) return null;
  try {
    const key = getEncryptionKey(overrideSecret);
    const raw = Buffer.from(token, "base64url");
    if (raw.length <= 28) return null;
    const iv = raw.subarray(0, 12);
    const authTag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decompressed = zlib.inflateRawSync(
      Buffer.concat([decipher.update(ciphertext), decipher.final()])
    );
    return JSON.parse(decompressed.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function sealSolutionKey(
  userId: string,
  sessionId: string,
  solutions: StoredQuestionSolution[],
  options?: {
    expiresAt?: number;
    startedAt?: number;
    allowedDurationSec?: number;
    secret?: string;
  }
): string {
  const startedAt = options?.startedAt ?? Date.now();
  const allowedDurationSec =
    options?.allowedDurationSec ?? Math.max(120, solutions.length * 120);
  const payload: SealedSolutionPayload = {
    v: 1,
    userId,
    sessionId,
    startedAt,
    allowedDurationSec,
    expiresAt: options?.expiresAt ?? startedAt + COOKIE_MAX_AGE_SECONDS * 1000,
    solutions,
  };
  return sealEncryptedPayload(payload, options?.secret);
}

export function unsealSolutionKey(
  token: string,
  expectedUserId: string,
  options?: { secret?: string; nowMs?: number }
): SealedSolutionPayload | null {
  const parsed = unsealEncryptedPayload<SealedSolutionPayload>(
    token,
    options?.secret
  );
  if (
    !parsed ||
    parsed.v !== 1 ||
    typeof parsed.userId !== "string" ||
    typeof parsed.sessionId !== "string" ||
    typeof parsed.expiresAt !== "number" ||
    !Array.isArray(parsed.solutions)
  ) {
    return null;
  }
  const nowMs = options?.nowMs ?? Date.now();
  if (nowMs > parsed.expiresAt) return null;
  if (parsed.userId !== expectedUserId) return null;
  return parsed;
}

export function splitIntoChunks(
  value: string,
  chunkSize = MAX_COOKIE_CHUNK_SIZE
): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += chunkSize) {
    chunks.push(value.slice(i, i + chunkSize));
  }
  return chunks;
}

function getCookieOptions(maxAge = COOKIE_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

function parseCookieHeader(cookieHeader: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key) {
      try {
        map.set(key, decodeURIComponent(val));
      } catch {
        map.set(key, val);
      }
    }
  }
  return map;
}

/**
 * Stores the encrypted solution key + encrypted signed session token in
 * HttpOnly cookies on the response (chunks automatically if > 3.4 KB).
 */
export function setQuizSecurityCookies(
  res: NextResponse,
  params: {
    userId: string;
    sessionId: string;
    sessionToken: string;
    solutions: StoredQuestionSolution[];
    expiresAt: number;
  }
): void {
  // Clear any stale chunks from a previous quiz first
  clearQuizSecurityCookies(res);

  const sealedSolutions = sealSolutionKey(
    params.userId,
    params.sessionId,
    params.solutions,
    {
      expiresAt: params.expiresAt,
      startedAt: Date.now(),
      allowedDurationSec: Math.max(120, params.solutions.length * 120),
    }
  );
  const chunks = splitIntoChunks(sealedSolutions, MAX_COOKIE_CHUNK_SIZE);
  const opts = getCookieOptions();

  res.cookies.set(QUIZ_KEY_COUNT_COOKIE, String(chunks.length), opts);
  chunks.forEach((chunk, idx) => {
    res.cookies.set(`${QUIZ_KEY_COOKIE_PREFIX}_${idx}`, chunk, opts);
  });

  // Also keep the HMAC-signed sessionToken opaque inside an HttpOnly cookie
  const sealedSession = sealEncryptedPayload({ t: params.sessionToken });
  res.cookies.set(QUIZ_SESSION_COOKIE, sealedSession, opts);
}

/**
 * Reads & decrypts the solution key from HttpOnly cookies on an incoming Request.
 */
export function readSolutionKeyFromRequest(
  req: Request,
  expectedUserId: string
): SealedSolutionPayload | null {
  const cookies = parseCookieHeader(req.headers.get("cookie"));
  const countRaw = Number(cookies.get(QUIZ_KEY_COUNT_COOKIE) ?? "0");
  if (
    !Number.isInteger(countRaw) ||
    countRaw <= 0 ||
    countRaw > MAX_COOKIE_CHUNKS
  ) {
    return null;
  }

  let combined = "";
  for (let i = 0; i < countRaw; i++) {
    const part = cookies.get(`${QUIZ_KEY_COOKIE_PREFIX}_${i}`);
    if (!part) return null;
    combined += part;
  }

  return unsealSolutionKey(combined, expectedUserId);
}

/**
 * Reads & decrypts the signed HMAC sessionToken from the HttpOnly cookie.
 */
export function readSessionTokenFromRequest(req: Request): string | null {
  const cookies = parseCookieHeader(req.headers.get("cookie"));
  const raw = cookies.get(QUIZ_SESSION_COOKIE);
  if (!raw) return null;
  const parsed = unsealEncryptedPayload<{ t?: string }>(raw);
  return typeof parsed?.t === "string" && parsed.t.trim() ? parsed.t : null;
}

/**
 * Clears all quiz security HttpOnly cookies (call after final submission or discard).
 */
export function clearQuizSecurityCookies(res: NextResponse): void {
  const expiredOpts = getCookieOptions(0);
  res.cookies.set(QUIZ_KEY_COUNT_COOKIE, "", expiredOpts);
  res.cookies.set(QUIZ_SESSION_COOKIE, "", expiredOpts);
  for (let i = 0; i < MAX_COOKIE_CHUNKS; i++) {
    res.cookies.set(`${QUIZ_KEY_COOKIE_PREFIX}_${i}`, "", expiredOpts);
  }
}
