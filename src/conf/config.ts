const conf = {
  appwriteUrl: (process.env.NEXT_PUBLIC_APPWRITE_URL || "").trim(),
  appwriteProjectId: (process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "").trim(),
  appwriteDatabaseId: (process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || "").trim(),
  appwriteCollectionUserStats: (
    process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS || ""
  ).trim(),
  appwriteCollectionUserDetails: (
    process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USER_DETAILS || ""
  ).trim(),
  // Optional: used for pre-uploaded PYQ diagram images & saved question bank
  appwriteCollectionQuestions: (
    process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_QUESTIONS || ""
  ).trim(),
  appwriteCollectionTestDetails: (
    process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS || ""
  ).trim(),
  appwriteBucketDiagrams: (
    process.env.NEXT_PUBLIC_APPWRITE_BUCKET_DIAGRAMS ||
    process.env.NEXT_PUBLIC_APPWRITE_STORAGE_ID ||
    ""
  ).trim(),
};

export default conf;
