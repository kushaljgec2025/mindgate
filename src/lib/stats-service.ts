import { Client, Databases, Query, TablesDB } from "node-appwrite";
import { createClerkClient } from "@clerk/backend";
import {
  buildAccuracyStanding,
  buildMindGateStanding,
  computeAccuracyLeaderboard,
  computeMindGateLeaderboard,
  DEFAULT_MINDGATE_CONFIG,
  normalizeAttemptCounts,
  type AccuracyRankedStudent,
  type DifficultyDelta,
  type MindGateConfig,
  type MindGateRankedStudent,
  type StudentPerformanceInput,
} from "./ranking";

const LEADERBOARD_CACHE_TTL_MS = 30_000;
const PAGE_SIZE = 100;

interface CachedDualLeaderboard {
  fetchedAtMs: number;
  updatedAt: string;
  accuracyEntries: AccuracyRankedStudent[];
  accuracyByUserId: Record<string, AccuracyRankedStudent>;
  mindGateConfig: MindGateConfig;
  mindGateQualified: MindGateRankedStudent[];
  mindGateUnqualified: MindGateRankedStudent[];
  mindGateByUserId: Record<string, MindGateRankedStudent>;
}

let leaderboardCache: CachedDualLeaderboard | null = null;

// Per-user async mutex chain to serialize concurrent read-modify-write updates.
const userLocks = new Map<string, Promise<unknown>>();

async function withUserLock<T>(
  userId: string,
  operation: () => Promise<T>
): Promise<T> {
  const prev = userLocks.get(userId) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = prev.then(() => gate);
  userLocks.set(userId, tail);

  await prev;
  try {
    return await operation();
  } finally {
    release();
    if (userLocks.get(userId) === tail) {
      userLocks.delete(userId);
    }
  }
}

export function invalidateLeaderboardCache(): void {
  leaderboardCache = null;
}

export class StatsServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "STATS_ERROR") {
    super(message);
    this.name = "StatsServiceError";
    this.status = status;
    this.code = code;
  }
}

interface AppwriteContext {
  client: Client;
  databases: Databases;
  tablesDB: TablesDB;
  databaseId: string;
  collectionId: string;
}

function getAppwriteContext(): AppwriteContext {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_URL?.trim();
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim();
  const databaseId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim();
  const collectionId =
    process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS?.trim();
  const apiKey = process.env.APPWRITE_API_KEY?.trim();

  if (!endpoint || !projectId || !databaseId || !collectionId) {
    throw new StatsServiceError(
      "Appwrite database configuration is incomplete in environment variables.",
      500,
      "APPWRITE_CONFIG_MISSING"
    );
  }

  if (!apiKey) {
    throw new StatsServiceError(
      "APPWRITE_API_KEY is not configured on the server.",
      503,
      "APPWRITE_API_KEY_MISSING"
    );
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  return {
    client,
    databases: new Databases(client),
    tablesDB: new TablesDB(client),
    databaseId,
    collectionId,
  };
}

interface RawUserStatsDoc {
  $id: string;
  userid?: string;
  question_attempted?: number;
  question_corrected?: number;
  test_attempted?: number;
  global_rank?: number;
  easy_attempted?: number;
  easy_corrected?: number;
  medium_attempted?: number;
  medium_corrected?: number;
  hard_attempted?: number;
  hard_corrected?: number;
}

interface UserStatsWritePayload {
  userid: string;
  question_attempted: number;
  question_corrected: number;
  test_attempted: number;
  global_rank: number;
  easy_attempted: number;
  easy_corrected: number;
  medium_attempted: number;
  medium_corrected: number;
  hard_attempted: number;
  hard_corrected: number;
}

function mapAppwriteError(error: unknown): StatsServiceError {
  if (error instanceof StatsServiceError) return error;
  const errObj = error as { code?: number; message?: string };
<<<<<<< HEAD
  const rawMessage =
=======
  const message =
>>>>>>> main
    error instanceof Error
      ? error.message
      : typeof errObj?.message === "string"
        ? errObj.message
        : "Unexpected Appwrite error.";
<<<<<<< HEAD

  if (errObj?.code === 401) {
    console.error("Appwrite authentication error (401):", rawMessage);
    return new StatsServiceError(
      "Unable to authenticate with Appwrite. Verify APPWRITE_API_KEY, project ID, and endpoint in server environment variables, then restart the server.",
      503,
      "APPWRITE_API_KEY_INVALID"
    );
  }

  const status = errObj?.code === 404 ? 404 : 502;
  return new StatsServiceError(rawMessage, status, "APPWRITE_REQUEST_FAILED");
=======
  const status = errObj?.code === 401 ? 503 : errObj?.code === 404 ? 404 : 502;
  return new StatsServiceError(
    message,
    status,
    errObj?.code === 401 ? "APPWRITE_API_KEY_INVALID" : "APPWRITE_REQUEST_FAILED"
  );
>>>>>>> main
}

function isUnknownAttributeError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /unknown attribute|unknown column|invalid document structure/i.test(msg);
}

