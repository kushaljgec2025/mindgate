export interface OverviewAttribute {
  key: string;
  type: string;
  required: boolean;
  array?: boolean;
  status?: string;
}

export interface OverviewCollection {
  $id: string;
  name: string;
  enabled: boolean;
  documentSecurity: boolean;
  $createdAt: string;
  $updatedAt: string;
  attributes: OverviewAttribute[];
  totalDocuments: number;
  documents: Record<string, unknown>[];
  error?: string;
}

export interface OverviewDatabase {
  $id: string;
  name: string;
  enabled: boolean;
  $createdAt: string;
  $updatedAt: string;
  totalCollections: number;
  collections: OverviewCollection[];
  error?: string;
}

export interface OverviewStorageFile {
  $id: string;
  bucketId: string;
  name: string;
  mimeType: string;
  sizeOriginal: number;
  $createdAt: string;
  $updatedAt: string;
}

export interface OverviewBucket {
  $id: string;
  name: string;
  enabled: boolean;
  fileSecurity: boolean;
  maximumFileSize: number;
  allowedFileExtensions: string[];
  $createdAt: string;
  $updatedAt: string;
  totalFiles: number;
  files: OverviewStorageFile[];
  error?: string;
}

export interface OverviewAppwriteUser {
  $id: string;
  name: string;
  email: string;
  phone: string;
  status: boolean;
  emailVerification: boolean;
  phoneVerification: boolean;
  labels: string[];
  registration: string;
  accessedAt: string;
  $createdAt: string;
  $updatedAt: string;
}

export interface OverviewClerkUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  primaryEmail: string | null;
  emailAddresses: { email: string; verified: boolean }[];
  imageUrl: string;
  createdAt: number;
  lastSignInAt: number | null;
  banned: boolean;
  locked: boolean;
}

export interface OverviewSummary {
  totalDatabases: number;
  totalCollections: number;
  totalDocuments: number;
  totalBuckets: number;
  totalFiles: number;
  totalAppwriteUsers: number;
  totalClerkUsers: number;
}

export interface TeamOverviewResponse {
  generatedAt: string;
  viewerEmail: string;
  endpoint: string;
  limitPerResource: number;
  configStatus: {
    appwriteEndpointConfigured: boolean;
    appwriteProjectIdConfigured: boolean;
    appwriteApiKeyConfigured: boolean;
    clerkConfigured: boolean;
    configuredDatabaseId: string | null;
    configuredStorageId: string | null;
  };
  summary: OverviewSummary;
  databases: {
    items: OverviewDatabase[];
    error?: string;
  };
  storage: {
    items: OverviewBucket[];
    error?: string;
  };
  appwriteUsers: {
    total: number;
    items: OverviewAppwriteUser[];
    error?: string;
  };
  clerkUsers: {
    total: number;
    items: OverviewClerkUser[];
    error?: string;
  };
}
