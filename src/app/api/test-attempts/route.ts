import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  getTestAttemptsForUser,
  saveTestAttemptForUser,
  type CreateTestAttemptInput,
} from "@/lib/test-attempts";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const attempts = await getTestAttemptsForUser(userId);
    return NextResponse.json({ attempts });
  } catch (error) {
    console.error("Failed to load test attempts:", error);
    return NextResponse.json(
      { error: "Failed to load past tests" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as Partial<CreateTestAttemptInput>;
    if (!Array.isArray(body?.questions) || body.questions.length === 0) {
      return NextResponse.json(
        { error: "Test attempt must include at least one question" },
        { status: 400 }
      );
    }

    const saved = await saveTestAttemptForUser(userId, {
      stream: body.stream,
      difficulty: body.difficulty,
      topics: body.topics,
      questions: body.questions,
    });

    return NextResponse.json({ attempt: saved }, { status: 201 });
  } catch (error) {
    console.error("Failed to save test attempt:", error);
    return NextResponse.json(
      { error: "Failed to save test attempt" },
      { status: 500 }
    );
  }
}