async function listAllUserStatsDocs(
  ctx: AppwriteContext
): Promise<{ docs: RawUserStatsDoc[]; mode: "tables" | "databases" }> {
  const tryTables = async (): Promise<RawUserStatsDoc[]> => {
    const all: RawUserStatsDoc[] = [];
    let offset = 0;
    while (true) {
      const res = await ctx.tablesDB.listRows({
        databaseId: ctx.databaseId,
        tableId: ctx.collectionId,
        queries: [Query.limit(PAGE_SIZE), Query.offset(offset)],
      });
      all.push(...(res.rows as unknown as RawUserStatsDoc[]));
      offset += res.rows.length;
      if (res.rows.length === 0 || offset >= res.total) break;
    }
    return all;
  };

  const tryDatabases = async (): Promise<RawUserStatsDoc[]> => {
    const all: RawUserStatsDoc[] = [];
    let offset = 0;
    while (true) {
      const res = await ctx.databases.listDocuments({
        databaseId: ctx.databaseId,
        collectionId: ctx.collectionId,
        queries: [Query.limit(PAGE_SIZE), Query.offset(offset)],
      });
      all.push(...(res.documents as unknown as RawUserStatsDoc[]));
      offset += res.documents.length;
      if (res.documents.length === 0 || offset >= res.total) break;
    }
    return all;
  };

  try {
    const docs = await tryTables();
    return { docs, mode: "tables" };
  } catch (tablesErr) {
    try {
      const docs = await tryDatabases();
      return { docs, mode: "databases" };
    } catch {
      throw mapAppwriteError(tablesErr);
    }
  }
}

async function getUserStatsDoc(
  ctx: AppwriteContext,
  userId: string
): Promise<RawUserStatsDoc | null> {
  try {
    const row = await ctx.tablesDB.getRow({
      databaseId: ctx.databaseId,
      tableId: ctx.collectionId,
      rowId: userId,
    });
    return row as unknown as RawUserStatsDoc;
  } catch (tablesErr) {
    const tErr = tablesErr as { code?: number };
    if (tErr?.code === 404) return null;

    try {
      const doc = await ctx.databases.getDocument({
        databaseId: ctx.databaseId,
        collectionId: ctx.collectionId,
        documentId: userId,
      });
      return doc as unknown as RawUserStatsDoc;
    } catch (dbErr) {
      const dErr = dbErr as { code?: number };
      if (dErr?.code === 404) return null;
      throw mapAppwriteError(dbErr);
    }
  }
}

async function upsertUserStatsDoc(
  ctx: AppwriteContext,
  payload: UserStatsWritePayload,
  preferredMode?: "tables" | "databases"
): Promise<{ difficultyPersisted: boolean }> {
  const legacyPayload = {
    userid: payload.userid,
    question_attempted: payload.question_attempted,
    question_corrected: payload.question_corrected,
    test_attempted: payload.test_attempted,
    global_rank: payload.global_rank,
  };

  const writeRaw = async (
    data: Record<string, number | string>,
    mode?: "tables" | "databases"
  ): Promise<void> => {
    const writeTables = async () => {
      await ctx.tablesDB.upsertRow({
        databaseId: ctx.databaseId,
        tableId: ctx.collectionId,
        rowId: payload.userid,
        data,
      });
    };
    const writeDatabases = async () => {
      await ctx.databases.upsertDocument({
        databaseId: ctx.databaseId,
        collectionId: ctx.collectionId,
        documentId: payload.userid,
        data,
      });
    };

    if (mode === "databases") {
      await writeDatabases();
      return;
    }

    try {
      await writeTables();
    } catch (tablesErr) {
      if (isUnknownAttributeError(tablesErr)) throw tablesErr;
      await writeDatabases();
    }
  };

  try {
    await writeRaw(payload as unknown as Record<string, number | string>, preferredMode);
    return { difficultyPersisted: true };
  } catch (fullErr) {
    if (isUnknownAttributeError(fullErr)) {
      console.warn(
        "USER_STATS schema does not yet include per-difficulty columns; persisting overall stats only."
      );
      try {
        await writeRaw(legacyPayload, preferredMode);
        return { difficultyPersisted: false };
      } catch (legacyErr) {
        throw mapAppwriteError(legacyErr);
      }
    }
    throw mapAppwriteError(fullErr);
  }
}

