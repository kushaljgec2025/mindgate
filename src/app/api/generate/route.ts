import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateAIQuestions } from "../../utils/AIModel";
import {
  attachQuestionIds,
  createQuizSessionToken,
} from "@/lib/quiz-sessions";

const ALLOWED_DIFFICULTIES = new Set(["Easy", "Medium", "Hard"]);

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
<<<<<<< HEAD
    return NextResponse.json(
      { error: "Authentication required to generate questions." },
      { status: 401 }
=======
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
          .filter((t: unknown): t is string => typeof t === "string" && t.trim().length > 0)
          .map((t: string) => t.trim())
      : [];
    const difficulty =
      typeof body?.difficulty === "string" && ALLOWED_DIFFICULTIES.has(body.difficulty)
        ? body.difficulty
        : "Medium";
    const rawCount = Number(body?.questionCount ?? 10);
    const questionCount = Number.isFinite(rawCount)
      ? Math.min(Math.max(Math.trunc(rawCount), 1), 20)
      : 10;

    if (!stream || topics.length === 0) {
      return NextResponse.json(
        { error: "Stream and at least one topic are required." },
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

    return NextResponse.json(
      {
        sessionId,
        sessionToken,
        expiresAt,
        questions,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("API ERROR:", error);

    return NextResponse.json(
      { error: "Failed to generate questions" },
      { status: 500 }
>>>>>>> main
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

    return NextResponse.json(
      {
        sessionId,
        sessionToken,
        expiresAt,
        questions,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate questions";
    console.error("API /api/generate ERROR:", message);

    const status = /429|rate|quota/i.test(message) ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
