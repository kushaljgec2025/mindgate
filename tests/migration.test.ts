import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  classifyAppwriteError,
  DIFFICULTY_COLUMNS,
  migrateUserStatsDifficulty,
} from "../scripts/migrate-user-stats-difficulty.mjs";

const noopSleep = async () => {};

describe("Appwrite USER_STATS difficulty schema migration", () => {
  it("creates only missing optional integer columns with default 0 and waits until available", async () => {
    const state = new Map([
      ["userid", { key: "userid", type: "string", required: true, default: null, status: "available" }],
      ["easy_attempted", { key: "easy_attempted", type: "integer", required: false, default: 0, status: "available" }],
    ]);
    const createdCalls: Array<{
      key: string;
      required: boolean;
      min: number;
      xdefault: number;
    }> = [];
    let pollCount = 0;

    const tablesDB = {
      async getTable() {
        pollCount += 1;
        // Simulate Appwrite asynchronous attribute provisioning on first poll after creation
        const columns = Array.from(state.values()).map((col) => {
          if (col.status === "processing" && pollCount >= 3) {
            return { ...col, status: "available" };
          }
          return col;
        });
        return { columns };
      },
      async createIntegerColumn(params: {
        key: string;
        required: boolean;
        min: number;
        xdefault: number;
      }) {
        createdCalls.push(params);
        state.set(params.key, {
          key: params.key,
          type: "integer",
          required: params.required,
          default: params.xdefault,
          status: "processing",
        });
      },
    };

    const result = await migrateUserStatsDifficulty({
      tablesDB,
      databases: {},
      databaseId: "db",
      collectionId: "stats",
      pollIntervalMs: 1,
      sleep: noopSleep,
    });

    assert.equal(result.mode, "TablesDB");
    assert.deepEqual(result.alreadyPresent, ["easy_attempted"]);
    assert.equal(result.created.length, 5);
    assert.ok(!result.created.includes("easy_attempted" as never));

    for (const call of createdCalls) {
      assert.equal(call.required, false);
      assert.equal(call.xdefault, 0);
      assert.equal(call.min, 0);
    }

    assert.equal(result.verified.length, DIFFICULTY_COLUMNS.length);
    for (const col of result.verified) {
      assert.equal(col.status, "available");
      assert.equal(col.default, 0);
      assert.equal(col.required, false);
    }
  });

  it("is idempotent when all 6 columns already exist", async () => {
    const columns = DIFFICULTY_COLUMNS.map((d) => ({
      key: d.key,
      type: "integer",
      required: false,
      default: 0,
      status: "available",
    }));

    let createCount = 0;
    const tablesDB = {
      async getTable() {
        return { columns };
      },
      async createIntegerColumn() {
        createCount += 1;
      },
    };

    const result = await migrateUserStatsDifficulty({
      tablesDB,
      databases: {},
      databaseId: "db",
      collectionId: "stats",
      sleep: noopSleep,
    });

    assert.equal(createCount, 0);
    assert.equal(result.alreadyPresent.length, 6);
    assert.deepEqual(result.created, []);
  });

  it("supports --dry-run without modifying schema", async () => {
    let createCount = 0;
    const tablesDB = {
      async getTable() {
        return { columns: [{ key: "userid", type: "string", status: "available" }] };
      },
      async createIntegerColumn() {
        createCount += 1;
      },
    };

    const result = await migrateUserStatsDifficulty({
      tablesDB,
      databases: {},
      databaseId: "db",
      collectionId: "stats",
      dryRun: true,
      sleep: noopSleep,
    });

    assert.equal(createCount, 0);
    assert.equal(result.dryRun, true);
    assert.equal(result.wouldCreate.length, 6);
  });

  it("falls back to classic Databases API when TablesDB is unavailable", async () => {
    const attrs = new Map<
      string,
      {
        key: string;
        type: string;
        required?: boolean;
        default?: number;
        status: string;
      }
    >([["userid", { key: "userid", type: "string", status: "available" }]]);

    const tablesDB = {
      async getTable() {
        const err = new Error("TablesDB not supported") as Error & {
          code: number;
        };
        err.code = 404;
        throw err;
      },
    };

    const databases = {
      async getCollection() {
        return { attributes: Array.from(attrs.values()) };
      },
      async createIntegerAttribute(params: {
        key: string;
        required: boolean;
        min: number;
        xdefault: number;
      }) {
        attrs.set(params.key, {
          key: params.key,
          type: "integer",
          required: params.required,
          default: params.xdefault,
          status: "available",
        });
      },
    };

    const result = await migrateUserStatsDifficulty({
      tablesDB,
      databases,
      databaseId: "db",
      collectionId: "stats",
      sleep: noopSleep,
    });

    assert.equal(result.mode, "Databases");
    assert.equal(result.created.length, 6);
    assert.equal(result.verified.length, 6);
  });

  it("fails immediately if an attribute enters failed status", async () => {
    const tablesDB = {
      async getTable() {
        return {
          columns: DIFFICULTY_COLUMNS.map((d) => ({
            key: d.key,
            status: d.key === "hard_corrected" ? "failed" : "available",
          })),
        };
      },
    };

    await assert.rejects(
      () =>
        migrateUserStatsDifficulty({
          tablesDB,
          databases: {},
          databaseId: "db",
          collectionId: "stats",
          sleep: noopSleep,
        }),
      /terminal status "failed"/
    );
  });

  it("classifies 401/403/missing-scope errors clearly with exact required scopes", () => {
    const invalidKey = classifyAppwriteError(
      Object.assign(new Error("The API key sent in the X-Appwrite-Key header is not valid"), {
        code: 401,
      })
    );
    assert.equal(invalidKey.kind, "INVALID_API_KEY");
    assert.match(invalidKey.guidance, /APPWRITE_API_KEY/);

    const missingScope = classifyAppwriteError(
      Object.assign(new Error("User (role: applications) missing scopes ([\"attributes.write\"])"), {
        code: 401,
      })
    );
    assert.equal(missingScope.kind, "MISSING_SCOPES");
    assert.match(missingScope.guidance, /columns\.write/);
    assert.match(missingScope.guidance, /attributes\.write/);
  });
});
