import { NextResponse } from "next/server";
import { generateAIQuestions } from "../../utils/AIModel";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const stream = typeof body?.stream === "string" ? body.stream.trim() : "";
    const topics = Array.isArray(body?.topics)
      ? body.topics.filter((t: unknown): t is string => typeof t === "string")
      : [];
    const difficulty =
      typeof body?.difficulty === "string" ? body.difficulty : "Medium";
    const questionCount = Math.min(
      Math.max(Math.trunc(Number(body?.questionCount ?? 10)), 1),
      25,
    );

    if (!stream) {
      return NextResponse.json(
        { error: "Please select an engineering stream." },
        { status: 400 },
      );
    }

    const data = await generateAIQuestions({
      stream,
      topics,
      difficulty,
      questionCount,
    });

    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate questions";
    console.error("API /api/generate ERROR:", message);

    const status = /429|rate|quota/i.test(message) ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
