import conf from "@/conf/config";
import { Client, Databases, Account, Storage, ID } from "appwrite";

let appwriteClient: Client | null = null;
let databases: Databases | null = null;
let account: Account | null = null;
let storage: Storage | null = null;

if (conf.appwriteUrl && conf.appwriteProjectId) {
  appwriteClient = new Client();
  appwriteClient
    .setEndpoint(conf.appwriteUrl)
    .setProject(conf.appwriteProjectId);

  databases = new Databases(appwriteClient);
  account = new Account(appwriteClient);
  storage = new Storage(appwriteClient);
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

// Use types so it doesn't break if used before initialization
export type UserStats = {
  userid: string;
  question_attempted: number;
  question_corrected: number;
  test_attempted: number;
  global_rank: number;
};

export class AppwriteService {
  private ensureDatabaseConfig() {
    if (!databases) {
      throw new Error(
        "Appwrite client not initialized. Check NEXT_PUBLIC_APPWRITE_URL and NEXT_PUBLIC_APPWRITE_PROJECT_ID."
      );
    }
    if (!conf.appwriteDatabaseId || !conf.appwriteCollectionUserStats) {
      throw new Error(
        "Missing NEXT_PUBLIC_APPWRITE_DATABASE_ID or NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS."
      );
    }
  }

  /**
   * Standard update-or-create (avoids experimental `upsertDocument`
   * which can trigger AppwriteException on some Appwrite Cloud versions).
   */
  async createUserStats(stats: UserStats) {
    this.ensureDatabaseConfig();
    const payload = {
      userid: stats.userid,
      question_attempted: stats.question_attempted,
      question_corrected: stats.question_corrected,
      test_attempted: stats.test_attempted,
      global_rank: stats.global_rank,
    };

    try {
      return await databases!.updateDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionUserStats,
        stats.userid,
        payload
      );
    } catch (error) {
      if (isNotFoundError(error)) {
        return await databases!.createDocument(
          conf.appwriteDatabaseId,
          conf.appwriteCollectionUserStats,
          stats.userid,
          payload
        );
      }
      throw error;
    }
  }

  async getUserStats(userId: string) {
    this.ensureDatabaseConfig();
    try {
      return await databases!.getDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionUserStats,
        userId
      );
    } catch (error) {
      // Returning null for new users prevents noisy 404 AppwriteExceptions
      if (isNotFoundError(error)) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Upload a diagram image (JPEG/PNG/WebP/SVG) to the configured Appwrite
   * Storage bucket and return both its file ID and view URL.
   */
  async uploadDiagramImage(file: File) {
    if (!storage) throw new Error("Appwrite storage not initialized");
    if (!conf.appwriteBucketDiagrams) {
      throw new Error(
        "Missing NEXT_PUBLIC_APPWRITE_BUCKET_DIAGRAMS environment variable"
      );
    }

    const uploaded = await storage.createFile(
      conf.appwriteBucketDiagrams,
      ID.unique(),
      file
    );

    return {
      fileId: uploaded.$id,
      url: String(storage.getFileView(conf.appwriteBucketDiagrams, uploaded.$id)),
    };
  }

  /**
   * Build the public/view URL for an already-uploaded diagram image.
   */
  getDiagramImageUrl(fileId: string) {
    if (!storage || !conf.appwriteBucketDiagrams) return "";
    return String(storage.getFileView(conf.appwriteBucketDiagrams, fileId));
  }

  /**
   * Save an AI-generated SVG back to a saved question document so future
   * students receive it immediately with zero generation delay.
   */
  async saveQuestionDiagram(questionId: string, diagramSvg: string) {
    if (!databases) throw new Error("Appwrite client not initialized");
    if (!conf.appwriteCollectionQuestions) {
      throw new Error(
        "Missing NEXT_PUBLIC_APPWRITE_COLLECTION_QUESTIONS environment variable"
      );
    }

    return await databases.updateDocument(
      conf.appwriteDatabaseId,
      conf.appwriteCollectionQuestions,
      questionId,
      { diagramSvg }
    );
  }
}

const appwriteServices = new AppwriteService();
export default appwriteServices;
