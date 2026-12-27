import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getUserDualStats, StatsServiceError } from "@/lib/stats-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const stats = await getUserDualStats(userId);
    return NextResponse.json(stats, {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const serviceErr =
      error instanceof StatsServiceError
        ? error
        : new StatsServiceError("Failed to load personal stats.", 500);
    return NextResponse.json(
      { error: serviceErr.message, code: serviceErr.code },
      { status: serviceErr.status, headers: { "Cache-Control": "no-store" } }
    );
  }
}
