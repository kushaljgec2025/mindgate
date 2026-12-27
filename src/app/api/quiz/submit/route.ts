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

  if (typeof record?.sessionToken !== "string" || !record.sessionToken.trim()) {
    return NextResponse.json(
      { error: "Missing quiz sessionToken." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const verification = verifyQuizSessionToken(record.sessionToken, userId);
  if (!verification.ok) {
    const status = verification.code === "USER_MISMATCH" ? 403 : 400;
    return NextResponse.json(
      { error: verification.error, code: verification.code },
      { status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { sessionId, expiresAt, questions } = verification.payload;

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

  if (evaluation.validAttempts === 0) {
    return NextResponse.json(
      {
        error:
          "No new valid answers were submitted. Unanswered, invalid, or duplicate questions are not counted.",
        code: "NO_VALID_ATTEMPTS",
        submission: {
          validAttempts: 0,
          validCorrect: 0,
          accuracy: null,
          byDifficulty: evaluation.byDifficulty,
          ignoredUnanswered: evaluation.ignoredUnanswered,
          ignoredDuplicates: evaluation.ignoredDuplicates,
          ignoredInvalid: evaluation.ignoredInvalid,
        },
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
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

    return NextResponse.json(
      {
        sessionId,
        updatedAt,
        difficultyPersisted,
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
  } catch (error) {
    const serviceErr =
      error instanceof StatsServiceError
        ? error
        : new StatsServiceError("Failed to record quiz submission.", 500);
    return NextResponse.json(
      {
        error: serviceErr.message,
        code: serviceErr.code,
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
  }
}
