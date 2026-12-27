import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildMindGateStanding,
  calculateAccuracy,
  calculateMindGateScore,
  calculateVolumeFactor,
  compareAccuracyExact,
  computeAccuracyLeaderboard,
  computeMindGateLeaderboard,
  DEFAULT_MINDGATE_CONFIG,
  DEFAULT_MINDGATE_MIN_VALID_ATTEMPTS,
  evaluateQuizSubmission,
  formatAccuracy,
  parsePositiveIntConfig,
} from "../src/lib/ranking.ts";

describe("System 1: Accuracy-Based Ranking System", () => {
  it("(1) ranks students with just 1 valid attempt and excludes 0-attempt students", () => {
    const board = computeAccuracyLeaderboard([
      { userId: "one-correct", displayName: "One", totalCorrect: 1, totalValidAttempts: 1 },
      { userId: "one-wrong", displayName: "Wrong", totalCorrect: 0, totalValidAttempts: 1 },
      { userId: "zero-user", displayName: "Zero", totalCorrect: 0, totalValidAttempts: 0 },
    ]);

    assert.equal(board.entries.length, 2);
    assert.equal(board.entries[0].userId, "one-correct");
    assert.equal(board.entries[0].rank, 1);
    assert.equal(board.entries[0].accuracy, 100);
    assert.equal(board.entries[1].userId, "one-wrong");
    assert.equal(board.entries[1].rank, 2);
    assert.equal(board.entries[1].accuracy, 0);

    // Zero attempts excluded from leaderboard and never receives 100% accuracy (10)
    assert.equal(board.allByUserId["zero-user"].rank, null);
    assert.equal(board.allByUserId["zero-user"].accuracy, null);
    assert.equal(board.allByUserId["zero-user"].formattedAccuracy, "N/A");
  });

  it("(4) is completely unaffected by Easy, Medium, or Hard difficulty", () => {
    const board = computeAccuracyLeaderboard([
      {
        userId: "easy-only",
        totalCorrect: 8,
        totalValidAttempts: 10,
        easyCorrect: 8,
        easyAttempts: 10,
      },
      {
        userId: "hard-only",
        totalCorrect: 8,
        totalValidAttempts: 10,
        hardCorrect: 8,
        hardAttempts: 10,
      },
      {
        userId: "medium-only",
        totalCorrect: 8,
        totalValidAttempts: 10,
        mediumCorrect: 8,
        mediumAttempts: 10,
      },
    ]);

    // All three have identical 80% accuracy and share Rank #1
    assert.deepEqual(
      board.entries.map((e) => e.rank),
      [1, 1, 1]
    );
    assert.deepEqual(
      board.entries.map((e) => e.accuracy),
      [80, 80, 80]
    );
  });

  it("(6) uses standard competition ranking (1, 1, 3) for equal accuracy regardless of attempts", () => {
    const board = computeAccuracyLeaderboard([
      { userId: "student-a", totalCorrect: 90, totalValidAttempts: 100 }, // 90%
      { userId: "student-b", totalCorrect: 45, totalValidAttempts: 50 },  // 90%
      { userId: "student-c", totalCorrect: 80, totalValidAttempts: 100 }, // 80%
    ]);

    assert.equal(board.entries[0].rank, 1);
    assert.equal(board.entries[1].rank, 1);
    assert.equal(board.entries[2].rank, 3);
    assert.equal(board.entries[0].accuracy, 90);
    assert.equal(board.entries[1].accuracy, 90);
    assert.equal(board.entries[2].accuracy, 80);
  });

  it("(10) avoids division-by-zero, integer division, and display-rounding bugs", () => {
    assert.equal(calculateAccuracy(0, 0), null);
    assert.equal(formatAccuracy(calculateAccuracy(0, 0)), "N/A");
    assert.equal(calculateAccuracy(1, 2), 50);
    assert.equal(calculateAccuracy(11, 10), null);
    assert.equal(calculateAccuracy(-1, 10), null);

    // 2/3 and 6667/10000 both display as 66.67%, yet exact comparison separates them
    assert.equal(formatAccuracy(calculateAccuracy(2, 3)), "66.67%");
    assert.equal(formatAccuracy(calculateAccuracy(6667, 10000)), "66.67%");
    assert.equal(compareAccuracyExact(6667, 10000, 2, 3), -1);

    const board = computeAccuracyLeaderboard([
      { userId: "two-thirds", totalCorrect: 2, totalValidAttempts: 3 },
      { userId: "slightly-above", totalCorrect: 6667, totalValidAttempts: 10000 },
    ]);
    assert.equal(board.entries[0].userId, "slightly-above");
    assert.equal(board.entries[0].rank, 1);
    assert.equal(board.entries[1].userId, "two-thirds");
    assert.equal(board.entries[1].rank, 2);
  });
});

