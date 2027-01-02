import type {
  CreateTestAttemptInput,
  TestAttemptQuestion,
  TestAttemptRecord,
} from "./test-attempts";

export type LocalTestAttemptEntry = {
  record: TestAttemptRecord;
  synced: boolean;
};

function getStorageKey(userId: string): string {
  return `mindgate_test_attempts_${userId}`;
}

export function buildLocalTestAttemptRecord(
  userId: string,
  input: CreateTestAttemptInput
): TestAttemptRecord {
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

  const localId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `local_${crypto.randomUUID()}`
      : `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return {
    id: localId,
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
}

/**
 * Removes sensitive answer keys (`correct` and `explanation`) and question
 * payloads from local cache entries that have already been synced to Appwrite.
 *
 * Synced records are fetched fresh from the authenticated `/api/test-attempts`
 * endpoint on `/past-tests` and `/dashboard`, while unsynced offline entries
 * (`synced: false`) remain untouched so they can be retried without data loss.
 */
function sanitizeSyncedAttemptRecord(
  record: TestAttemptRecord
): TestAttemptRecord {
  return {
    ...record,
    questions: [],
  };
}

export function readLocalTestEntries(userId: string): LocalTestAttemptEntry[] {
  if (typeof window === "undefined" || !userId) return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Scrub legacy synced entries that may still hold `correct`/`explanation`
    let didScrub = false;
    const cleaned = (parsed as LocalTestAttemptEntry[]).map((entry) => {
      if (
        entry &&
        entry.synced &&
        entry.record &&
        Array.isArray(entry.record.questions) &&
        entry.record.questions.length > 0
      ) {
        didScrub = true;
        return {
          ...entry,
          record: sanitizeSyncedAttemptRecord(entry.record),
        };
      }
      return entry;
    });

    if (didScrub) {
      writeLocalTestEntries(userId, cleaned);
    }

    return cleaned;
  } catch {
    return [];
  }
}

function writeLocalTestEntries(
  userId: string,
  entries: LocalTestAttemptEntry[]
): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLocalTestAttempt(
  userId: string,
  record: TestAttemptRecord,
  synced = false
): void {
  if (!userId) return;
  const entries = readLocalTestEntries(userId).filter(
    (e) => e.record.id !== record.id
  );
  const safeRecord = synced ? sanitizeSyncedAttemptRecord(record) : record;
  entries.unshift({ record: safeRecord, synced });
  writeLocalTestEntries(userId, entries.slice(0, 50));
}

export function markLocalTestAttemptSynced(
  userId: string,
  localId: string,
  remoteRecord: TestAttemptRecord
): void {
  if (!userId) return;
  const entries = readLocalTestEntries(userId).filter(
    (e) => e.record.id !== localId && e.record.id !== remoteRecord.id
  );
  entries.unshift({
    record: sanitizeSyncedAttemptRecord(remoteRecord),
    synced: true,
  });
  writeLocalTestEntries(userId, entries.slice(0, 50));
}

export async function syncPendingLocalAttempts(userId: string): Promise<void> {
  if (typeof window === "undefined" || !userId) return;
  const entries = readLocalTestEntries(userId);
  const pending = entries.filter((e) => !e.synced);
  if (pending.length === 0) return;

  for (const entry of pending) {
    try {
      const res = await fetch("/api/test-attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stream: entry.record.stream,
          difficulty: entry.record.difficulty,
          topics: entry.record.topics,
          questions: entry.record.questions,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { attempt?: TestAttemptRecord };
        if (data.attempt) {
          markLocalTestAttemptSynced(userId, entry.record.id, data.attempt);
        }
      }
    } catch {
      // Will retry on next load
    }
  }
}

export function mergeRemoteAndLocalAttempts(
  remoteAttempts: TestAttemptRecord[],
  userId: string
): TestAttemptRecord[] {
  const localEntries = readLocalTestEntries(userId);
  const remoteIds = new Set(remoteAttempts.map((a) => a.id));

  const unsyncedLocal = localEntries
    .filter((e) => !e.synced && !remoteIds.has(e.record.id))
    .map((e) => e.record);

  const merged = [...remoteAttempts, ...unsyncedLocal];
  return merged.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
