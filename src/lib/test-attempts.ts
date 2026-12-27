import { Client, ID, Query, TablesDB } from "node-appwrite";

export type TestAttemptQuestion = {
  question: string;
  options: string[];
  correct: number;
  selectedAnswer: number | null;
  isCorrect: boolean;
  explanation: string;
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
};

export type TestAttemptRecord = {
  id: string;
  userId: string;
  createdAt: string;
  stream: string;
  difficulty: string;
  topics: string[];
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  accuracy: number;
  questions: TestAttemptQuestion[];
};

export type CreateTestAttemptInput = {
  stream?: string;
  difficulty?: string;
  topics?: string[];
  questions: TestAttemptQuestion[];
};

type AppwriteColumnInfo = {
  key: string;
  type: string;
  status: string;
  required?: boolean;
  array?: boolean;
  size?: number;
  error?: string;
};

type AppwriteContext = {
  tablesDB: TablesDB;
  databaseId: string;
  testDetailsTableId: string;
  questionAttemptsTableId: string;
  userStatsTableId: string | null;
  testColumns: AppwriteColumnInfo[];
  questionColumns: AppwriteColumnInfo[];
  userStatsColumns: AppwriteColumnInfo[];
  testUserIdKey: string;
  questionTestIdKey: string;
};

type ColumnSpec =
  | { kind: "string"; key: string; size: number; required: boolean }
  | { kind: "integer"; key: string; required: boolean }
  | { kind: "boolean"; key: string; required: boolean };

const TEST_DETAILS_TABLE_NAME = "Test_Details";
const QUESTION_ATTEMPTS_TABLE_NAME = "Question_attempts";

const TEST_DETAILS_COLUMNS: ColumnSpec[] = [
  { kind: "string", key: "userId", size: 128, required: true },
  { kind: "string", key: "createdAt", size: 64, required: true },
  { kind: "string", key: "stream", size: 128, required: true },
  { kind: "string", key: "difficulty", size: 32, required: true },
  { kind: "string", key: "topicsJson", size: 2000, required: true },
  { kind: "integer", key: "totalQuestions", required: true },
  { kind: "integer", key: "attemptedCount", required: true },
  { kind: "integer", key: "correctCount", required: true },
  { kind: "integer", key: "accuracy", required: true },
];

const QUESTION_ATTEMPTS_COLUMNS: ColumnSpec[] = [
  { kind: "string", key: "testId", size: 64, required: true },
  { kind: "integer", key: "questionIndex", required: true },
  { kind: "string", key: "question", size: 4000, required: true },
  { kind: "string", key: "optionsJson", size: 4000, required: true },
  { kind: "integer", key: "correct", required: true },
  { kind: "integer", key: "selectedAnswer", required: false },
  { kind: "boolean", key: "isCorrect", required: true },
  { kind: "string", key: "explanation", size: 4000, required: true },
  { kind: "string", key: "topic", size: 255, required: true },
  { kind: "string", key: "difficulty", size: 32, required: true },
];

let cachedContextPromise: Promise<AppwriteContext> | null = null;

function isConflictError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; type?: string };
  return (
    err.code === 409 ||
    err.type === "table_already_exists" ||
    err.type === "attribute_already_exists" ||
    err.type === "column_already_exists"
  );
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

