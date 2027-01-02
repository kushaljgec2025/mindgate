import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateAIQuestions } from "../../utils/AIModel";
import {
  attachQuestionIds,
  createQuizSessionToken,
} from "@/lib/quiz-sessions";
import {
  setQuizSecurityCookies,
  stripSensitiveQuestionFields,
} from "@/lib/secure-quiz-cookie";

const ALLOWED_DIFFICULTIES = new Set(["Easy", "Medium", "Hard"]);

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required to generate questions." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const stream = typeof body?.stream === "string" ? body.stream.trim() : "";
    const topics = Array.isArray(body?.topics)
      ? body.topics
          .filter(
            (t: unknown): t is string =>
              typeof t === "string" && t.trim().length > 0
          )
          .map((t: string) => t.trim())
      : [];
    const difficulty =
      typeof body?.difficulty === "string" &&
      ALLOWED_DIFFICULTIES.has(body.difficulty)
        ? body.difficulty
        : "Medium";
    const rawCount = Number(body?.questionCount ?? 10);
    const questionCount = Number.isFinite(rawCount)
      ? Math.min(Math.max(Math.trunc(rawCount), 1), 25)
      : 10;

    if (!stream) {
      return NextResponse.json(
        { error: "Please select an engineering stream." },
        { status: 400 }
      );
    }

    const rawQuestions = await generateAIQuestions({
      stream,
      topics,
      difficulty,
      questionCount,
    });

    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
      return NextResponse.json(
        { error: "AI returned an invalid question list." },
        { status: 502 }
      );
    }

    const { questions, verifiableQuestions } = attachQuestionIds(rawQuestions);
    if (questions.length === 0) {
      return NextResponse.json(
        { error: "Generated questions failed validation." },
        { status: 502 }
      );
    }

    const { sessionId, sessionToken, expiresAt } = createQuizSessionToken(
      userId,
      verifiableQuestions
    );

    // Strip `correct` and `explanation` so the answer key NEVER leaks to the client.
    const publicQuestions = stripSensitiveQuestionFields(questions);
    const solutions = questions.map((q) => ({
      questionId: q.questionId,
      correct: q.correct,
      explanation: q.explanation,
    }));

    const res = NextResponse.json(
      {
        sessionId,
        expiresAt,
        questions: publicQuestions,
      },
      { headers: { "Cache-Control": "no-store" } }
    );

    setQuizSecurityCookies(res, {
      userId,
      sessionId,
      sessionToken,
      solutions,
      expiresAt,
    });

    return res;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate questions";
    console.error("API /api/generate ERROR:", message);

    const isUnavailable = /503|UNAVAILABLE|high demand|overloaded/i.test(
      message
    );
    const isRateLimited = /429|rate|quota/i.test(message);
    const status = isUnavailable ? 503 : isRateLimited ? 429 : 500;
    const friendlyError = isUnavailable
      ? "The AI model is temporarily experiencing high demand. Please try again in a few seconds, or use the Instant Question Bank."
      : isRateLimited
        ? "AI rate limit reached. Please wait a moment and try again, or use the Instant Question Bank."
        : message;
    return NextResponse.json({ error: friendlyError }, { status });
  }
}
