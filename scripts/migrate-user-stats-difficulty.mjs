import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Client, Databases, TablesDB } from "node-appwrite";

/**
 * The six optional integer attributes/columns required on USER_STATS to
 * persist per-difficulty statistics across reloads for the MindGate Ranking System.
 */
export const DIFFICULTY_COLUMNS = [
  { key: "easy_attempted", required: false, min: 0, xdefault: 0 },
  { key: "easy_corrected", required: false, min: 0, xdefault: 0 },
  { key: "medium_attempted", required: false, min: 0, xdefault: 0 },
  { key: "medium_corrected", required: false, min: 0, xdefault: 0 },
  { key: "hard_attempted", required: false, min: 0, xdefault: 0 },
  { key: "hard_corrected", required: false, min: 0, xdefault: 0 },
];

export const REQUIRED_TABLES_DB_SCOPES = [
  "databases.read",
  "tables.read",
  "columns.read",
  "columns.write",
  "rows.read",
  "rows.write",
];

export const REQUIRED_DATABASES_SCOPES = [
  "databases.read",
  "collections.read",
  "attributes.read",
  "attributes.write",
  "documents.read",
  "documents.write",
];

/**
 * Reads environment variables from .env.local (if present) without overwriting
 * variables already set in process.env and without logging any secret values.
 */
export function loadLocalEnvFile(envPath = path.join(process.cwd(), ".env.local")) {
  if (!fs.existsSync(envPath)) return false;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const eqIndex = line.indexOf("=");
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
  return true;
}

export function classifyAppwriteError(error) {
  const code = Number(error?.code ?? 0);
  const message =
    error instanceof Error ? error.message : String(error ?? "Unknown error");

  if (code === 401 && /missing scopes/i.test(message)) {
    return {
      kind: "MISSING_SCOPES",
      code,
      message,
      guidance:
        "The API key is valid for this project, but lacks schema-modification scopes. Grant: " +
        `TablesDB (${REQUIRED_TABLES_DB_SCOPES.join(", ")}) or Classic Databases (${REQUIRED_DATABASES_SCOPES.join(", ")}).`,
    };
  }

  if (code === 401) {
    return {
      kind: "INVALID_API_KEY",
      code,
      message,
      guidance:
        "APPWRITE_API_KEY was rejected (401). Verify it belongs to the same Appwrite project & region endpoint as NEXT_PUBLIC_APPWRITE_URL / NEXT_PUBLIC_APPWRITE_PROJECT_ID, has not expired or been revoked, and has the required database schema scopes.",
    };
  }

  if (code === 403) {
    return {
      kind: "FORBIDDEN",
      code,
      message,
      guidance:
        "Access denied (403). Ensure APPWRITE_API_KEY includes write permissions for columns/attributes: " +
        `TablesDB (${REQUIRED_TABLES_DB_SCOPES.join(", ")}) or Classic Databases (${REQUIRED_DATABASES_SCOPES.join(", ")}).`,
    };
  }

  if (code === 404) {
    return {
      kind: "NOT_FOUND",
      code,
      message,
      guidance:
        "Database or USER_STATS table/collection not found. Verify NEXT_PUBLIC_APPWRITE_DATABASE_ID and NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS.",
    };
  }

  return {
    kind: "OTHER",
    code: code || undefined,
    message,
    guidance: "Check network connectivity, Appwrite endpoint URL, and API key permissions.",
  };
}

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until every target column/attribute reaches status === "available".
 * Fails fast if Appwrite marks any attribute as "failed" or "stuck", or on timeout.
 */
async function waitForColumnsAvailable({
  fetchSchema,
  targetKeys,
  pollIntervalMs = 1500,
  timeoutMs = 60_000,
  sleep = defaultSleep,
}) {
  const deadline = Date.now() + timeoutMs;

  while (true) {
    const items = await fetchSchema();
    const byKey = new Map(items.map((item) => [item.key, item]));

    const pending = [];
    for (const key of targetKeys) {
      const col = byKey.get(key);
      if (!col) {
        pending.push(`${key}:missing`);
        continue;
      }
      const status = String(col.status ?? "available").toLowerCase();
      if (status === "failed" || status === "stuck") {
        throw new Error(
          `Appwrite attribute "${key}" entered terminal status "${status}".`
        );
      }
      if (status !== "available") {
        pending.push(`${key}:${status}`);
      }
    }

    if (pending.length === 0) {
      return targetKeys.map((key) => byKey.get(key));
    }

    if (Date.now() >= deadline) {
      throw new Error(
        `Timed out waiting for Appwrite attributes to become available: ${pending.join(", ")}`
      );
    }

    await sleep(pollIntervalMs);
  }
}

/**
 * Runs the idempotent USER_STATS difficulty-column migration against either
 * Appwrite TablesDB (1.8+) or classic Databases API.
 *
 * - Never deletes, renames, or modifies existing attributes or user rows.
 * - Checks existing schema before creating (avoids duplicates).
 * - Polls until newly created attributes reach status "available".
 */
