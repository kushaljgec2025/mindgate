import { Client, ID, Query, TablesDB } from "node-appwrite";
import type {
  ExamProfileRecord,
  StudentProfileBundle,
  StudentProfileInput,
  StudentRecord,
} from "./profile-schema";

export class ProfileServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "PROFILE_ERROR") {
    super(message);
    this.name = "ProfileServiceError";
    this.status = status;
    this.code = code;
  }
}

type AppwriteProfileContext = {
  tablesDB: TablesDB;
  databaseId: string;
  studentsTableId: string;
  examProfilesTableId: string;
};

function getProfileAppwriteContext(): AppwriteProfileContext {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_URL?.trim();
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim();
  const databaseId = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID?.trim();
  const apiKey = process.env.APPWRITE_API_KEY?.trim();

  if (!endpoint || !projectId || !databaseId || !apiKey) {
    throw new ProfileServiceError(
      "Appwrite server configuration is incomplete.",
      503,
      "APPWRITE_CONFIG_MISSING"
    );
  }

  const studentsTableId =
    process.env.APPWRITE_TABLE_STUDENTS?.trim() || "students";
  const examProfilesTableId =
    process.env.APPWRITE_TABLE_EXAM_PROFILES?.trim() || "exam_profiles";

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  return {
    tablesDB: new TablesDB(client),
    databaseId,
    studentsTableId,
    examProfilesTableId,
  };
}

function isConflictError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; type?: string };
  return (
    err.code === 409 ||
    err.type === "document_already_exists" ||
    err.type === "row_already_exists"
  );
}

function mapStudentRow(row: Record<string, unknown>): StudentRecord {
  return {
    $id: String(row.$id),
    userId: String(row.userId ?? ""),
    fullName: String(row.fullName ?? ""),
    mobileNumber: String(row.mobileNumber ?? ""),
    collegeName:
      typeof row.collegeName === "string" && row.collegeName.trim()
        ? row.collegeName
        : null,
    degree:
      typeof row.degree === "string" && row.degree.trim() ? row.degree : null,
    graduationYear:
      typeof row.graduationYear === "number" ? row.graduationYear : null,
    profileCompleted: Boolean(row.profileCompleted),
    $createdAt: String(row.$createdAt ?? ""),
    $updatedAt: String(row.$updatedAt ?? ""),
  };
}

function mapExamProfileRow(row: Record<string, unknown>): ExamProfileRecord {
  return {
    $id: String(row.$id),
    studentId: String(row.studentId ?? ""),
    examCode: String(row.examCode ?? "GATE"),
    streamCode: String(row.streamCode ?? "CSE"),
    preparationType: row.preparationType as ExamProfileRecord["preparationType"],
    targetYear: Number(row.targetYear ?? 2027),
    expectedRank:
      typeof row.expectedRank === "number" ? row.expectedRank : null,
    preparationStage:
      (row.preparationStage as ExamProfileRecord["preparationStage"]) ?? null,
    dailyStudyHours:
      (row.dailyStudyHours as ExamProfileRecord["dailyStudyHours"]) ?? null,
    isActive: row.isActive === undefined ? true : Boolean(row.isActive),
    $createdAt: String(row.$createdAt ?? ""),
    $updatedAt: String(row.$updatedAt ?? ""),
  };
}

async function findStudentRowByUserId(
  ctx: AppwriteProfileContext,
  userId: string
): Promise<StudentRecord | null> {
  const res = await ctx.tablesDB.listRows({
    databaseId: ctx.databaseId,
    tableId: ctx.studentsTableId,
    queries: [Query.equal("userId", userId), Query.limit(1)],
  });

  if (res.rows.length === 0) return null;
  return mapStudentRow(res.rows[0] as unknown as Record<string, unknown>);
}

async function listExamProfilesForStudent(
  ctx: AppwriteProfileContext,
  studentId: string
): Promise<ExamProfileRecord[]> {
  const res = await ctx.tablesDB.listRows({
    databaseId: ctx.databaseId,
    tableId: ctx.examProfilesTableId,
    queries: [Query.equal("studentId", studentId), Query.limit(20)],
  });

  return res.rows.map((row) =>
    mapExamProfileRow(row as unknown as Record<string, unknown>)
  );
}

export async function getProfileCompletion(userId: string): Promise<{
  exists: boolean;
  profileCompleted: boolean;
  studentId: string | null;
}> {
  const ctx = getProfileAppwriteContext();
  const student = await findStudentRowByUserId(ctx, userId);
  if (!student) {
    return { exists: false, profileCompleted: false, studentId: null };
  }
  return {
    exists: true,
    profileCompleted: Boolean(student.profileCompleted),
    studentId: student.$id,
  };
}

export async function getStudentProfile(
  userId: string
): Promise<StudentProfileBundle | null> {
  const ctx = getProfileAppwriteContext();
  const student = await findStudentRowByUserId(ctx, userId);
  if (!student) return null;

  const examProfiles = await listExamProfilesForStudent(ctx, student.$id);
  const activeProfile =
    examProfiles.find((ep) => ep.isActive) ?? examProfiles[0] ?? null;

  return {
    student,
    examProfile: activeProfile,
    examProfiles,
  };
}

