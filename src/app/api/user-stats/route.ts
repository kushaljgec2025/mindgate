import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Client, Databases, TablesDB } from "node-appwrite";

export const dynamic = "force-dynamic";

type StoredStats = {
  userid: string;
  question_attempted: number;
  question_corrected: number;
  test_attempted: number;
  global_rank: number;
};

function getDefaultStats(userId: string): StoredStats {
  return {
    userid: userId,
    question_attempted: 0,
    question_corrected: 0,
    test_attempted: 0,
    global_rank: 0,
  };
}

function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; type?: string };
  return (
    err.code === 404 ||
    err.type === "document_not_found" ||
    err.type === "row_not_found"
  );
}

function getServerAppwriteConfig() {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_URL?.trim();
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim();
  const databaseId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim();
  const collectionId =
    process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS?.trim();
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

async function readUserStatsDoc(
  cfg: NonNullable<ReturnType<typeof getServerAppwriteConfig>>,
  userId: string
): Promise<StoredStats | null> {
  // 1) Try standard Databases API first
  try {
    const doc = await cfg.databases.getDocument({
      databaseId: cfg.databaseId,
      collectionId: cfg.collectionId,
      documentId: userId,
    });
    return {
      userid: String(doc.userid ?? userId),
      question_attempted: Number(doc.question_attempted ?? 0),
      question_corrected: Number(doc.question_corrected ?? 0),
      test_attempted: Number(doc.test_attempted ?? 0),
      global_rank: Number(doc.global_rank ?? 0),
    };
  } catch (dbErr) {
    if (isNotFoundError(dbErr)) {
      return null;
    }

    // 2) Fallback to TablesDB API (Appwrite 1.8+ scope compatibility)
    try {
      const row = await cfg.tablesDB.getRow({
        databaseId: cfg.databaseId,
        tableId: cfg.collectionId,
        rowId: userId,
      });
      return {
        userid: String(row.userid ?? userId),
        question_attempted: Number(row.question_attempted ?? 0),
        question_corrected: Number(row.question_corrected ?? 0),
        test_attempted: Number(row.test_attempted ?? 0),
        global_rank: Number(row.global_rank ?? 0),
      };
    } catch (rowErr) {
      if (isNotFoundError(rowErr)) {
        return null;
      }
      throw dbErr;
    }
  }
}

async function writeUserStatsDoc(
  cfg: NonNullable<ReturnType<typeof getServerAppwriteConfig>>,
  stats: StoredStats
): Promise<StoredStats> {
  const payload = {
    userid: stats.userid,
    question_attempted: stats.question_attempted,
    question_corrected: stats.question_corrected,
    test_attempted: stats.test_attempted,
    global_rank: stats.global_rank,
  };

  // 1) Standard Databases update -> create on 404 (no experimental upsert)
  try {
    try {
      await cfg.databases.updateDocument({
        databaseId: cfg.databaseId,
        collectionId: cfg.collectionId,
        documentId: stats.userid,
        data: payload,
      });
    } catch (err) {
      if (isNotFoundError(err)) {
        await cfg.databases.createDocument({
          databaseId: cfg.databaseId,
          collectionId: cfg.collectionId,
          documentId: stats.userid,
          data: payload,
        });
      } else {
        throw err;
      }
    }
    return payload;
  } catch (dbErr) {
    // 2) Fallback to TablesDB updateRow -> createRow on 404
    try {
      await cfg.tablesDB.updateRow({
        databaseId: cfg.databaseId,
        tableId: cfg.collectionId,
        rowId: stats.userid,
        data: payload,
      });
    } catch (err) {
      if (isNotFoundError(err)) {
        await cfg.tablesDB.createRow({
          databaseId: cfg.databaseId,
          tableId: cfg.collectionId,
          rowId: stats.userid,
          data: payload,
        });
      } else {
        throw dbErr;
      }
    }
    return payload;
  }
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cfg = getServerAppwriteConfig();
    if (!cfg) {
      return NextResponse.json(
        {
          stats: getDefaultStats(userId),
          exists: false,
          warning: "Appwrite server environment variables are incomplete.",
        },
        { status: 200 }
      );
    }

    const existing = await readUserStatsDoc(cfg, userId);
    return NextResponse.json(
      {
        stats: existing ?? getDefaultStats(userId),
        exists: Boolean(existing),
      },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load user stats";
    console.error("GET /api/user-stats error:", message);
    return NextResponse.json(
      { error: message },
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

    const cfg = getServerAppwriteConfig();
    if (!cfg) {
      return NextResponse.json(
        { error: "Appwrite server environment variables are incomplete." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const attemptedDelta = Math.max(
      0,
      Math.trunc(Number(body?.question_attempted ?? 0))
    );
    const correctedDelta = Math.max(
      0,
      Math.trunc(Number(body?.question_corrected ?? 0))
    );
    const fallbackRank = Math.max(
      0,
      Math.trunc(Number(body?.global_rank ?? 5))
    );

    const existing = await readUserStatsDoc(cfg, userId);
    const nextStats: StoredStats = existing
      ? {
          userid: userId,
          question_attempted:
            (existing.question_attempted || 0) + attemptedDelta,
          question_corrected:
            (existing.question_corrected || 0) + correctedDelta,
          test_attempted: (existing.test_attempted || 0) + 1,
          global_rank: existing.global_rank || fallbackRank,
        }
      : {
          userid: userId,
          question_attempted: attemptedDelta,
          question_corrected: correctedDelta,
          test_attempted: 1,
          global_rank: fallbackRank,
        };

    const saved = await writeUserStatsDoc(cfg, nextStats);
    return NextResponse.json({ stats: saved }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update user stats";
    console.error("POST /api/user-stats error:", message);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
