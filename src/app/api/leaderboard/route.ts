import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getDualLeaderboards, StatsServiceError } from "@/lib/stats-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required to view leaderboards." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const includeUnqualified =
    req.nextUrl.searchParams.get("includeUnqualified") === "true";
  const forceRefresh = req.nextUrl.searchParams.get("refresh") === "true";
  const system = req.nextUrl.searchParams.get("system") ?? "both";

  try {
    const data = await getDualLeaderboards({
      viewerUserId: userId,
      includeUnqualified,
      forceRefresh,
    });

    if (system === "accuracy") {
      return NextResponse.json(
        {
          updatedAt: data.updatedAt,
          accuracyLeaderboard: data.accuracyLeaderboard,
          currentUserAccuracy: data.currentUserAccuracy,
        },
        { status: 200, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    if (system === "mindgate") {
      return NextResponse.json(
        {
          updatedAt: data.updatedAt,
          mindGateLeaderboard: data.mindGateLeaderboard,
          currentUserMindGate: data.currentUserMindGate,
        },
        { status: 200, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const serviceErr =
      error instanceof StatsServiceError
        ? error
        : new StatsServiceError("Failed to load leaderboards.", 500);
    return NextResponse.json(
      { error: serviceErr.message, code: serviceErr.code },
      { status: serviceErr.status, headers: { "Cache-Control": "no-store" } }
    );
  }
}