async function fetchClerkDisplayNames(): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  const secretKey = process.env.CLERK_SECRET_KEY?.trim();
  if (!secretKey) return names;

  try {
    const clerk = createClerkClient({ secretKey });
    let offset = 0;
    const maxUsers = 1000;

    while (offset < maxUsers) {
      const res = await clerk.users.getUserList({
        limit: PAGE_SIZE,
        offset,
      });

      for (const user of res.data) {
        const fullName = [user.firstName, user.lastName]
          .filter(Boolean)
          .join(" ")
          .trim();
        const displayName = fullName || user.username?.trim() || "";
        if (displayName) {
          names.set(user.id, displayName);
        }
      }

      offset += res.data.length;
      if (res.data.length < PAGE_SIZE || offset >= (res.totalCount ?? 0)) break;
    }
  } catch (err) {
    console.warn("Unable to enrich leaderboard display names from Clerk:", err);
  }

  return names;
}

function fallbackDisplayName(userId: string): string {
  const suffix = userId.slice(-6);
  return suffix ? `Student-${suffix}` : "Student";
}

function docsToPerformanceInputs(
  docs: RawUserStatsDoc[],
  displayNames: Map<string, string>
): StudentPerformanceInput[] {
  return docs
    .map((doc): StudentPerformanceInput | null => {
      const userId = String(doc.userid || doc.$id || "").trim();
      if (!userId) return null;

      const overall = normalizeAttemptCounts(
        doc.question_corrected ?? 0,
        doc.question_attempted ?? 0
      );
      const easy = normalizeAttemptCounts(
        doc.easy_corrected ?? 0,
        doc.easy_attempted ?? 0
      );
      const medium = normalizeAttemptCounts(
        doc.medium_corrected ?? 0,
        doc.medium_attempted ?? 0
      );
      const hard = normalizeAttemptCounts(
        doc.hard_corrected ?? 0,
        doc.hard_attempted ?? 0
      );

      return {
        userId,
        displayName: displayNames.get(userId) || fallbackDisplayName(userId),
        totalCorrect: overall.totalCorrect,
        totalValidAttempts: overall.totalValidAttempts,
        easyCorrect: easy.totalCorrect,
        easyAttempts: easy.totalValidAttempts,
        mediumCorrect: medium.totalCorrect,
        mediumAttempts: medium.totalValidAttempts,
        hardCorrect: hard.totalCorrect,
        hardAttempts: hard.totalValidAttempts,
        testsAttempted: Math.max(
          0,
          Math.trunc(Number(doc.test_attempted ?? 0)) || 0
        ),
      };
    })
    .filter((item): item is StudentPerformanceInput => item !== null);
}

async function computeAndCacheDualLeaderboards(
  ctx: AppwriteContext,
  syncAccuracyRanksToDb: boolean
): Promise<CachedDualLeaderboard> {
  const [{ docs, mode }, displayNames] = await Promise.all([
    listAllUserStatsDocs(ctx),
    fetchClerkDisplayNames(),
  ]);

  const inputs = docsToPerformanceInputs(docs, displayNames);

  // Two completely independent calculations:
  const accuracyBoard = computeAccuracyLeaderboard(inputs);
  const mindGateBoard = computeMindGateLeaderboard(inputs, DEFAULT_MINDGATE_CONFIG);

  // Keep existing global_rank attribute synced with the Accuracy-Based rank (0 if 0 attempts).
  if (syncAccuracyRanksToDb) {
    const docById = new Map<string, RawUserStatsDoc>();
    for (const doc of docs) {
      const id = String(doc.userid || doc.$id || "").trim();
      if (id) docById.set(id, doc);
    }

    const updates: Array<Promise<void>> = [];
    for (const input of inputs) {
      const existing = docById.get(input.userId);
      if (!existing) continue;

      const desiredRank = accuracyBoard.allByUserId[input.userId]?.rank ?? 0;
      const currentRank = Number(existing.global_rank ?? 0);
      if (currentRank !== desiredRank) {
        updates.push(
          upsertUserStatsDoc(
            ctx,
            {
              userid: input.userId,
              question_attempted: input.totalValidAttempts,
              question_corrected: input.totalCorrect,
              test_attempted: input.testsAttempted ?? 0,
              global_rank: desiredRank,
              easy_attempted: input.easyAttempts ?? 0,
              easy_corrected: input.easyCorrect ?? 0,
              medium_attempted: input.mediumAttempts ?? 0,
              medium_corrected: input.mediumCorrect ?? 0,
              hard_attempted: input.hardAttempts ?? 0,
              hard_corrected: input.hardCorrect ?? 0,
            },
            mode
          )
            .then(() => undefined)
            .catch((err) => {
              console.warn(
                `Failed to sync global_rank for user ${input.userId}:`,
                err
              );
            })
        );
      }
    }

    if (updates.length > 0) {
      await Promise.all(updates);
    }
  }

  const cached: CachedDualLeaderboard = {
    fetchedAtMs: Date.now(),
    updatedAt: new Date().toISOString(),
    accuracyEntries: accuracyBoard.entries,
    accuracyByUserId: accuracyBoard.allByUserId,
    mindGateConfig: mindGateBoard.config,
    mindGateQualified: mindGateBoard.qualified,
    mindGateUnqualified: mindGateBoard.unqualified,
    mindGateByUserId: mindGateBoard.allByUserId,
  };

  leaderboardCache = cached;
  return cached;
}

