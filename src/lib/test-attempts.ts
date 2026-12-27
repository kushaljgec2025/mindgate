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
  testColumns: AppwriteColumnInfo[];
  questionColumns: AppwriteColumnInfo[];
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

      const [testColumns, questionColumns] = await Promise.all([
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
        testColumns,
        questionColumns,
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
