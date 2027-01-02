import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  getProfileCompletion,
  ProfileServiceError,
} from "@/lib/profile-service";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const completion = await getProfileCompletion(userId);
    return NextResponse.json(completion, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    const err =
      error instanceof ProfileServiceError
        ? error
        : new ProfileServiceError(
            "Failed to check profile completion.",
            500
          );
    console.error("GET /api/profile/completion error:", error);
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status, headers: NO_STORE_HEADERS }
    );
  }
}
