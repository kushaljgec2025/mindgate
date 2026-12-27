import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  getUserStatsFast,
  hasAppwriteServerConfig,
  type TestDetailsUserStats,
} from "@/lib/test-attempts";

export const dynamic = "force-dynamic";

function getDefaultStats(userId: string): TestDetailsUserStats {
  return {
    userid: userId,
    question_attempted: 0,
    question_corrected: 0,
    test_attempted: 0,
    global_rank: 0,
    easy_attempted: 0,
    easy_corrected: 0,
    medium_attempted: 0,
    medium_corrected: 0,
    hard_attempted: 0,
    hard_corrected: 0,
  };
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasAppwriteServerConfig()) {
      return NextResponse.json(
        {
          stats: getDefaultStats(userId),
          exists: false,
          warning: "Appwrite server environment variables are incomplete.",
        },
        { status: 200 }
      );
    }

    const { stats, exists } = await getUserStatsFast(userId);
    return NextResponse.json({ stats, exists }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load user stats";
    console.error("GET /api/user-stats error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasAppwriteServerConfig()) {
      return NextResponse.json(
        { error: "Appwrite server environment variables are incomplete." },
        { status: 500 }
      );
    }

    // User_stats is updated on the server inside saveTestAttemptForUser
    const { stats } = await getUserStatsFast(userId);
    return NextResponse.json({ stats }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load user stats";
    console.error("POST /api/user-stats error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
