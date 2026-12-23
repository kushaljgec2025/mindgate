import { NextResponse } from "next/server";
import { generateQuestionDiagram } from "../../utils/AIModel";

export async function POST(req: Request) {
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
    console.error("GENERATE DIAGRAM API ERROR:", error);
    return NextResponse.json(
      { error: "Failed to generate diagram" },
      { status: 500 },
    );
  }
}
