import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { readSolutionKeyFromRequest } from "@/lib/secure-quiz-cookie";

export const dynamic = "force-dynamic";

/**
 * Validates a single question selection against the encrypted HttpOnly
 * solution-key cookie. Returns ONLY `{ isCorrect: boolean }` so the client
 * never receives the full answer key or explanation before submission.
 */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const body = (await req.json()) as {
      questionId?: unknown;
      selectedIndex?: unknown;
    };

    const questionId =
      typeof body?.questionId === "string" ? body.questionId.trim() : "";
    const selectedIndex = Number(body?.selectedIndex);

    if (!questionId || !Number.isInteger(selectedIndex) || selectedIndex < 0) {
      return NextResponse.json(
        { error: "Valid questionId and selectedIndex are required." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const sealed = readSolutionKeyFromRequest(req, userId);
    if (!sealed) {
      return NextResponse.json(
        { error: "Active quiz session not found or expired." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const entry = sealed.solutions.find((s) => s.questionId === questionId);
    if (!entry) {
      return NextResponse.json(
        { error: "Question not found in active quiz session." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { isCorrect: selectedIndex === entry.correct },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}