export interface DualLeaderboardApiResponse {
  updatedAt: string;
  accuracyLeaderboard: {
    totalParticipants: number;
    entries: AccuracyRankedStudent[];
  };
  mindGateLeaderboard: {
    minValidAttempts: number;
    volumeCap: number;
    weights: MindGateConfig["weights"];
    missingDifficultyStrategy: MindGateConfig["missingDifficultyStrategy"];
    qualifiedCount: number;
    unqualifiedCount: number;
    qualified: MindGateRankedStudent[];
    unqualified: MindGateRankedStudent[];
  };
  currentUserAccuracy: AccuracyRankedStudent | null;
  currentUserMindGate: MindGateRankedStudent | null;
}

export async function getDualLeaderboards(options?: {
  viewerUserId?: string;
  includeUnqualified?: boolean;
  forceRefresh?: boolean;
}): Promise<DualLeaderboardApiResponse> {
  const canUseCache =
    !options?.forceRefresh &&
    leaderboardCache !== null &&
    Date.now() - leaderboardCache.fetchedAtMs < LEADERBOARD_CACHE_TTL_MS;

  const snapshot = canUseCache
    ? leaderboardCache!
    : await computeAndCacheDualLeaderboards(getAppwriteContext(), false);

  let currentUserAccuracy: AccuracyRankedStudent | null = null;
  let currentUserMindGate: MindGateRankedStudent | null = null;

  if (options?.viewerUserId) {
    const emptyInput: StudentPerformanceInput = {
      userId: options.viewerUserId,
      displayName: "You",
      totalCorrect: 0,
      totalValidAttempts: 0,
      easyCorrect: 0,
      easyAttempts: 0,
      mediumCorrect: 0,
      mediumAttempts: 0,
      hardCorrect: 0,
      hardAttempts: 0,
      testsAttempted: 0,
    };

    currentUserAccuracy =
      snapshot.accuracyByUserId[options.viewerUserId] ??
      buildAccuracyStanding(emptyInput);

    currentUserMindGate =
      snapshot.mindGateByUserId[options.viewerUserId] ??
      buildMindGateStanding(emptyInput, snapshot.mindGateConfig);
  }

  return {
    updatedAt: snapshot.updatedAt,
    accuracyLeaderboard: {
      totalParticipants: snapshot.accuracyEntries.length,
      entries: snapshot.accuracyEntries,
    },
    mindGateLeaderboard: {
      minValidAttempts: snapshot.mindGateConfig.minValidAttempts,
      volumeCap: snapshot.mindGateConfig.volumeCap,
      weights: snapshot.mindGateConfig.weights,
      missingDifficultyStrategy:
        snapshot.mindGateConfig.missingDifficultyStrategy,
      qualifiedCount: snapshot.mindGateQualified.length,
      unqualifiedCount: snapshot.mindGateUnqualified.length,
      qualified: snapshot.mindGateQualified,
      unqualified: options?.includeUnqualified
        ? snapshot.mindGateUnqualified
        : [],
    },
    currentUserAccuracy,
    currentUserMindGate,
  };
}

export async function getUserDualStats(userId: string): Promise<{
  accuracyStats: AccuracyRankedStudent;
  mindGateStats: MindGateRankedStudent;
  updatedAt: string;
}> {
  const data = await getDualLeaderboards({
    viewerUserId: userId,
    includeUnqualified: false,
  });

  const emptyInput: StudentPerformanceInput = {
    userId,
    displayName: "You",
    totalCorrect: 0,
    totalValidAttempts: 0,
  };

  return {
    accuracyStats: data.currentUserAccuracy ?? buildAccuracyStanding(emptyInput),
    mindGateStats:
      data.currentUserMindGate ??
      buildMindGateStanding(emptyInput, DEFAULT_MINDGATE_CONFIG),
    updatedAt: data.updatedAt,
  };
}

