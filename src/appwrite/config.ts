import conf from "@/conf/config";
import { Client, Databases, Account, Storage, ID } from "appwrite";

let appwriteClient: Client;
let databases: Databases;
let account: Account;
let storage: Storage;

appwriteClient = new Client();
appwriteClient.setEndpoint(conf.appwriteUrl).setProject(conf.appwriteProjectId);

databases = new Databases(appwriteClient);
account = new Account(appwriteClient);
storage = new Storage(appwriteClient);

// Use types so it doesn't break if used before initialization
type UserStats = {
  userid: string;
  question_attempted: number;
  question_corrected: number;
  test_attempted: number;
  global_rank: number;
};

export class AppwriteService {
  async createUserStats(stats: UserStats) {
    if (!databases) throw new Error("Appwrite client not initialized");
    return await databases.upsertDocument(
      conf.appwriteDatabaseId,
      conf.appwriteCollectionUserStats,
      stats.userid,
      { ...stats }
    );
  }

  async getUserStats(userId: string) {
    if (!databases) throw new Error("Appwrite client not initialized");
    return await databases.getDocument(
      conf.appwriteDatabaseId,
      conf.appwriteCollectionUserStats,
      userId
    );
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
