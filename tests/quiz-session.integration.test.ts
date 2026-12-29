import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  __resetSessionTrackingForTests,
  attachQuestionIds,
  computeQuestionFingerprint,
  createQuizSessionToken,
  getUserAnsweredFingerprints,
  isSessionAlreadySubmitted,
  markSessionSubmitted,
  recordUserAnsweredFingerprints,
  verifyQuizSessionToken,
} from "../src/lib/quiz-sessions.ts";
import {
  computeAccuracyLeaderboard,
  computeMindGateLeaderboard,
  evaluateQuizSubmission,
  type StudentPerformanceInput,
} from "../src/lib/ranking.ts";

const TEST_SECRET = "test-signing-secret-for-dual-ranking-integration";

describe("End-to-end quiz submission to dual-leaderboard integration", () => {
  beforeEach(() => {
    __resetSessionTrackingForTests();
  });

  it("binds difficulty inside the signed server token and blocks tampering, replay, and expiration", () => {
    const { verifiableQuestions } = attachQuestionIds([
      {
        id: 1,
        question: "What is the time complexity of Heap Sort?",
        options: ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"],
        correct: 1,
        explanation: "Always O(n log n).",
        topic: "Algorithms",
        difficulty: "Hard",
      },
    ]);

    assert.equal(verifiableQuestions[0].difficulty, "Hard");

    const nowMs = Date.now();
    const { sessionToken, expiresAt } = createQuizSessionToken(
      "alice",
      verifiableQuestions,
      { secret: TEST_SECRET, nowMs, ttlMs: 60_000 }
    );

    const valid = verifyQuizSessionToken(sessionToken, "alice", {
      secret: TEST_SECRET,
      nowMs: nowMs + 1000,
    });
    assert.equal(valid.ok, true);
    if (!valid.ok) return;
    assert.equal(valid.payload.questions[0].difficulty, "Hard");

    // Cross-user rejected
    const wrongUser = verifyQuizSessionToken(sessionToken, "bob", {
      secret: TEST_SECRET,
      nowMs: nowMs + 1000,
    });
    assert.equal(wrongUser.ok, false);

    // Tampering difficulty inside token breaks HMAC signature
    const [, sig] = sessionToken.split(".");
    const tampered = Buffer.from(
      JSON.stringify({
        ...valid.payload,
        questions: [{ ...valid.payload.questions[0], difficulty: "Easy" }],
      }),
      "utf8"
    ).toString("base64url");
    assert.equal(
      verifyQuizSessionToken(`${tampered}.${sig}`, "alice", {
        secret: TEST_SECRET,
        nowMs: nowMs + 1000,
      }).ok,
      false
    );

    // Expired token rejected
    assert.equal(
      verifyQuizSessionToken(sessionToken, "alice", {
        secret: TEST_SECRET,
        nowMs: expiresAt + 1,
      }).ok,
      false
    );
  });

  it("(9 & 12) blocks duplicates across sessions and updates both independent leaderboards after valid submissions", () => {
    // Store simulating DB records
    const db = new Map<string, StudentPerformanceInput>();
    const applySubmission = (
      userId: string,
      displayName: string,
      evalRes: ReturnType<typeof evaluateQuizSubmission>
    ) => {
      const prev = db.get(userId) ?? {
        userId,
        displayName,
        totalCorrect: 0,
        totalValidAttempts: 0,
        easyCorrect: 0,
        easyAttempts: 0,
        mediumCorrect: 0,
        mediumAttempts: 0,
        hardCorrect: 0,
        hardAttempts: 0,
      };
      db.set(userId, {
        ...prev,
        totalCorrect: prev.totalCorrect + evalRes.validCorrect,
        totalValidAttempts: prev.totalValidAttempts + evalRes.validAttempts,
        easyCorrect: (prev.easyCorrect ?? 0) + evalRes.byDifficulty.Easy.correct,
        easyAttempts: (prev.easyAttempts ?? 0) + evalRes.byDifficulty.Easy.attempted,
        mediumCorrect: (prev.mediumCorrect ?? 0) + evalRes.byDifficulty.Medium.correct,
        mediumAttempts: (prev.mediumAttempts ?? 0) + evalRes.byDifficulty.Medium.attempted,
        hardCorrect: (prev.hardCorrect ?? 0) + evalRes.byDifficulty.Hard.correct,
        hardAttempts: (prev.hardAttempts ?? 0) + evalRes.byDifficulty.Hard.attempted,
      });
    };

    const qEasy = {
      id: 1,
      question: "What does ACID stand for?",
      options: ["Atomicity, Consistency, Isolation, Durability", "A", "B", "C"],
      correct: 0,
      explanation: "ACID",
      topic: "DBMS",
      difficulty: "Easy" as const,
    };
    const qMedium = {
      id: 2,
      question: "OSI layer for routing?",
      options: ["Physical", "Data Link", "Network", "Transport"],
      correct: 2,
      explanation: "Network layer",
      topic: "CN",
      difficulty: "Medium" as const,
    };
    const qHard = {
      id: 3,
      question: "Turing machines recognize which languages?",
      options: ["Regular", "Context-Free", "Recursively Enumerable", "Finite"],
      correct: 2,
      explanation: "RE languages",
      topic: "TOC",
      difficulty: "Hard" as const,
    };

    // Fingerprint ignores difficulty label
    assert.equal(
      computeQuestionFingerprint(qEasy.question, qEasy.options),
      computeQuestionFingerprint("  what does acid stand for? ", qEasy.options)
    );

    // Student A submits 2 valid Easy/Medium questions -> ranked on Accuracy, UNQUALIFIED on MindGate
    const sessA1 = attachQuestionIds([qEasy, qMedium]);
    const tokA1 = createQuizSessionToken("alice", sessA1.verifiableQuestions, {
      secret: TEST_SECRET,
    });
    const verA1 = verifyQuizSessionToken(tokA1.sessionToken, "alice", {
      secret: TEST_SECRET,
    });
    assert.equal(verA1.ok, true);
    if (!verA1.ok) return;

    const evalA1 = evaluateQuizSubmission(
      verA1.payload.questions,
      [
        { questionId: sessA1.questions[0].questionId, selectedIndex: 0 }, // Easy correct
        { questionId: sessA1.questions[1].questionId, selectedIndex: 2 }, // Medium correct
      ],
      getUserAnsweredFingerprints("alice")
    );
    markSessionSubmitted(verA1.payload.sessionId, verA1.payload.expiresAt);
    recordUserAnsweredFingerprints("alice", evalA1.acceptedFingerprints);
    applySubmission("alice", "Alice", evalA1);

    assert.equal(isSessionAlreadySubmitted(verA1.payload.sessionId), true);

    let accBoard = computeAccuracyLeaderboard(Array.from(db.values()));
    let mgBoard = computeMindGateLeaderboard(Array.from(db.values()));
    assert.equal(accBoard.entries.length, 1);
    assert.equal(accBoard.entries[0].rank, 1);
    assert.equal(mgBoard.qualified.length, 0);
    assert.equal(mgBoard.unqualified.length, 1);

    // Re-submitting duplicate Easy question in new session does NOT qualify Alice!
    const sessA2 = attachQuestionIds([qEasy]);
    const evalADup = evaluateQuizSubmission(
      sessA2.verifiableQuestions,
      [{ questionId: sessA2.questions[0].questionId, selectedIndex: 0 }],
      getUserAnsweredFingerprints("alice")
    );
    assert.equal(evalADup.validAttempts, 0);
    assert.equal(evalADup.ignoredDuplicates, 1);

    // Alice answers a NEW Hard question -> 3rd valid attempt AUTO-QUALIFIES her on MindGate!
    const sessA3 = attachQuestionIds([qHard]);
    const evalA3 = evaluateQuizSubmission(
      sessA3.verifiableQuestions,
      [{ questionId: sessA3.questions[0].questionId, selectedIndex: 2 }],
      getUserAnsweredFingerprints("alice")
    );
    recordUserAnsweredFingerprints("alice", evalA3.acceptedFingerprints);
    applySubmission("alice", "Alice", evalA3);

    // Bob answers 3 Easy questions (100% accuracy, 0 Medium, 0 Hard)
    const bobQs = attachQuestionIds([
      qEasy,
      { ...qEasy, id: 4, question: "Stack follows?", options: ["LIFO", "FIFO", "Random", "None"], correct: 0 },
      { ...qEasy, id: 5, question: "Queue follows?", options: ["LIFO", "FIFO", "Random", "None"], correct: 1 },
    ]);
    const evalB = evaluateQuizSubmission(
      bobQs.verifiableQuestions,
      bobQs.questions.map((q) => ({ questionId: q.questionId, selectedIndex: q.correct })),
      getUserAnsweredFingerprints("bob")
    );
    applySubmission("bob", "Bob", evalB);

    // Compare BOTH leaderboards:
    accBoard = computeAccuracyLeaderboard(Array.from(db.values()));
    mgBoard = computeMindGateLeaderboard(Array.from(db.values()));

    // Accuracy-Based: Alice (3/3 = 100%) and Bob (3/3 = 100%) TIED at Rank #1!
    assert.equal(accBoard.allByUserId["alice"].rank, 1);
    assert.equal(accBoard.allByUserId["bob"].rank, 1);

    // MindGate: Alice (all 3 difficulties 100%) strictly beats Bob (Easy-only 100%)!
    assert.equal(mgBoard.qualified.length, 2);
    assert.equal(mgBoard.qualified[0].userId, "alice");
    assert.equal(mgBoard.qualified[0].mindGateRank, 1);
    assert.equal(mgBoard.qualified[1].userId, "bob");
    assert.equal(mgBoard.qualified[1].mindGateRank, 2);
    assert.ok(
      (mgBoard.qualified[0].mindGateScore ?? 0) >
        (mgBoard.qualified[1].mindGateScore ?? 0)
    );
  });
});
