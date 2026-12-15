import {
  Client,
  Databases,
  Query,
  Storage,
  TablesDB,
  Users,
} from "node-appwrite";
import { createClerkClient } from "@clerk/backend";
import type {
  OverviewAppwriteUser,
  OverviewAttribute,
  OverviewBucket,
  OverviewClerkUser,
  OverviewCollection,
  OverviewDatabase,
  TeamOverviewResponse,
} from "./overview-types";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error";
}

function getAppwriteServerClient(): {
  client: Client | null;
  error?: string;
  endpointConfigured: boolean;
  projectConfigured: boolean;
  apiKeyConfigured: boolean;
} {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_URL?.trim();
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim();
  const apiKey = process.env.APPWRITE_API_KEY?.trim();

  const endpointConfigured = Boolean(endpoint);
  const projectConfigured = Boolean(projectId);
  const apiKeyConfigured = Boolean(apiKey);

  if (!endpoint || !projectId) {
    return {
      client: null,
      endpointConfigured,
      projectConfigured,
      apiKeyConfigured,
      error:
        "NEXT_PUBLIC_APPWRITE_URL or NEXT_PUBLIC_APPWRITE_PROJECT_ID is missing in environment variables.",
    };
  }

  if (!apiKey) {
    return {
      client: null,
      endpointConfigured,
      projectConfigured,
      apiKeyConfigured,
      error:
        "APPWRITE_API_KEY is not set in .env.local. Create a server API key in your Appwrite Console (with read scopes for databases, collections, attributes, documents, buckets, files, and users).",
    };
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  return {
    client,
    endpointConfigured,
    projectConfigured,
    apiKeyConfigured,
  };
}

async function fetchCollectionOverview(
  databases: Databases,
  databaseId: string,
  collectionMeta: {
    $id: string;
    name: string;
    enabled: boolean;
    documentSecurity: boolean;
    $createdAt: string;
    $updatedAt: string;
    attributes?: unknown[];
  },
  limit: number
): Promise<OverviewCollection> {
  let attributes: OverviewAttribute[] = [];
  if (Array.isArray(collectionMeta.attributes)) {
    attributes = collectionMeta.attributes.map((attr) => {
      const record = attr as Record<string, unknown>;
      return {
        key: String(record.key ?? ""),
        type: String(record.type ?? "unknown"),
        required: Boolean(record.required),
        array: typeof record.array === "boolean" ? record.array : undefined,
        status: typeof record.status === "string" ? record.status : undefined,
      };
    });
  }

  try {
    const docsRes = await databases.listDocuments({
      databaseId,
      collectionId: collectionMeta.$id,
      queries: [Query.limit(limit), Query.orderDesc("$createdAt")],
    });

    const sanitizedDocs = docsRes.documents.map((doc) => {
      const copy: Record<string, unknown> = { ...doc };
      delete copy.$permissions;
      return copy;
    });

    return {
      $id: collectionMeta.$id,
      name: collectionMeta.name,
      enabled: collectionMeta.enabled,
      documentSecurity: collectionMeta.documentSecurity,
      $createdAt: collectionMeta.$createdAt,
      $updatedAt: collectionMeta.$updatedAt,
      attributes,
      totalDocuments: docsRes.total,
      documents: sanitizedDocs,
    };
  } catch (error) {
    return {
      $id: collectionMeta.$id,
      name: collectionMeta.name,
      enabled: collectionMeta.enabled,
      documentSecurity: collectionMeta.documentSecurity,
      $createdAt: collectionMeta.$createdAt,
      $updatedAt: collectionMeta.$updatedAt,
      attributes,
      totalDocuments: 0,
      documents: [],
      error: getErrorMessage(error),
    };
  }
}

async function fetchTableOverview(
  tablesDB: TablesDB,
  databases: Databases,
  databaseId: string,
  tableMeta: {
    $id: string;
    name: string;
    enabled: boolean;
    rowSecurity: boolean;
    $createdAt: string;
    $updatedAt: string;
    columns?: unknown[];
  },
  limit: number
): Promise<OverviewCollection> {
  const attributes: OverviewAttribute[] = Array.isArray(tableMeta.columns)
    ? tableMeta.columns.map((col) => {
        const record = col as Record<string, unknown>;
        return {
          key: String(record.key ?? ""),
          type: String(record.type ?? "unknown"),
          required: Boolean(record.required),
          array: typeof record.array === "boolean" ? record.array : undefined,
          status: typeof record.status === "string" ? record.status : undefined,
        };
      })
    : [];

  try {
    const rowsRes = await tablesDB.listRows({
      databaseId,
      tableId: tableMeta.$id,
      queries: [Query.limit(limit), Query.orderDesc("$createdAt")],
    });

    const sanitizedRows = rowsRes.rows.map((row) => {
      const copy: Record<string, unknown> = { ...row };
      delete copy.$permissions;
      return copy;
    });

    return {
      $id: tableMeta.$id,
      name: tableMeta.name,
      enabled: tableMeta.enabled,
      documentSecurity: tableMeta.rowSecurity,
      $createdAt: tableMeta.$createdAt,
      $updatedAt: tableMeta.$updatedAt,
      attributes,
      totalDocuments: rowsRes.total,
      documents: sanitizedRows,
    };
  } catch (rowsError) {
    // Fallback to Databases.listDocuments if rows.read is missing but documents.read is granted
    try {
      const docsRes = await databases.listDocuments({
        databaseId,
        collectionId: tableMeta.$id,
        queries: [Query.limit(limit), Query.orderDesc("$createdAt")],
      });

      const sanitizedDocs = docsRes.documents.map((doc) => {
        const copy: Record<string, unknown> = { ...doc };
        delete copy.$permissions;
        return copy;
      });

      return {
        $id: tableMeta.$id,
        name: tableMeta.name,
        enabled: tableMeta.enabled,
        documentSecurity: tableMeta.rowSecurity,
        $createdAt: tableMeta.$createdAt,
        $updatedAt: tableMeta.$updatedAt,
        attributes,
        totalDocuments: docsRes.total,
        documents: sanitizedDocs,
      };
    } catch {
      return {
        $id: tableMeta.$id,
        name: tableMeta.name,
        enabled: tableMeta.enabled,
        documentSecurity: tableMeta.rowSecurity,
        $createdAt: tableMeta.$createdAt,
        $updatedAt: tableMeta.$updatedAt,
        attributes,
        totalDocuments: 0,
        documents: [],
        error: getErrorMessage(rowsError),
      };
    }
  }
}

async function fetchDatabaseCollectionsOrTables(
  databases: Databases,
  tablesDB: TablesDB,
  databaseId: string,
  limit: number
): Promise<{ total: number; collections: OverviewCollection[]; error?: string }> {
  // 1) Try TablesDB first (Appwrite 1.8+ uses tables.read / rows.read)
  try {
    const tablesRes = await tablesDB.listTables({
      databaseId,
      queries: [Query.limit(100)],
    });

    const collections = await Promise.all(
      tablesRes.tables.map((table) =>
        fetchTableOverview(tablesDB, databases, databaseId, table, limit)
      )
    );

    return { total: tablesRes.total, collections };
  } catch (tablesError) {
    // 2) Try classic Databases.listCollections (collections.read / documents.read)
    try {
      const colsRes = await databases.listCollections({
        databaseId,
        queries: [Query.limit(100)],
      });

      const collections = await Promise.all(
        colsRes.collections.map((col) =>
          fetchCollectionOverview(databases, databaseId, col, limit)
        )
      );

      return { total: colsRes.total, collections };
    } catch (collectionsError) {
      // 3) Fallback to known configured collection IDs if this is the configured DB
      const configuredDbId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim();
      const knownIds = [
        process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS?.trim(),
        process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USER_DETAILS?.trim(),
      ].filter((id): id is string => Boolean(id));

      if (configuredDbId === databaseId && knownIds.length > 0) {
        const collections = await Promise.all(
          knownIds.map((id) =>
            fetchTableOverview(
              tablesDB,
              databases,
              databaseId,
              {
                $id: id,
                name: id,
                enabled: true,
                rowSecurity: false,
                $createdAt: "",
                $updatedAt: "",
              },
              limit
            )
          )
        );
        const anySucceeded = collections.some((c) => !c.error);
        if (anySucceeded) {
          return {
            total: collections.length,
            collections,
            error: `Partial access via configured IDs (${getErrorMessage(collectionsError)})`,
          };
        }
      }

      return {
        total: 0,
        collections: [],
        error: `${getErrorMessage(tablesError)} / ${getErrorMessage(collectionsError)}`,
      };
    }
  }
}

async function fetchDatabasesOverview(
  client: Client,
  limit: number
): Promise<{ items: OverviewDatabase[]; error?: string }> {
  const databases = new Databases(client);
  const tablesDB = new TablesDB(client);
  const configuredDbId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim();

  try {
    const dbList = await tablesDB.list({ queries: [Query.limit(100)] });
    const items = await Promise.all(
      dbList.databases.map(async (db): Promise<OverviewDatabase> => {
        const result = await fetchDatabaseCollectionsOrTables(
          databases,
          tablesDB,
          db.$id,
          limit
        );
        return {
          $id: db.$id,
          name: db.name,
          enabled: db.enabled,
          $createdAt: db.$createdAt,
          $updatedAt: db.$updatedAt,
          totalCollections: result.total,
          collections: result.collections,
          error: result.error,
        };
      })
    );

    return { items };
  } catch (listError) {
    if (configuredDbId) {
      const result = await fetchDatabaseCollectionsOrTables(
        databases,
        tablesDB,
        configuredDbId,
        limit
      );
      if (result.collections.length > 0) {
        return {
          items: [
            {
              $id: configuredDbId,
              name: "Configured Database",
              enabled: true,
              $createdAt: "",
              $updatedAt: "",
              totalCollections: result.total,
              collections: result.collections,
              error: result.error,
            },
          ],
          error: `Listed configured database only (${getErrorMessage(listError)})`,
        };
      }
    }

    return {
      items: [],
      error: getErrorMessage(listError),
    };
  }
}

async function fetchStorageOverview(
  client: Client,
  limit: number
): Promise<{ items: OverviewBucket[]; error?: string }> {
  const storage = new Storage(client);
  const configuredBucketId = process.env.NEXT_PUBLIC_APPWRITE_STORAGE_ID?.trim();

  try {
    const bucketList = await storage.listBuckets({ queries: [Query.limit(100)] });
    const items = await Promise.all(
      bucketList.buckets.map(async (bucket): Promise<OverviewBucket> => {
        try {
          const fileList = await storage.listFiles({
            bucketId: bucket.$id,
            queries: [Query.limit(limit), Query.orderDesc("$createdAt")],
          });

          return {
            $id: bucket.$id,
            name: bucket.name,
            enabled: bucket.enabled,
            fileSecurity: bucket.fileSecurity,
            maximumFileSize: bucket.maximumFileSize,
            allowedFileExtensions: bucket.allowedFileExtensions,
            $createdAt: bucket.$createdAt,
            $updatedAt: bucket.$updatedAt,
            totalFiles: fileList.total,
            files: fileList.files.map((file) => ({
              $id: file.$id,
              bucketId: file.bucketId,
              name: file.name,
              mimeType: file.mimeType,
              sizeOriginal: file.sizeOriginal,
              $createdAt: file.$createdAt,
              $updatedAt: file.$updatedAt,
            })),
          };
        } catch (error) {
          return {
            $id: bucket.$id,
            name: bucket.name,
            enabled: bucket.enabled,
            fileSecurity: bucket.fileSecurity,
            maximumFileSize: bucket.maximumFileSize,
            allowedFileExtensions: bucket.allowedFileExtensions,
            $createdAt: bucket.$createdAt,
            $updatedAt: bucket.$updatedAt,
            totalFiles: 0,
            files: [],
            error: getErrorMessage(error),
          };
        }
      })
    );

    return { items };
  } catch (listError) {
    if (configuredBucketId) {
      try {
        const fileList = await storage.listFiles({
          bucketId: configuredBucketId,
          queries: [Query.limit(limit), Query.orderDesc("$createdAt")],
        });
        return {
          items: [
            {
              $id: configuredBucketId,
              name: "Configured Bucket",
              enabled: true,
              fileSecurity: false,
              maximumFileSize: 0,
              allowedFileExtensions: [],
              $createdAt: "",
              $updatedAt: "",
              totalFiles: fileList.total,
              files: fileList.files.map((file) => ({
                $id: file.$id,
                bucketId: file.bucketId,
                name: file.name,
                mimeType: file.mimeType,
                sizeOriginal: file.sizeOriginal,
                $createdAt: file.$createdAt,
                $updatedAt: file.$updatedAt,
              })),
            },
          ],
          error: `Listed configured bucket only (${getErrorMessage(listError)})`,
        };
      } catch {
        // Fall through to returning listError
      }
    }

    return {
      items: [],
      error: getErrorMessage(listError),
    };
  }
}

async function fetchAppwriteUsersOverview(
  client: Client,
  limit: number
): Promise<{ total: number; items: OverviewAppwriteUser[]; error?: string }> {
  const users = new Users(client);
  try {
    const res = await users.list({
      queries: [Query.limit(limit), Query.orderDesc("$createdAt")],
    });

    const items: OverviewAppwriteUser[] = res.users.map((user) => ({
      $id: user.$id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      status: user.status,
      emailVerification: user.emailVerification,
      phoneVerification: user.phoneVerification,
      labels: Array.isArray(user.labels) ? user.labels : [],
      registration: user.registration,
      accessedAt: user.accessedAt,
      $createdAt: user.$createdAt,
      $updatedAt: user.$updatedAt,
    }));

    return { total: res.total, items };
  } catch (error) {
    return {
      total: 0,
      items: [],
      error: getErrorMessage(error),
    };
  }
}

async function fetchClerkUsersOverview(
  limit: number
): Promise<{ total: number; items: OverviewClerkUser[]; error?: string }> {
  const secretKey = process.env.CLERK_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      total: 0,
      items: [],
      error: "CLERK_SECRET_KEY is not configured on the server.",
    };
  }

  try {
    const clerk = createClerkClient({ secretKey });
    const res = await clerk.users.getUserList({
      limit,
      orderBy: "-created_at",
    });

    const items: OverviewClerkUser[] = res.data.map((user) => {
      const primary = user.emailAddresses.find(
        (e) => e.id === user.primaryEmailAddressId
      );

      return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        primaryEmail:
          primary?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? null,
        emailAddresses: user.emailAddresses.map((e) => ({
          email: e.emailAddress,
          verified: e.verification?.status === "verified",
        })),
        imageUrl: user.imageUrl,
        createdAt: user.createdAt,
        lastSignInAt: user.lastSignInAt,
        banned: user.banned,
        locked: user.locked,
      };
    });

    return {
      total: res.totalCount ?? items.length,
      items,
    };
  } catch (error) {
    return {
      total: 0,
      items: [],
      error: getErrorMessage(error),
    };
  }
}