describe("System 2: MindGate Ranking System", () => {
  it("defaults qualification threshold to 3 and keeps it configurable", () => {
    assert.equal(DEFAULT_MINDGATE_MIN_VALID_ATTEMPTS, 3);
    assert.equal(DEFAULT_MINDGATE_CONFIG.minValidAttempts, 3);
    assert.equal(parsePositiveIntConfig("10", 3), 10);
    assert.equal(parsePositiveIntConfig("0", 3), 3);
    assert.equal(parsePositiveIntConfig("-5", 3), 3);
    assert.equal(parsePositiveIntConfig("invalid", 3), 3);
  });

  it("(2 & 3 & 13) keeps 2 attempts unqualified with personal stats, auto-qualifies at 3", () => {
    const board = computeMindGateLeaderboard([
      {
        userId: "two-attempts",
        totalCorrect: 2,
        totalValidAttempts: 2,
        easyCorrect: 2,
        easyAttempts: 2,
      },
      {
        userId: "three-attempts",
        totalCorrect: 2,
        totalValidAttempts: 3,
        easyCorrect: 1,
        easyAttempts: 1,
        mediumCorrect: 1,
        mediumAttempts: 1,
        hardCorrect: 0,
        hardAttempts: 1,
      },
    ]);

    assert.equal(board.qualified.length, 1);
    assert.equal(board.qualified[0].userId, "three-attempts");
    assert.equal(board.qualified[0].qualified, true);
    assert.equal(board.qualified[0].mindGateRank, 1);

    assert.equal(board.unqualified.length, 1);
    const unq = board.allByUserId["two-attempts"];
    assert.equal(unq.qualified, false);
    assert.equal(unq.mindGateRank, null);
    assert.equal(unq.attemptsRemaining, 1);
    // Personal statistics retained!
    assert.equal(unq.overall.accuracy, 100);
    assert.equal(unq.easy.accuracy, 100);
    assert.equal(unq.medium.formattedAccuracy, "N/A");
    assert.equal(unq.hard.formattedAccuracy, "N/A");
  });

  it("(5 & 7) rewards all three difficulty levels with Hard > Medium > Easy", () => {
    const easyOnly = calculateMindGateScore({
      userId: "e",
      totalCorrect: 30,
      totalValidAttempts: 30,
      easyCorrect: 30,
      easyAttempts: 30,
    });
    const mediumOnly = calculateMindGateScore({
      userId: "m",
      totalCorrect: 30,
      totalValidAttempts: 30,
      mediumCorrect: 30,
      mediumAttempts: 30,
    });
    const hardOnly = calculateMindGateScore({
      userId: "h",
      totalCorrect: 30,
      totalValidAttempts: 30,
      hardCorrect: 30,
      hardAttempts: 30,
    });
    const balanced = calculateMindGateScore({
      userId: "b",
      totalCorrect: 30,
      totalValidAttempts: 30,
      easyCorrect: 10,
      easyAttempts: 10,
      mediumCorrect: 10,
      mediumAttempts: 10,
      hardCorrect: 10,
      hardAttempts: 10,
    });

    assert.ok(easyOnly.mindGateScore !== null);
    assert.ok(mediumOnly.mindGateScore !== null);
    assert.ok(hardOnly.mindGateScore !== null);
    assert.ok(balanced.mindGateScore !== null);

    // Hard > Medium > Easy, and Balanced beats single-difficulty solvers
    assert.ok(balanced.mindGateScore > hardOnly.mindGateScore);
    assert.ok(hardOnly.mindGateScore > mediumOnly.mindGateScore);
    assert.ok(mediumOnly.mindGateScore > easyOnly.mindGateScore);

    // Verify exact weighted values match approved formula:
    // 0.25*1 + 0.10*1 + 0.20*1 + 0.30*1 + 0.15*(ln(31)/ln(101))
    const expectedBalanced = 85 + 15 * calculateVolumeFactor(30, 100);
    assert.ok(Math.abs(balanced.mindGateScore - expectedBalanced) < 1e-9);
  });

  it("(8) handles missing difficulty categories fairly (zero weight + N/A display)", () => {
    const partial = buildMindGateStanding({
      userId: "partial",
      totalCorrect: 10,
      totalValidAttempts: 10,
      easyCorrect: 10,
      easyAttempts: 10,
    });

    assert.equal(partial.easy.formattedAccuracy, "100.00%");
    assert.equal(partial.medium.formattedAccuracy, "N/A");
    assert.equal(partial.hard.formattedAccuracy, "N/A");
    assert.equal(partial.scoreBreakdown.mediumPoints, 0);
    assert.equal(partial.scoreBreakdown.hardPoints, 0);

    // Optional configurable strategy "renormalize" also works cleanly
    const renormalized = calculateMindGateScore(
      {
        userId: "partial",
        totalCorrect: 10,
        totalValidAttempts: 10,
        easyCorrect: 10,
        easyAttempts: 10,
      },
      { missingDifficultyStrategy: "renormalize" }
    );
    assert.ok((renormalized.mindGateScore ?? 0) > (partial.mindGateScore ?? 0));
  });

  it("caps logarithmic volume factor at volumeCap so grinding cannot break rankings", () => {
    assert.equal(calculateVolumeFactor(0, 100), 0);
    assert.ok(calculateVolumeFactor(3, 100) < calculateVolumeFactor(30, 100));
    assert.equal(calculateVolumeFactor(100, 100), 1);
    assert.equal(calculateVolumeFactor(1000, 100), 1);

    // 1000/1000 Easy-only still loses to 30/30 Balanced solver!
    const board = computeMindGateLeaderboard([
      {
        userId: "easy-grinder",
        totalCorrect: 1000,
        totalValidAttempts: 1000,
        easyCorrect: 1000,
        easyAttempts: 1000,
      },
      {
        userId: "balanced-30",
        totalCorrect: 30,
        totalValidAttempts: 30,
        easyCorrect: 10,
        easyAttempts: 10,
        mediumCorrect: 10,
        mediumAttempts: 10,
        hardCorrect: 10,
        hardAttempts: 10,
      },
    ]);

    assert.equal(board.qualified[0].userId, "balanced-30");
    assert.equal(board.qualified[1].userId, "easy-grinder");
  });

  it("(11) has zero time or timestamp dependency in either ranking system", () => {
    // StudentPerformanceInput does not accept or use time/timestamps at all.
    const a = {
      userId: "u1",
      totalCorrect: 9,
      totalValidAttempts: 10,
      easyCorrect: 3,
      easyAttempts: 3,
      mediumCorrect: 3,
      mediumAttempts: 3,
      hardCorrect: 3,
      hardAttempts: 4,
    };
    const b = { ...a, userId: "u2" };

    const acc = computeAccuracyLeaderboard([b, a]);
    assert.equal(acc.entries[0].rank, 1);
    assert.equal(acc.entries[1].rank, 1);

    const mg = computeMindGateLeaderboard([b, a]);
    assert.equal(mg.qualified[0].mindGateRank, 1);
    assert.equal(mg.qualified[1].mindGateRank, 1);
  });
});

