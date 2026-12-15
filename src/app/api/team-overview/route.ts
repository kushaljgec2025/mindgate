import { NextRequest, NextResponse } from "next/server";
import { verifyTeamAccess } from "@/lib/team-auth";
import { buildTeamOverview } from "@/lib/appwrite-admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const access = await verifyTeamAccess();
  if (!access.authorized) {
    return NextResponse.json(
      {
        error: access.reason,
        email: access.email ?? null,
      },
      {
        status: access.status,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  const limitParam = Number(req.nextUrl.searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(limitParam) ? limitParam : 50;

  try {
    const overview = await buildTeamOverview(access.email, limit);
    return NextResponse.json(overview, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Failed to build team overview:", error);
    return NextResponse.json(
      { error: "Failed to aggregate Appwrite and Clerk data." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
