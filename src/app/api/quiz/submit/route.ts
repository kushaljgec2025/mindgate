import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  evaluateQuizSubmission,
  type AnswerSubmissionItem,
} from "@/lib/ranking";
import {
  getUserAnsweredFingerprints,
  isSessionAlreadySubmitted,
  markSessionSubmitted,
  recordUserAnsweredFingerprints,
  verifyQuizSessionToken,
} from "@/lib/quiz-sessions";
import {
  clearQuizSecurityCookies,
  readSessionTokenFromRequest,
  readSolutionKeyFromRequest,
} from "@/lib/secure-quiz-cookie";
import {
  recordVerifiedQuizSubmission,
  StatsServiceError,
} from "@/lib/stats-service";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const record = body as {
    sessionToken?: unknown;
    answers?: unknown;
  };

  // Prefer the encrypted HttpOnly cookie; fall back to body token for backward compatibility.
  const token =
    readSessionTokenFromRequest(req) ||
    (typeof record?.sessionToken === "string" ? record.sessionToken.trim() : "");

  if (!token) {
    return NextResponse.json(
      { error: "Missing active quiz session." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const verification = verifyQuizSessionToken(token, userId);
  if (!verification.ok) {
    const status = verification.code === "USER_MISMATCH" ? 403 : 400;
    return NextResponse.json(
      { error: verification.error, code: verification.code },
      { status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { sessionId, expiresAt, questions } = verification.payload;
  const sealedSolutions = readSolutionKeyFromRequest(req, userId);
  const solutions =
    sealedSolutions?.sessionId === sessionId
      ? sealedSolutions.solutions
      : [];

  // Server-side timing audit (derived from tamper-proof HttpOnly cookie)
  const serverStartedAt = sealedSolutions?.startedAt ?? null;
  const allowedDurationSec =
    sealedSolutions?.allowedDurationSec ?? questions.length * 120;
  const serverElapsedSec =
    serverStartedAt !== null
      ? Math.max(0, Math.floor((Date.now() - serverStartedAt) / 1000))
      : null;
  const timeExpiredOnServer =
    serverElapsedSec !== null && serverElapsedSec > allowedDurationSec + 30;

  if (isSessionAlreadySubmitted(sessionId)) {
    return NextResponse.json(
      {
        error: "This quiz session has already been submitted.",
        code: "DUPLICATE_SESSION",
      },
      { status: 409, headers: { "Cache-Control": "no-store" } }
    );
  }

  const submittedAnswers = Array.isArray(record.answers)
    ? (record.answers as AnswerSubmissionItem[])
    : [];

  // Score authoritatively using the signed server question key & difficulty.
  // Any client-sent score, accuracy, difficulty, or rank fields are ignored.
  const previousFingerprints = getUserAnsweredFingerprints(userId);
  const evaluation = evaluateQuizSubmission(
    questions,
    submittedAnswers,
    previousFingerprints
  );

  // Also compute raw session score (including repeated questions) so the
  // Quiz Completed UI accurately shows the student's score for this test.
  const answerMap = new Map<string, number>();
  for (const item of submittedAnswers) {
    if (
      item &&
      typeof item.questionId === "string" &&
      typeof item.selectedIndex === "number" &&
      Number.isInteger(item.selectedIndex)
    ) {
      answerMap.set(item.questionId, item.selectedIndex);
    }
  }
  const sessionCorrectCount = questions.reduce((sum, q) => {
    const picked = answerMap.get(q.questionId);
    return picked !== undefined && picked === q.correctIndex ? sum + 1 : sum;
  }, 0);

  // If the student skipped all questions (or every question was already answered
  // in an earlier session), return solutions & session score gracefully without
  // inflating ranking stats.
  if (evaluation.validAttempts === 0) {
    // Still lock & clear the session once final submission occurs so tokens cannot be replayed.
    markSessionSubmitted(sessionId, expiresAt);
    const res = NextResponse.json(
      {
        sessionId,
        sessionCorrectCount,
        serverElapsedSec,
        timeExpiredOnServer,
        solutions,
        submission: {
          validAttempts: 0,
          validCorrect: 0,
          accuracy: null,
          byDifficulty: evaluation.byDifficulty,
          ignoredUnanswered: evaluation.ignoredUnanswered,
          ignoredDuplicates: evaluation.ignoredDuplicates,
          ignoredInvalid: evaluation.ignoredInvalid,
          resultsByQuestionId: evaluation.resultsByQuestionId,
        },
        message:
          "No new valid answers were counted toward ranking stats.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
    clearQuizSecurityCookies(res);
    return res;
  }

  try {
    const {
      accuracyStats,
      mindGateStats,
      difficultyPersisted,
      updatedAt,
    } = await recordVerifiedQuizSubmission({
      userId,
      validAttempts: evaluation.validAttempts,
      validCorrect: evaluation.validCorrect,
      byDifficulty: evaluation.byDifficulty,
    });

    // Mark session & question fingerprints only after persistence succeeds.
    markSessionSubmitted(sessionId, expiresAt);
    recordUserAnsweredFingerprints(userId, evaluation.acceptedFingerprints);

    const res = NextResponse.json(
      {
        sessionId,
        updatedAt,
        difficultyPersisted,
        sessionCorrectCount,
        serverElapsedSec,
        timeExpiredOnServer,
        solutions,
        submission: {
          validAttempts: evaluation.validAttempts,
          validCorrect: evaluation.validCorrect,
          accuracy: evaluation.accuracy,
          byDifficulty: evaluation.byDifficulty,
          ignoredUnanswered: evaluation.ignoredUnanswered,
          ignoredDuplicates: evaluation.ignoredDuplicates,
          ignoredInvalid: evaluation.ignoredInvalid,
          resultsByQuestionId: evaluation.resultsByQuestionId,
        },
        accuracyStats,
        mindGateStats,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
    clearQuizSecurityCookies(res);
    return res;
  } catch (error) {
    const serviceErr =
      error instanceof StatsServiceError
        ? error
        : new StatsServiceError("Failed to record quiz submission.", 500);
    const res = NextResponse.json(
      {
        error: serviceErr.message,
        code: serviceErr.code,
        sessionCorrectCount,
        serverElapsedSec,
        timeExpiredOnServer,
        submission: {
          validAttempts: evaluation.validAttempts,
          validCorrect: evaluation.validCorrect,
          accuracy: evaluation.accuracy,
          byDifficulty: evaluation.byDifficulty,
          ignoredUnanswered: evaluation.ignoredUnanswered,
          ignoredDuplicates: evaluation.ignoredDuplicates,
          ignoredInvalid: evaluation.ignoredInvalid,
          resultsByQuestionId: evaluation.resultsByQuestionId,
        },
      },
      { status: serviceErr.status, headers: { "Cache-Control": "no-store" } }
    );
    clearQuizSecurityCookies(res);
    return res;
  }
}