describe("Submission evaluator (per-difficulty + duplicate/invalid filtering)", () => {
  const questions = [
    { questionId: "q1", correctIndex: 0, optionCount: 4, fingerprint: "fp1", difficulty: "Easy" as const },
    { questionId: "q2", correctIndex: 1, optionCount: 4, fingerprint: "fp2", difficulty: "Medium" as const },
    { questionId: "q3", correctIndex: 2, optionCount: 4, fingerprint: "fp3", difficulty: "Hard" as const },
    { questionId: "q4", correctIndex: 3, optionCount: 4, fingerprint: "fp4", difficulty: "Hard" as const },
  ];

  it("tracks Easy/Medium/Hard deltas accurately and excludes unanswered/duplicates/invalid", () => {
    const evalRes = evaluateQuizSubmission(questions, [
      { questionId: "q1", selectedIndex: 0 }, // Easy correct
      { questionId: "q1", selectedIndex: 1 }, // duplicate ID ignored
      { questionId: "q2", selectedIndex: null }, // unanswered ignored
      { questionId: "q3", selectedIndex: 2 }, // Hard correct
      { questionId: "q4", selectedIndex: 0 }, // Hard wrong
      { questionId: "q4", selectedIndex: 99 }, // duplicate (or invalid) ignored
    ]);

    assert.equal(evalRes.validAttempts, 3);
    assert.equal(evalRes.validCorrect, 2);
    assert.deepEqual(evalRes.byDifficulty.Easy, { attempted: 1, correct: 1 });
    assert.deepEqual(evalRes.byDifficulty.Medium, { attempted: 0, correct: 0 });
    assert.deepEqual(evalRes.byDifficulty.Hard, { attempted: 2, correct: 1 });
    assert.equal(evalRes.ignoredUnanswered, 1);
    assert.equal(evalRes.ignoredDuplicates, 1);
    assert.equal(evalRes.ignoredInvalid, 1);
  });
});