/**
 * Serialized per-user update that atomically increments overall and
 * per-difficulty (Easy / Medium / Hard) counts, invalidates both leaderboard
 * caches, and recomputes both independent global leaderboards.
 */
export async function recordVerifiedQuizSubmission(params: {
  userId: string;
  validAttempts: number;
  validCorrect: number;
  byDifficulty: {
    Easy: DifficultyDelta;
    Medium: DifficultyDelta;
    Hard: DifficultyDelta;
  };
}): Promise<{
  accuracyStats: AccuracyRankedStudent;
  mindGateStats: MindGateRankedStudent;
  difficultyPersisted: boolean;
  updatedAt: string;
}> {
  return withUserLock(params.userId, async () => {
    const ctx = getAppwriteContext();
    const overallDelta = normalizeAttemptCounts(
      params.validCorrect,
      params.validAttempts
    );
    if (!overallDelta.isValid || overallDelta.totalValidAttempts <= 0) {
      throw new StatsServiceError(
        "Submission contains no valid answered questions to record.",
        400,
        "NO_VALID_ATTEMPTS"
      );
    }

    const easyDelta = normalizeAttemptCounts(
      params.byDifficulty.Easy.correct,
      params.byDifficulty.Easy.attempted
    );
    const mediumDelta = normalizeAttemptCounts(
      params.byDifficulty.Medium.correct,
      params.byDifficulty.Medium.attempted
    );
    const hardDelta = normalizeAttemptCounts(
      params.byDifficulty.Hard.correct,
      params.byDifficulty.Hard.attempted
    );

    const existing = await getUserStatsDoc(ctx, params.userId);
    const prevOverall = normalizeAttemptCounts(
      existing?.question_corrected ?? 0,
      existing?.question_attempted ?? 0
    );
    const prevEasy = normalizeAttemptCounts(
      existing?.easy_corrected ?? 0,
      existing?.easy_attempted ?? 0
    );
    const prevMedium = normalizeAttemptCounts(
      existing?.medium_corrected ?? 0,
      existing?.medium_attempted ?? 0
    );
    const prevHard = normalizeAttemptCounts(
      existing?.hard_corrected ?? 0,
      existing?.hard_attempted ?? 0
    );

    const nextPayload: UserStatsWritePayload = {
      userid: params.userId,
      question_attempted:
        prevOverall.totalValidAttempts + overallDelta.totalValidAttempts,
      question_corrected: prevOverall.totalCorrect + overallDelta.totalCorrect,
      test_attempted:
        Math.max(0, Math.trunc(Number(existing?.test_attempted ?? 0)) || 0) + 1,
      global_rank: Number(existing?.global_rank ?? 0),
      easy_attempted: prevEasy.totalValidAttempts + easyDelta.totalValidAttempts,
      easy_corrected: prevEasy.totalCorrect + easyDelta.totalCorrect,
      medium_attempted:
        prevMedium.totalValidAttempts + mediumDelta.totalValidAttempts,
      medium_corrected: prevMedium.totalCorrect + mediumDelta.totalCorrect,
      hard_attempted: prevHard.totalValidAttempts + hardDelta.totalValidAttempts,
      hard_corrected: prevHard.totalCorrect + hardDelta.totalCorrect,
    };

    const { difficultyPersisted } = await upsertUserStatsDoc(ctx, nextPayload);

    invalidateLeaderboardCache();
    const refreshed = await computeAndCacheDualLeaderboards(ctx, true);

    const fallbackInput: StudentPerformanceInput = {
      userId: params.userId,
      totalCorrect: nextPayload.question_corrected,
      totalValidAttempts: nextPayload.question_attempted,
      easyCorrect: nextPayload.easy_corrected,
      easyAttempts: nextPayload.easy_attempted,
      mediumCorrect: nextPayload.medium_corrected,
      mediumAttempts: nextPayload.medium_attempted,
      hardCorrect: nextPayload.hard_corrected,
      hardAttempts: nextPayload.hard_attempted,
      testsAttempted: nextPayload.test_attempted,
    };

    return {
      accuracyStats:
        refreshed.accuracyByUserId[params.userId] ??
        buildAccuracyStanding(fallbackInput),
      mindGateStats:
        refreshed.mindGateByUserId[params.userId] ??
        buildMindGateStanding(fallbackInput, refreshed.mindGateConfig),
      difficultyPersisted,
      updatedAt: refreshed.updatedAt,
    };
  });
}
