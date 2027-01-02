import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { branchQuestionBanks } from "@/app/(data)/staticData";
import {
  attachQuestionIds,
  createQuizSessionToken,
} from "@/lib/quiz-sessions";
import {
  setQuizSecurityCookies,
  stripSensitiveQuestionFields,
} from "@/lib/secure-quiz-cookie";
import type { Question } from "@/lib/question-types";

export const dynamic = "force-dynamic";

const ALLOWED_DIFFICULTIES = new Set(["Easy", "Medium", "Hard"]);

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required to start a quiz." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const body = await req.json();
    const stream = typeof body?.stream === "string" ? body.stream.trim() : "";
    const selectedTopics = Array.isArray(body?.topics)
      ? body.topics.filter(
          (t: unknown): t is string =>
            typeof t === "string" && t.trim().length > 0
        )
      : [];
    const targetDifficulty =
      typeof body?.difficulty === "string" &&
      ALLOWED_DIFFICULTIES.has(body.difficulty)
        ? body.difficulty
        : "Medium";
    const rawCount = Number(body?.questionCount ?? 10);
    const targetCount = Number.isFinite(rawCount)
      ? Math.min(Math.max(Math.trunc(rawCount), 1), 25)
      : 10;

    const activeBank = branchQuestionBanks[stream] || [];
    if (activeBank.length === 0) {
      return NextResponse.json(
        { error: "No curated question bank found for the selected stream." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const sortPool = (list: Question[]) =>
      [...list].sort((a, b) => {
        const diffScoreA = a.difficulty === targetDifficulty ? 0 : 1;
        const diffScoreB = b.difficulty === targetDifficulty ? 0 : 1;
        if (diffScoreA !== diffScoreB) return diffScoreA - diffScoreB;
        const diagScoreA = a.diagramSvg || a.imageUrl ? 0 : 1;
        const diagScoreB = b.diagramSvg || b.imageUrl ? 0 : 1;
        return diagScoreA - diagScoreB;
      });

    const matchingTopics =
      selectedTopics.length > 0
        ? sortPool(activeBank.filter((q) => selectedTopics.includes(q.topic)))
        : sortPool(activeBank);

    const selected = [...matchingTopics.slice(0, targetCount)];
    if (selected.length < targetCount) {
      const usedIds = new Set(selected.map((q) => q.id));
      const extras = sortPool(activeBank.filter((q) => !usedIds.has(q.id)));
      selected.push(...extras.slice(0, targetCount - selected.length));
    }

    const normalizedForSigning = selected.map((q) => ({
      ...q,
      correct: typeof q.correct === "number" ? q.correct : 0,
      explanation: typeof q.explanation === "string" ? q.explanation : "",
    }));

    const { questions, verifiableQuestions } =
      attachQuestionIds(normalizedForSigning);
    const { sessionId, sessionToken, expiresAt } = createQuizSessionToken(
      userId,
      verifiableQuestions
    );

    // Strip `correct` and `explanation` so zero answer keys reach DevTools/localStorage.
    const publicQuestions = stripSensitiveQuestionFields(questions);
    const solutions = questions.map((q) => ({
      questionId: q.questionId,
      correct: q.correct,
      explanation: q.explanation,
    }));

    const toppedUp =
      selectedTopics.length > 0 && matchingTopics.length < selected.length;

    const res = NextResponse.json(
      {
        sessionId,
        expiresAt,
        toppedUp,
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
    console.error("POST /api/quiz/start ERROR:", error);
    return NextResponse.json(
      { error: "Failed to start quiz session." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