export async function buildTeamOverview(
  viewerEmail: string,
  limitPerResource = 50
): Promise<TeamOverviewResponse> {
  const clampedLimit = Math.min(Math.max(Math.trunc(limitPerResource), 1), 100);
  const appwriteSetup = getAppwriteServerClient();

  const [databasesRes, storageRes, appwriteUsersRes, clerkUsersRes] =
    await Promise.all([
      appwriteSetup.client
        ? fetchDatabasesOverview(appwriteSetup.client, clampedLimit)
        : Promise.resolve({ items: [], error: appwriteSetup.error }),
      appwriteSetup.client
        ? fetchStorageOverview(appwriteSetup.client, clampedLimit)
        : Promise.resolve({ items: [], error: appwriteSetup.error }),
      appwriteSetup.client
        ? fetchAppwriteUsersOverview(appwriteSetup.client, clampedLimit)
        : Promise.resolve({ total: 0, items: [], error: appwriteSetup.error }),
      fetchClerkUsersOverview(clampedLimit),
    ]);

  const totalCollections = databasesRes.items.reduce(
    (sum, db) => sum + db.collections.length,
    0
  );
  const totalDocuments = databasesRes.items.reduce(
    (sum, db) =>
      sum +
      db.collections.reduce((colSum, col) => colSum + col.totalDocuments, 0),
    0
  );
  const totalFiles = storageRes.items.reduce(
    (sum, bucket) => sum + bucket.totalFiles,
    0
  );

  return {
    generatedAt: new Date().toISOString(),
    viewerEmail,
    endpoint: "/api/team-overview",
    limitPerResource: clampedLimit,
    configStatus: {
      appwriteEndpointConfigured: appwriteSetup.endpointConfigured,
      appwriteProjectIdConfigured: appwriteSetup.projectConfigured,
      appwriteApiKeyConfigured: appwriteSetup.apiKeyConfigured,
      clerkConfigured: Boolean(process.env.CLERK_SECRET_KEY?.trim()),
      configuredDatabaseId:
        process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim() || null,
      configuredStorageId:
        process.env.NEXT_PUBLIC_APPWRITE_STORAGE_ID?.trim() || null,
    },
    summary: {
      totalDatabases: databasesRes.items.length,
      totalCollections,
      totalDocuments,
      totalBuckets: storageRes.items.length,
      totalFiles,
      totalAppwriteUsers: appwriteUsersRes.total,
      totalClerkUsers: clerkUsersRes.total,
    },
    databases: databasesRes,
    storage: storageRes,
    appwriteUsers: appwriteUsersRes,
    clerkUsers: clerkUsersRes,
  };
}
