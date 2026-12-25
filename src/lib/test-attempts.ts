import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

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

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "test-attempts.json");

async function readAllAttempts(): Promise<TestAttemptRecord[]> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return [];
    }
    throw error;
  }
}

async function writeAllAttempts(attempts: TestAttemptRecord[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_FILE, JSON.stringify(attempts, null, 2), "utf-8");
}

export async function getTestAttemptsForUser(
  userId: string
): Promise<TestAttemptRecord[]> {
  const all = await readAllAttempts();
  return all
    .filter((attempt) => attempt.userId === userId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export async function saveTestAttemptForUser(
  userId: string,
  input: CreateTestAttemptInput
): Promise<TestAttemptRecord> {
  const normalizedQuestions: TestAttemptQuestion[] = input.questions.map(
    (q) => {
      const selectedAnswer =
        typeof q.selectedAnswer === "number" && Number.isInteger(q.selectedAnswer)
          ? q.selectedAnswer
          : null;
      const isCorrect =
        selectedAnswer !== null && selectedAnswer === q.correct;

      return {
        question: String(q.question || ""),
        options: Array.isArray(q.options) ? q.options.map(String) : [],
        correct: Number(q.correct),
        selectedAnswer,
        isCorrect,
        explanation: String(q.explanation || ""),
        topic: String(q.topic || "General"),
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

  const record: TestAttemptRecord = {
    id: crypto.randomUUID(),
    userId,
    createdAt: new Date().toISOString(),
    stream: input.stream?.trim() || "General",
    difficulty: input.difficulty?.trim() || "Mixed",
    topics,
    totalQuestions,
    attemptedCount,
    correctCount,
    accuracy,
    questions: normalizedQuestions,
  };

  const all = await readAllAttempts();
  all.push(record);
  await writeAllAttempts(all);

  return record;
}