export async function createStudentProfile(
  userId: string,
  input: StudentProfileInput
): Promise<StudentProfileBundle> {
  const ctx = getProfileAppwriteContext();

  const existing = await findStudentRowByUserId(ctx, userId);
  if (existing) {
    throw new ProfileServiceError(
      "Student profile already exists. Use profile edit to update it.",
      409,
      "PROFILE_ALREADY_EXISTS"
    );
  }

  let createdStudentRow: Record<string, unknown>;
  try {
    createdStudentRow = (await ctx.tablesDB.createRow({
      databaseId: ctx.databaseId,
      tableId: ctx.studentsTableId,
      rowId: ID.unique(),
      data: {
        userId,
        fullName: input.fullName,
        mobileNumber: input.mobileNumber,
        collegeName: input.collegeName,
        degree: input.degree,
        graduationYear: input.graduationYear,
        profileCompleted: true,
      },
    })) as unknown as Record<string, unknown>;
  } catch (err) {
    if (isConflictError(err)) {
      throw new ProfileServiceError(
        "Student profile already exists for this user.",
        409,
        "PROFILE_ALREADY_EXISTS"
      );
    }
    throw err;
  }

  const student = mapStudentRow(createdStudentRow);

  try {
    const createdExamRow = (await ctx.tablesDB.createRow({
      databaseId: ctx.databaseId,
      tableId: ctx.examProfilesTableId,
      rowId: ID.unique(),
      data: {
        studentId: student.$id,
        examCode: input.examCode,
        streamCode: input.streamCode,
        preparationType: input.preparationType,
        targetYear: input.targetYear,
        expectedRank: input.expectedRank,
        preparationStage: input.preparationStage,
        dailyStudyHours: input.dailyStudyHours,
        isActive: true,
      },
    })) as unknown as Record<string, unknown>;

    const examProfile = mapExamProfileRow(createdExamRow);
    return {
      student,
      examProfile,
      examProfiles: [examProfile],
    };
  } catch (examErr) {
    // Roll back the student record if creating the initial exam profile failed
    await ctx.tablesDB
      .deleteRow({
        databaseId: ctx.databaseId,
        tableId: ctx.studentsTableId,
        rowId: student.$id,
      })
      .catch(() => undefined);

    if (isConflictError(examErr)) {
      throw new ProfileServiceError(
        `An active ${input.examCode} ${input.streamCode} exam profile already exists.`,
        409,
        "EXAM_PROFILE_ALREADY_EXISTS"
      );
    }
    throw examErr;
  }
}

export async function updateStudentProfile(
  userId: string,
  input: StudentProfileInput
): Promise<StudentProfileBundle> {
  const ctx = getProfileAppwriteContext();
  const existingStudent = await findStudentRowByUserId(ctx, userId);

  if (!existingStudent) {
    throw new ProfileServiceError(
      "Student profile not found. Complete onboarding first.",
      404,
      "PROFILE_NOT_FOUND"
    );
  }

  const updatedStudentRow = (await ctx.tablesDB.updateRow({
    databaseId: ctx.databaseId,
    tableId: ctx.studentsTableId,
    rowId: existingStudent.$id,
    data: {
      fullName: input.fullName,
      mobileNumber: input.mobileNumber,
      collegeName: input.collegeName,
      degree: input.degree,
      graduationYear: input.graduationYear,
      profileCompleted: true,
    },
  })) as unknown as Record<string, unknown>;

  const student = mapStudentRow(updatedStudentRow);
  const existingExamProfiles = await listExamProfilesForStudent(
    ctx,
    student.$id
  );
  const matchingExam = existingExamProfiles.find(
    (ep) =>
      ep.examCode === input.examCode && ep.streamCode === input.streamCode
  );

  let updatedExamProfile: ExamProfileRecord;
  if (matchingExam) {
    const row = (await ctx.tablesDB.updateRow({
      databaseId: ctx.databaseId,
      tableId: ctx.examProfilesTableId,
      rowId: matchingExam.$id,
      data: {
        preparationType: input.preparationType,
        targetYear: input.targetYear,
        expectedRank: input.expectedRank,
        preparationStage: input.preparationStage,
        dailyStudyHours: input.dailyStudyHours,
        isActive: true,
      },
    })) as unknown as Record<string, unknown>;
    updatedExamProfile = mapExamProfileRow(row);
  } else {
    const row = (await ctx.tablesDB.createRow({
      databaseId: ctx.databaseId,
      tableId: ctx.examProfilesTableId,
      rowId: ID.unique(),
      data: {
        studentId: student.$id,
        examCode: input.examCode,
        streamCode: input.streamCode,
        preparationType: input.preparationType,
        targetYear: input.targetYear,
        expectedRank: input.expectedRank,
        preparationStage: input.preparationStage,
        dailyStudyHours: input.dailyStudyHours,
        isActive: true,
      },
    })) as unknown as Record<string, unknown>;
    updatedExamProfile = mapExamProfileRow(row);
  }

  const allProfiles = await listExamProfilesForStudent(ctx, student.$id);
  return {
    student,
    examProfile: updatedExamProfile,
    examProfiles: allProfiles,
  };
}
