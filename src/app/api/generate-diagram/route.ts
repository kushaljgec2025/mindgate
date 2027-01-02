import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateQuestionDiagram } from "../../utils/AIModel";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required to generate diagrams." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const body = await req.json();
    const question =
      typeof body?.question === "string" ? body.question.trim() : "";

    if (!question) {
      return NextResponse.json(
        { error: "Question text is required to generate a diagram." },
        { status: 400 },
      );
    }

    const result = await generateQuestionDiagram({
      question,
      options: Array.isArray(body?.options) ? body.options : undefined,
      topic: typeof body?.topic === "string" ? body.topic : undefined,
      explanation:
        typeof body?.explanation === "string" ? body.explanation : undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate diagram";
    console.error("GENERATE DIAGRAM API ERROR:", message);
    const isUnavailable = /503|UNAVAILABLE|high demand|overloaded/i.test(
      message,
    );
    const isRateLimited = /429|rate|quota/i.test(message);
    const status = isUnavailable ? 503 : isRateLimited ? 429 : 500;
    return NextResponse.json(
      {
        error: isUnavailable
          ? "Diagram AI model is temporarily busy. Please retry in a few seconds."
          : isRateLimited
            ? "Diagram AI rate limit reached. Please wait a moment and retry."
            : "Failed to generate diagram",
      },
      { status },
    );
  }
}
