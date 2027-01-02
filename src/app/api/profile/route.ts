import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  extractZodFieldErrors,
  studentProfileInputSchema,
} from "@/lib/profile-schema";
import {
  createStudentProfile,
  getStudentProfile,
  ProfileServiceError,
  updateStudentProfile,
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
    const profile = await getStudentProfile(userId);
    if (!profile) {
      return NextResponse.json(
        { error: "Student profile not found.", code: "PROFILE_NOT_FOUND" },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(profile, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    const err =
      error instanceof ProfileServiceError
        ? error
        : new ProfileServiceError("Failed to fetch student profile.", 500);
    console.error("GET /api/profile error:", error);
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = studentProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid profile details.",
        fieldErrors: extractZodFieldErrors(parsed.error.issues),
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const created = await createStudentProfile(userId, parsed.data);
    return NextResponse.json(created, {
      status: 201,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    const err =
      error instanceof ProfileServiceError
        ? error
        : new ProfileServiceError("Failed to create student profile.", 500);
    console.error("POST /api/profile error:", error);
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = studentProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid profile details.",
        fieldErrors: extractZodFieldErrors(parsed.error.issues),
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const updated = await updateStudentProfile(userId, parsed.data);
    return NextResponse.json(updated, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    const err =
      error instanceof ProfileServiceError
        ? error
        : new ProfileServiceError("Failed to update student profile.", 500);
    console.error("PUT /api/profile error:", error);
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status, headers: NO_STORE_HEADERS }
    );
  }
}
