import { NextResponse } from "next/server";
import { generateAIQuestions } from "../../utils/AIModel"; // adjust path

export async function POST(req: Request) {
  try {
    const config = await req.json();

    const data = await generateAIQuestions(config);

    return NextResponse.json(data);
  } catch (error) {
    console.error("API ERROR:", error);

    return NextResponse.json(
      { error: "Failed to generate questions" },
      { status: 500 },
    );
  }
}