export async function migrateUserStatsDifficulty({
  tablesDB,
  databases,
  databaseId,
  collectionId,
  dryRun = false,
  pollIntervalMs = 1500,
  timeoutMs = 60_000,
  sleep = defaultSleep,
}) {
  const tryMode = async (mode) => {
    const fetchSchema = async () => {
      if (mode === "TablesDB") {
        const table = await tablesDB.getTable({
          databaseId,
          tableId: collectionId,
        });
        return table.columns ?? [];
      }
      const collection = await databases.getCollection({
        databaseId,
        collectionId,
      });
      return collection.attributes ?? [];
    };

    const existingItems = await fetchSchema();
    const existingKeys = new Set(existingItems.map((item) => item.key));

    const alreadyPresent = [];
    const missing = [];
    for (const def of DIFFICULTY_COLUMNS) {
      if (existingKeys.has(def.key)) {
        alreadyPresent.push(def.key);
      } else {
        missing.push(def);
      }
    }

    if (dryRun || missing.length === 0) {
      const verified =
        missing.length === 0
          ? await waitForColumnsAvailable({
              fetchSchema,
              targetKeys: DIFFICULTY_COLUMNS.map((d) => d.key),
              pollIntervalMs,
              timeoutMs,
              sleep,
            })
          : [];
      return {
        mode,
        dryRun,
        alreadyPresent,
        created: [],
        wouldCreate: dryRun ? missing.map((d) => d.key) : [],
        verified: verified.map((c) => ({
          key: c.key,
          type: c.type,
          required: Boolean(c.required),
          default: c.default ?? null,
          status: c.status ?? "available",
        })),
      };
    }

    const created = [];
    for (const def of missing) {
      if (mode === "TablesDB") {
        await tablesDB.createIntegerColumn({
          databaseId,
          tableId: collectionId,
          key: def.key,
          required: def.required,
          min: def.min,
          xdefault: def.xdefault,
        });
      } else {
        await databases.createIntegerAttribute({
          databaseId,
          collectionId,
          key: def.key,
          required: def.required,
          min: def.min,
          xdefault: def.xdefault,
        });
      }
      created.push(def.key);
    }

    const verified = await waitForColumnsAvailable({
      fetchSchema,
      targetKeys: DIFFICULTY_COLUMNS.map((d) => d.key),
      pollIntervalMs,
      timeoutMs,
      sleep,
    });

    return {
      mode,
      dryRun: false,
      alreadyPresent,
      created,
      wouldCreate: [],
      verified: verified.map((c) => ({
        key: c.key,
        type: c.type,
        required: Boolean(c.required),
        default: c.default ?? null,
        status: c.status ?? "available",
      })),
    };
  };

  try {
    return await tryMode("TablesDB");
  } catch (tablesErr) {
    // Only fall back when the server/SDK does not support TablesDB or lacks TablesDB scope.
    // On hard terminal status errors from waiting, rethrow immediately.
    if (
      tablesErr instanceof Error &&
      /terminal status|Timed out waiting/i.test(tablesErr.message)
    ) {
      throw tablesErr;
    }

    try {
      return await tryMode("Databases");
    } catch (dbErr) {
      const classified = classifyAppwriteError(dbErr);
      const err = new Error(
        `Appwrite migration failed (${classified.kind}): ${classified.message}`
      );
      err.details = {
        tablesError: classifyAppwriteError(tablesErr),
        databasesError: classified,
      };
      throw err;
    }
  }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  loadLocalEnvFile();

  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_URL?.trim();
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim();
  const databaseId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim();
  const collectionId =
    process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS?.trim();
  const apiKey = process.env.APPWRITE_API_KEY?.trim();

  const missingEnv = [
    ["NEXT_PUBLIC_APPWRITE_URL", endpoint],
    ["NEXT_PUBLIC_APPWRITE_PROJECT_ID", projectId],
    ["NEXT_PUBLIC_APPWRITE_DATABASE_ID", databaseId],
    ["NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS", collectionId],
    ["APPWRITE_API_KEY", apiKey],
  ]
    .filter(([, val]) => !val)
    .map(([key]) => key);

  if (missingEnv.length > 0) {
    console.error(
      `Missing required environment variable(s): ${missingEnv.join(", ")}`
    );
    process.exitCode = 1;
    return;
  }

  // Never log secret values or API keys.
  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  const tablesDB = new TablesDB(client);
  const databases = new Databases(client);

  console.log(
    `Running USER_STATS difficulty schema migration (${dryRun ? "DRY RUN" : "APPLY"})...`
  );

  try {
    const result = await migrateUserStatsDifficulty({
      tablesDB,
      databases,
      databaseId,
      collectionId,
      dryRun,
    });

    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error(err.message);
    if (err.details?.databasesError?.guidance) {
      console.error("Action required:", err.details.databasesError.guidance);
    }
    process.exitCode = 1;
  }
}

const isDirectExecution =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  void main();
}
