import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Client, Databases, TablesDB } from "node-appwrite";

export const dynamic = "force-dynamic";

export type PausedTestPayload = {
  questions: unknown[];
  currentQuestion: number;
  answers: Record<number, number>;
  skippedQuestions: Record<number, boolean>;
  markedForReview?: Record<number, boolean>;
  score: number;
  timeLeft: number;
  status: "paused";
  savedAt: string;
};

function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; type?: string };
  return (
    err.code === 404 ||
    err.type === "document_not_found" ||
    err.type === "row_not_found"
  );
}

function getTestDetailsConfig() {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_URL?.trim();
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim();
  const databaseId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim();
  const collectionId =
    process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS?.trim();
  const apiKey = process.env.APPWRITE_API_KEY?.trim();

  if (!endpoint || !projectId || !databaseId || !collectionId || !apiKey) {
    return null;
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  return {
    databases: new Databases(client),
    tablesDB: new TablesDB(client),
    databaseId,
    collectionId,
  };
}

function getDraftDocId(userId: string) {
  // Valid Appwrite document ID (<= 36 chars, alphanumeric/underscore/hyphen)
  const sanitized = userId.replace(/[^a-zA-Z0-9._-]/g, "");
  return `p_${sanitized}`.slice(0, 36);
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cfg = getTestDetailsConfig();
    if (!cfg) {
      return NextResponse.json(
        { configured: false, pausedTest: null },
        { status: 200 }
      );
    }

    const docId = getDraftDocId(userId);
    let doc: Record<string, unknown> | null = null;

    try {
      doc = await cfg.databases.getDocument({
        databaseId: cfg.databaseId,
        collectionId: cfg.collectionId,
        documentId: docId,
      });
    } catch (dbErr) {
      if (isNotFoundError(dbErr)) {
        return NextResponse.json(
          { configured: true, pausedTest: null },
          { status: 200 }
        );
      }
      try {
        doc = await cfg.tablesDB.getRow({
          databaseId: cfg.databaseId,
          tableId: cfg.collectionId,
          rowId: docId,
        });
      } catch (rowErr) {
        if (isNotFoundError(rowErr)) {
          return NextResponse.json(
            { configured: true, pausedTest: null },
            { status: 200 }
          );
        }
        return NextResponse.json(
          { configured: false, pausedTest: null },
          { status: 200 }
        );
      }
    }

    if (!doc || doc.status !== "paused" || typeof doc.snapshot !== "string") {
      return NextResponse.json(
        { configured: true, pausedTest: null },
        { status: 200 }
      );
    }

    const parsed = JSON.parse(doc.snapshot) as PausedTestPayload;
    return NextResponse.json(
      { configured: true, pausedTest: parsed },
      { status: 200 }
    );
  } catch (error) {
    console.warn(
      "GET /api/paused-test fallback to local:",
      error instanceof Error ? error.message : "unknown error"
    );
    return NextResponse.json(
      { configured: false, pausedTest: null },
      { status: 200 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as Partial<PausedTestPayload>;
    if (!Array.isArray(body?.questions) || body.questions.length === 0) {
      return NextResponse.json(
        { error: "Valid questions array is required." },
        { status: 400 }
      );
    }

    const cfg = getTestDetailsConfig();
    if (!cfg) {
      // Gracefully report local-only mode when Test_Details isn't configured
      return NextResponse.json(
        { configured: false, saved: false, source: "local-only" },
        { status: 200 }
      );
    }

    const docId = getDraftDocId(userId);
    const snapshot: PausedTestPayload = {
      questions: body.questions,
      currentQuestion: Math.max(0, Math.trunc(Number(body.currentQuestion ?? 0))),
      answers: body.answers && typeof body.answers === "object" ? body.answers : {},
      skippedQuestions:
        body.skippedQuestions && typeof body.skippedQuestions === "object"
          ? body.skippedQuestions
          : {},
      markedForReview:
        body.markedForReview && typeof body.markedForReview === "object"
          ? body.markedForReview
          : {},
      score: Math.max(0, Math.trunc(Number(body.score ?? 0))),
      timeLeft: Math.max(0, Math.trunc(Number(body.timeLeft ?? 0))),
      status: "paused",
      savedAt:
        typeof body.savedAt === "string"
          ? body.savedAt
          : new Date().toISOString(),
    };

    const data = {
      userid: userId,
      status: "paused",
      snapshot: JSON.stringify(snapshot),
      updated_at: snapshot.savedAt,
    };

    try {
      try {
        await cfg.databases.updateDocument({
          databaseId: cfg.databaseId,
          collectionId: cfg.collectionId,
          documentId: docId,
          data,
        });
      } catch (err) {
        if (isNotFoundError(err)) {
          await cfg.databases.createDocument({
            databaseId: cfg.databaseId,
            collectionId: cfg.collectionId,
            documentId: docId,
            data,
          });
        } else {
          throw err;
        }
      }
      return NextResponse.json(
        { configured: true, saved: true, source: "appwrite" },
        { status: 200 }
      );
    } catch {
      try {
        await cfg.tablesDB.updateRow({
          databaseId: cfg.databaseId,
          tableId: cfg.collectionId,
          rowId: docId,
          data,
        });
      } catch (err) {
        if (isNotFoundError(err)) {
          await cfg.tablesDB.createRow({
            databaseId: cfg.databaseId,
            tableId: cfg.collectionId,
            rowId: docId,
            data,
          });
        } else {
          throw err;
        }
      }
      return NextResponse.json(
        { configured: true, saved: true, source: "appwrite" },
        { status: 200 }
      );
    }
  } catch (error) {
    console.warn(
      "POST /api/paused-test fallback to local:",
      error instanceof Error ? error.message : "unknown error"
    );
    return NextResponse.json(
      { configured: false, saved: false, source: "local-only" },
      { status: 200 }
    );
  }
}

export async function DELETE() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cfg = getTestDetailsConfig();
    if (!cfg) {
      return NextResponse.json(
        { configured: false, deleted: false },
        { status: 200 }
      );
    }

    const docId = getDraftDocId(userId);
    try {
      await cfg.databases.deleteDocument({
        databaseId: cfg.databaseId,
        collectionId: cfg.collectionId,
        documentId: docId,
      });
    } catch (err) {
      if (!isNotFoundError(err)) {
        try {
          await cfg.tablesDB.deleteRow({
            databaseId: cfg.databaseId,
            tableId: cfg.collectionId,
            rowId: docId,
          });
        } catch {
          // Ignore if already absent or schema differs
        }
      }
    }

    return NextResponse.json(
      { configured: true, deleted: true },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { configured: false, deleted: false },
      { status: 200 }
    );
  }
}