function getAppwriteClientAndDb(): { tablesDB: TablesDB; databaseId: string } {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_URL?.trim();
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim();
  const databaseId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim();
  const apiKey = process.env.APPWRITE_API_KEY?.trim();

  if (!endpoint || !projectId || !databaseId || !apiKey) {
    throw new Error(
      "Missing Appwrite configuration (NEXT_PUBLIC_APPWRITE_URL, NEXT_PUBLIC_APPWRITE_PROJECT_ID, NEXT_PUBLIC_APPWRITE_DATABASE_ID, or APPWRITE_API_KEY)."
    );
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  return {
    tablesDB: new TablesDB(client),
    databaseId,
  };
}

async function resolveOrCreateTable(
  tablesDB: TablesDB,
  databaseId: string,
  preferredId: string | undefined,
  defaultName: string,
  existingTables: Array<{ $id: string; name: string }>
): Promise<string> {
  const normalizedTarget = (preferredId || defaultName).trim();
  const match = existingTables.find(
    (t) =>
      t.$id === normalizedTarget ||
      t.name === normalizedTarget ||
      t.name.toLowerCase() === defaultName.toLowerCase() ||
      t.$id.toLowerCase() === defaultName.toLowerCase()
  );

  if (match) {
    return match.$id;
  }

  try {
    const created = await tablesDB.createTable({
      databaseId,
      tableId: normalizedTarget,
      name: defaultName,
    });
    return created.$id;
  } catch (err) {
    if (isConflictError(err)) {
      return normalizedTarget;
    }
    throw err;
  }
}

function normalizeColKey(key: string): string {
  return key.toLowerCase().replace(/_/g, "");
}

function buildRowPayload(
  columns: AppwriteColumnInfo[],
  values: Record<string, unknown>
): Record<string, unknown> {
  const normalizedValues = new Map<string, unknown>();
  for (const [k, v] of Object.entries(values)) {
    normalizedValues.set(normalizeColKey(k), v);
  }

  const payload: Record<string, unknown> = {};
  for (const col of columns) {
    if (col.status !== "available") continue;
    const norm = normalizeColKey(col.key);

    if (normalizedValues.has(norm)) {
      const val = normalizedValues.get(norm);
      if (val === undefined || val === null) {
        if (col.required) {
          payload[col.key] =
            col.type === "integer" || col.type === "double"
              ? 0
              : col.type === "boolean"
              ? false
              : "";
        } else {
          payload[col.key] = null;
        }
        continue;
      }

      if (col.array) {
        let arr: unknown[] = [];
        if (Array.isArray(val)) {
          arr = val;
        } else if (typeof val === "string") {
          try {
            const parsed = JSON.parse(val);
            arr = Array.isArray(parsed) ? parsed : [val];
          } catch {
            arr = [val];
          }
        } else {
          arr = [val];
        }
        payload[col.key] =
          col.type === "string" && typeof col.size === "number" && col.size > 0
            ? arr.map((item) => String(item).slice(0, col.size))
            : arr;
      } else if (col.type === "string") {
        const str = typeof val === "string" ? val : JSON.stringify(val);
        payload[col.key] =
          typeof col.size === "number" && col.size > 0
            ? str.slice(0, col.size)
            : str;
      } else {
        payload[col.key] = val;
      }
    } else if (col.required) {
      // Provide safe fallback for any unexpected required column in an existing table
      if (col.array) {
        payload[col.key] = [];
      } else if (col.type === "integer" || col.type === "double") {
        payload[col.key] = 0;
      } else if (col.type === "boolean") {
        payload[col.key] = false;
      } else {
        payload[col.key] = "";
      }
    }
  }

  return payload;
}

async function ensureColumns(
  tablesDB: TablesDB,
  databaseId: string,
  tableId: string,
  specs: ColumnSpec[]
): Promise<AppwriteColumnInfo[]> {
  const existing = await tablesDB.listColumns({
    databaseId,
    tableId,
    queries: [Query.limit(100)],
  });

  const existingByNorm = new Map(
    existing.columns.map((col) => [normalizeColKey(col.key), col.key])
  );
  const missing = specs.filter(
    (spec) => !existingByNorm.has(normalizeColKey(spec.key))
  );

  if (missing.length > 0) {
    await Promise.all(
      missing.map(async (spec) => {
        try {
          if (spec.kind === "string") {
            await tablesDB.createStringColumn({
              databaseId,
              tableId,
              key: spec.key,
              size: spec.size,
              required: spec.required,
            });
          } else if (spec.kind === "integer") {
            await tablesDB.createIntegerColumn({
              databaseId,
              tableId,
              key: spec.key,
              required: spec.required,
            });
          } else {
            await tablesDB.createBooleanColumn({
              databaseId,
              tableId,
              key: spec.key,
              required: spec.required,
            });
          }
        } catch (err) {
          if (!isConflictError(err)) {
            throw err;
          }
        }
      })
    );
  }

  // Wait for all required columns to become available in Appwrite (normalized key match)
  let lastStatuses: string[] = [];
  for (let attempt = 0; attempt < 90; attempt++) {
    const check = await tablesDB.listColumns({
      databaseId,
      tableId,
      queries: [Query.limit(100)],
    });

    const colByNorm = new Map(
      check.columns.map((c) => [normalizeColKey(c.key), c])
    );

    const failedCol = specs
      .map((s) => colByNorm.get(normalizeColKey(s.key)))
      .find((c) => c && (c.status === "failed" || c.status === "stuck"));
    if (failedCol) {
      throw new Error(
        `Appwrite column "${failedCol.key}" on table "${tableId}" failed with status "${failedCol.status}": ${failedCol.error || "unknown error"}`
      );
    }

    lastStatuses = specs.map((s) => {
      const col = colByNorm.get(normalizeColKey(s.key));
      return `${s.key}:${col ? `${col.key}(${col.status})` : "missing"}`;
    });

    const allReady = specs.every((s) => {
      const col = colByNorm.get(normalizeColKey(s.key));
      return col && col.status === "available";
    });
    if (allReady) {
      return check.columns as unknown as AppwriteColumnInfo[];
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(
    `Timed out waiting for Appwrite columns on table "${tableId}" (${lastStatuses.join(", ")}).`
  );
}

async function getAppwriteTestContext(): Promise<AppwriteContext> {
  if (!cachedContextPromise) {
    cachedContextPromise = (async () => {
      const { tablesDB, databaseId } = getAppwriteClientAndDb();
      const tablesRes = await tablesDB.listTables({
        databaseId,
        queries: [Query.limit(100)],
      });

      const testDetailsEnv =
        process.env.APPWRITE_TABLE_TEST_DETAILS?.trim() ||
        process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS?.trim();
      const questionAttemptsEnv =
        process.env.APPWRITE_TABLE_QUESTION_ATTEMPTS?.trim() ||
        process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_QUESTION_ATTEMPTS?.trim();

      const testDetailsTableId = await resolveOrCreateTable(
        tablesDB,
        databaseId,
        testDetailsEnv,
        TEST_DETAILS_TABLE_NAME,
        tablesRes.tables
      );
      const questionAttemptsTableId = await resolveOrCreateTable(
        tablesDB,
        databaseId,
        questionAttemptsEnv,
        QUESTION_ATTEMPTS_TABLE_NAME,
        tablesRes.tables
      );

      const userStatsEnv =
        process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS?.trim();
      const matchedUserStats = tablesRes.tables.find(
        (t) =>
          (userStatsEnv && t.$id === userStatsEnv) ||
          t.name.toLowerCase() === "user_stats"
      );
      const userStatsTableId = matchedUserStats?.$id ?? null;

      const [testColumns, questionColumns, userStatsColumnsRes] =
        await Promise.all([
          ensureColumns(
            tablesDB,
            databaseId,
            testDetailsTableId,
            TEST_DETAILS_COLUMNS
          ),
          ensureColumns(
            tablesDB,
            databaseId,
            questionAttemptsTableId,
            QUESTION_ATTEMPTS_COLUMNS
          ),
          userStatsTableId
            ? tablesDB.listColumns({
                databaseId,
                tableId: userStatsTableId,
                queries: [Query.limit(100)],
              })
            : Promise.resolve(null),
        ]);

      const userIdCol = testColumns.find(
        (c) => normalizeColKey(c.key) === "userid"
      );
      const questionTestIdCol = questionColumns.find(
        (c) => normalizeColKey(c.key) === "testid"
      );

      return {
        tablesDB,
        databaseId,
        testDetailsTableId,
        questionAttemptsTableId,
        userStatsTableId,
        testColumns,
        questionColumns,
        userStatsColumns: (userStatsColumnsRes?.columns ??
          []) as unknown as AppwriteColumnInfo[],
        testUserIdKey: userIdCol?.key || "userId",
        questionTestIdKey: questionTestIdCol?.key || "testId",
      };
    })().catch((err) => {
      cachedContextPromise = null;
      throw err;
    });
  }

  return cachedContextPromise;
}

function parseJsonStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function getTestAttemptsForUser(
  userId: string
): Promise<TestAttemptRecord[]> {
  const ctx = await getAppwriteTestContext();

  const testsRes = await ctx.tablesDB.listRows({
    databaseId: ctx.databaseId,
    tableId: ctx.testDetailsTableId,
    queries: [Query.equal(ctx.testUserIdKey, userId), Query.limit(100)],
  });

  if (testsRes.rows.length === 0) {
    return [];
  }

  const testIds = testsRes.rows.map((row) => row.$id);
  const questionsRes = await ctx.tablesDB.listRows({
    databaseId: ctx.databaseId,
    tableId: ctx.questionAttemptsTableId,
    queries: [Query.equal(ctx.questionTestIdKey, testIds), Query.limit(500)],
  });

  const questionsByTestId = new Map<
    string,
    Array<{ index: number; item: TestAttemptQuestion }>
  >();

  for (const row of questionsRes.rows) {
    const testId = String(
      row[ctx.questionTestIdKey] ?? row.testId ?? row.test_id ?? ""
    );
    if (!testId) continue;

    const selectedRaw = row.selectedAnswer ?? row.selected_answer;
    const selectedAnswer =
      typeof selectedRaw === "number" && Number.isInteger(selectedRaw)
        ? selectedRaw
        : null;

    const difficulty =
      row.difficulty === "Easy" ||
        row.difficulty === "Medium" ||
        row.difficulty === "Hard"
        ? row.difficulty
        : "Medium";

    const list = questionsByTestId.get(testId) ?? [];
    list.push({
      index: Number(row.questionIndex ?? row.question_index ?? 0),
      item: {
        question: String(row.question ?? ""),
        options: parseJsonStringArray(
          row.optionsJson ?? row.options_json ?? row.options
        ),
        correct: Number(row.correct ?? 0),
        selectedAnswer,
        isCorrect: Boolean(row.isCorrect ?? row.is_correct),
        explanation: String(row.explanation ?? ""),
        topic: String(row.topic ?? "General"),
        difficulty,
      },
    });
    questionsByTestId.set(testId, list);
  }

  return testsRes.rows
    .map((row): TestAttemptRecord => {
      const grouped = questionsByTestId.get(row.$id) ?? [];
      grouped.sort((a, b) => a.index - b.index);

      return {
        id: row.$id,
        userId: String(row[ctx.testUserIdKey] ?? row.userId ?? userId),
        createdAt: String(row.createdAt ?? row.created_at ?? row.$createdAt),
        stream: String(row.stream ?? "General"),
        difficulty: String(row.difficulty ?? "Mixed"),
        topics: parseJsonStringArray(row.topicsJson ?? row.topics_json ?? row.topics),
        totalQuestions: Number(
          row.totalQuestions ?? row.total_questions ?? grouped.length
        ),
        attemptedCount: Number(
          row.attemptedCount ?? row.attempted_count ?? 0
        ),
        correctCount: Number(row.correctCount ?? row.correct_count ?? 0),
        accuracy: Number(row.accuracy ?? 0),
        questions: grouped.map((g) => g.item),
      };
    })
    .filter((attempt) => attempt.questions.length > 0)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export type TestDetailsUserStats = {
  userid: string;
  question_attempted: number;
  question_corrected: number;
  test_attempted: number;
  global_rank: number;
  easy_attempted?: number;
  easy_corrected?: number;
  medium_attempted?: number;
  medium_corrected?: number;
  hard_attempted?: number;
  hard_corrected?: number;
};

export function hasAppwriteServerConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_APPWRITE_URL?.trim() &&
      process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim() &&
      process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim() &&
      process.env.APPWRITE_API_KEY?.trim()
  );
}

/**
 * Aggregates user stats and global rank directly from the `Test_Details` table
 * so `User_stats` no longer needs to be read or written.
 */
export async function getUserStatsFromTestDetails(
  userId: string
): Promise<TestDetailsUserStats> {
  const ctx = await getAppwriteTestContext();

  const byUser = new Map<
    string,
    { attempted: number; corrected: number; tests: number }
  >();

  let cursor: string | null = null;
  const pageSize = 100;
  const maxPages = 20;

  for (let page = 0; page < maxPages; page++) {
    const queries = [Query.limit(pageSize)];
    if (cursor) {
      queries.push(Query.cursorAfter(cursor));
    }

    const res = await ctx.tablesDB.listRows({
      databaseId: ctx.databaseId,
      tableId: ctx.testDetailsTableId,
      queries,
    });

    for (const row of res.rows) {
      const uid = String(
        row[ctx.testUserIdKey] ?? row.userId ?? row.userid ?? ""
      ).trim();
      if (!uid) continue;

      const attempted = Math.max(
        0,
        Number(
          row.attemptedCount ??
            row.attempted_count ??
            row.totalQuestions ??
            row.total_questions ??
            0
        )
      );
      const corrected = Math.max(
        0,
        Number(
          row.correctCount ?? row.correct_count ?? row.correct_answers ?? 0
        )
      );

      const prev = byUser.get(uid) ?? { attempted: 0, corrected: 0, tests: 0 };
      prev.attempted += attempted;
      prev.corrected += corrected;
      prev.tests += 1;
      byUser.set(uid, prev);
    }

    if (res.rows.length < pageSize) break;
    cursor = res.rows[res.rows.length - 1].$id;
  }

  const current = byUser.get(userId);
  if (!current || current.tests === 0) {
    return {
      userid: userId,
      question_attempted: 0,
      question_corrected: 0,
      test_attempted: 0,
      global_rank: 0,
    };
  }

  const currentAcc =
    current.attempted > 0 ? current.corrected / current.attempted : 0;
  let betterUsers = 0;
  for (const [uid, entry] of byUser.entries()) {
    if (uid === userId || entry.tests === 0) continue;
    const entryAcc =
      entry.attempted > 0 ? entry.corrected / entry.attempted : 0;
    if (
      entry.corrected > current.corrected ||
      (entry.corrected === current.corrected && entryAcc > currentAcc)
    ) {
      betterUsers++;
    }
  }

  return {
    userid: userId,
    question_attempted: current.attempted,
    question_corrected: current.corrected,
    test_attempted: current.tests,
    global_rank: betterUsers + 1,
  };
}

/**
 * O(1) read of a user's summary row in `User_stats`, plus a single indexed
 * `greaterThan("question_corrected", ...)` count query for live `global_rank`.
 */
export async function getUserStatsFast(
  userId: string
): Promise<{ stats: TestDetailsUserStats; exists: boolean }> {
  const ctx = await getAppwriteTestContext();
  if (!ctx.userStatsTableId) {
    const fallback = await getUserStatsFromTestDetails(userId);
    return { stats: fallback, exists: fallback.test_attempted > 0 };
  }

  let row: Record<string, unknown> | null = null;
  try {
    row = (await ctx.tablesDB.getRow({
      databaseId: ctx.databaseId,
      tableId: ctx.userStatsTableId,
      rowId: userId,
    })) as unknown as Record<string, unknown>;
  } catch (err) {
    if (!isNotFoundError(err)) {
      throw err;
    }
  }

  if (!row) {
    return {
      stats: {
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
      },
      exists: false,
    };
  }

  const questionAttempted = Number(row.question_attempted ?? 0);
  const questionCorrected = Number(row.question_corrected ?? 0);
  const testAttempted = Number(row.test_attempted ?? 0);

  let globalRank = 0;
  if (testAttempted > 0) {
    const rankRes = await ctx.tablesDB.listRows({
      databaseId: ctx.databaseId,
      tableId: ctx.userStatsTableId,
      queries: [
        Query.greaterThan("question_corrected", questionCorrected),
        Query.limit(1),
      ],
    });
    globalRank = rankRes.total + 1;
  }

  return {
    stats: {
      userid: String(row.userid ?? userId),
      question_attempted: questionAttempted,
      question_corrected: questionCorrected,
      test_attempted: testAttempted,
      global_rank: globalRank,
      easy_attempted: Number(row.easy_attempted ?? 0),
      easy_corrected: Number(row.easy_corrected ?? 0),
      medium_attempted: Number(row.medium_attempted ?? 0),
      medium_corrected: Number(row.medium_corrected ?? 0),
      hard_attempted: Number(row.hard_attempted ?? 0),
      hard_corrected: Number(row.hard_corrected ?? 0),
    },
    exists: true,
  };
}

/**
 * Atomically increments the user's `User_stats` row (O(1): 1 getRow + 1 updateRow/createRow)
 * right after a new test is saved to `Test_Details`.
 */
async function incrementUserStats(
  ctx: AppwriteContext,
  userId: string,
  questions: TestAttemptQuestion[]
): Promise<void> {
  if (!ctx.userStatsTableId) return;

  let attemptedDelta = 0;
  let correctedDelta = 0;
  let easyAttemptedDelta = 0;
  let easyCorrectedDelta = 0;
  let mediumAttemptedDelta = 0;
  let mediumCorrectedDelta = 0;
  let hardAttemptedDelta = 0;
  let hardCorrectedDelta = 0;

  for (const q of questions) {
    const attempted = q.selectedAnswer !== null;
    if (!attempted) continue;
    attemptedDelta += 1;
    if (q.isCorrect) correctedDelta += 1;

    if (q.difficulty === "Easy") {
      easyAttemptedDelta += 1;
      if (q.isCorrect) easyCorrectedDelta += 1;
    } else if (q.difficulty === "Hard") {
      hardAttemptedDelta += 1;
      if (q.isCorrect) hardCorrectedDelta += 1;
    } else {
      mediumAttemptedDelta += 1;
      if (q.isCorrect) mediumCorrectedDelta += 1;
    }
  }

  let existing: Record<string, unknown> | null = null;
  try {
    existing = (await ctx.tablesDB.getRow({
      databaseId: ctx.databaseId,
      tableId: ctx.userStatsTableId,
      rowId: userId,
    })) as unknown as Record<string, unknown>;
  } catch (err) {
    if (!isNotFoundError(err)) {
      throw err;
    }
  }

  const nextData = buildRowPayload(ctx.userStatsColumns, {
    userid: userId,
    question_attempted:
      (existing ? Number(existing.question_attempted ?? 0) : 0) + attemptedDelta,
    question_corrected:
      (existing ? Number(existing.question_corrected ?? 0) : 0) + correctedDelta,
    test_attempted: (existing ? Number(existing.test_attempted ?? 0) : 0) + 1,
    global_rank: Math.max(1, existing ? Number(existing.global_rank ?? 1) : 1),
    easy_attempted:
      (existing ? Number(existing.easy_attempted ?? 0) : 0) + easyAttemptedDelta,
    easy_corrected:
      (existing ? Number(existing.easy_corrected ?? 0) : 0) + easyCorrectedDelta,
    medium_attempted:
      (existing ? Number(existing.medium_attempted ?? 0) : 0) +
      mediumAttemptedDelta,
    medium_corrected:
      (existing ? Number(existing.medium_corrected ?? 0) : 0) +
      mediumCorrectedDelta,
    hard_attempted:
      (existing ? Number(existing.hard_attempted ?? 0) : 0) + hardAttemptedDelta,
    hard_corrected:
      (existing ? Number(existing.hard_corrected ?? 0) : 0) + hardCorrectedDelta,
  });

  if (existing) {
    await ctx.tablesDB.updateRow({
      databaseId: ctx.databaseId,
      tableId: ctx.userStatsTableId,
      rowId: userId,
      data: nextData,
    });
  } else {
    await ctx.tablesDB.createRow({
      databaseId: ctx.databaseId,
      tableId: ctx.userStatsTableId,
      rowId: userId,
      data: nextData,
    });
  }
}

export async function saveTestAttemptForUser(
  userId: string,
  input: CreateTestAttemptInput
): Promise<TestAttemptRecord> {
  const ctx = await getAppwriteTestContext();

  const normalizedQuestions: TestAttemptQuestion[] = input.questions.map(
    (q) => {
      const selectedAnswer =
        typeof q.selectedAnswer === "number" && Number.isInteger(q.selectedAnswer)
          ? q.selectedAnswer
          : null;
      const isCorrect =
        selectedAnswer !== null && selectedAnswer === q.correct;

      return {
        question: String(q.question || "").slice(0, 4000),
        options: Array.isArray(q.options) ? q.options.map(String) : [],
        correct: Number(q.correct),
        selectedAnswer,
        isCorrect,
        explanation: String(q.explanation || "").slice(0, 4000),
        topic: String(q.topic || "General").slice(0, 255),
        difficulty:
          q.difficulty === "Easy" ||
            q.difficulty === "Medium" ||
            q.difficulty === "Hard"
            ? q.difficulty
            : "Medium",
      };
    }
  );

  const totalQuestions = normalizedQuestions.length;
  const attemptedCount = normalizedQuestions.filter(
    (q) => q.selectedAnswer !== null
  ).length;
  const correctCount = normalizedQuestions.filter((q) => q.isCorrect).length;
  const accuracy =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const topics =
    Array.isArray(input.topics) && input.topics.length > 0
      ? input.topics.map(String)
      : Array.from(new Set(normalizedQuestions.map((q) => q.topic)));

  const createdAt = new Date().toISOString();
  const stream = (input.stream?.trim() || "General").slice(0, 128);
  const difficulty = (input.difficulty?.trim() || "Mixed").slice(0, 32);

  const testRowId = ID.unique();
  const testData = buildRowPayload(ctx.testColumns, {
    userId,
    testId: testRowId,
    createdAt,
    stream,
    difficulty,
    topicsJson: JSON.stringify(topics).slice(0, 2000),
    topics,
    totalQuestions,
    attemptedCount,
    correctCount,
    score: correctCount,
    accuracy,
  });

  const testRow = await ctx.tablesDB.createRow({
    databaseId: ctx.databaseId,
    tableId: ctx.testDetailsTableId,
    rowId: testRowId,
    data: testData,
  });

  await Promise.all(
    normalizedQuestions.map((q, index) =>
      ctx.tablesDB.createRow({
        databaseId: ctx.databaseId,
        tableId: ctx.questionAttemptsTableId,
        rowId: ID.unique(),
        data: buildRowPayload(ctx.questionColumns, {
          testId: testRow.$id,
          userId,
          questionIndex: index,
          question: q.question,
          optionsJson: JSON.stringify(q.options).slice(0, 4000),
          options: q.options,
          correct: q.correct,
          selectedAnswer: q.selectedAnswer,
          isCorrect: q.isCorrect,
          explanation: q.explanation,
          topic: q.topic,
          difficulty: q.difficulty,
        }),
      })
    )
  );

  try {
    await incrementUserStats(ctx, userId, normalizedQuestions);
  } catch (err) {
    console.error("Failed to increment User_stats after Test_Details save:", err);
  }

  return {
    id: testRow.$id,
    userId,
    createdAt,
    stream,
    difficulty,
    topics,
    totalQuestions,
    attemptedCount,
    correctCount,
    accuracy,
    questions: normalizedQuestions,
  };
}
