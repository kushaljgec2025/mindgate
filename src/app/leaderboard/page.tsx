"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
} from "lucide-react";
import Header from "../_components/Header/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  AccuracyRankedStudent,
<<<<<<< HEAD
  DifficultyStats,
=======
>>>>>>> main
  MindGateConfig,
  MindGateRankedStudent,
} from "@/lib/ranking";

type LeaderboardTab = "accuracy" | "mindgate";

interface DualLeaderboardResponse {
  updatedAt: string;
  accuracyLeaderboard: {
    totalParticipants: number;
    entries: AccuracyRankedStudent[];
  };
  mindGateLeaderboard: {
    minValidAttempts: number;
    volumeCap: number;
    weights: MindGateConfig["weights"];
    missingDifficultyStrategy: MindGateConfig["missingDifficultyStrategy"];
    qualifiedCount: number;
    unqualifiedCount: number;
    qualified: MindGateRankedStudent[];
    unqualified: MindGateRankedStudent[];
  };
  currentUserAccuracy: AccuracyRankedStudent | null;
  currentUserMindGate: MindGateRankedStudent | null;
}

function rankBadgeStyle(rank: number | null): string {
  if (rank === 1) return "bg-yellow-500/20 text-yellow-300 border-yellow-500/40";
  if (rank === 2) return "bg-gray-300/20 text-gray-200 border-gray-300/40";
  if (rank === 3) return "bg-amber-600/20 text-amber-300 border-amber-600/40";
  return "bg-gray-800 text-gray-300 border-gray-700";
}

<<<<<<< HEAD
function DifficultyCell({
  stats,
  colorClass,
}: {
  stats: DifficultyStats;
  colorClass: string;
}) {
  return (
    <div className="flex flex-col items-end leading-tight">
      <span className={`font-mono font-semibold ${colorClass}`}>
        {stats.formattedAccuracy}
      </span>
      <span className="font-mono text-[11px] text-gray-400">
        {stats.correct}/{stats.attempted}
      </span>
    </div>
  );
}

function DifficultyMiniCard({
  label,
  stats,
  accentClass,
}: {
  label: string;
  stats: DifficultyStats;
  accentClass: string;
}) {
  return (
    <div className="rounded-md border border-gray-800 bg-gray-950/70 p-2 text-center">
      <p className={`text-[11px] font-medium ${accentClass}`}>{label}</p>
      <p className="font-mono text-sm font-semibold text-white">
        {stats.formattedAccuracy}
      </p>
      <p className="font-mono text-[10px] text-gray-400">
        {stats.correct}/{stats.attempted}
      </p>
    </div>
  );
}

=======
>>>>>>> main
export default function LeaderboardPage() {
  const { user, isLoaded } = useUser();
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("accuracy");
  const [data, setData] = useState<DualLeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUnqualified, setShowUnqualified] = useState(true);

  const loadLeaderboard = useCallback(
    async (opts?: { refresh?: boolean; includeUnqualified?: boolean }) => {
      const isRefresh = Boolean(opts?.refresh);
      const includeUnq = opts?.includeUnqualified ?? showUnqualified;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const params = new URLSearchParams();
        if (includeUnq) params.set("includeUnqualified", "true");
        if (isRefresh) params.set("refresh", "true");

        const query = params.toString();
        const res = await fetch(`/api/leaderboard${query ? `?${query}` : ""}`, {
          cache: "no-store",
        });
        const payload = await res.json();

        if (!res.ok) {
          setError(payload?.error ?? "Unable to load global leaderboards.");
          setData(null);
          return;
        }

        setData(payload as DualLeaderboardResponse);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Network error loading leaderboards."
        );
        setData(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showUnqualified]
  );

  useEffect(() => {
    if (isLoaded && user) {
      void loadLeaderboard({ includeUnqualified: showUnqualified });
    }
  }, [isLoaded, user, showUnqualified, loadLeaderboard]);

  if (!isLoaded || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <Header />
        <div className="mx-auto mt-16 max-w-md text-center text-gray-300">
          Loading session...
        </div>
      </div>
    );
  }

  const accUser = data?.currentUserAccuracy ?? null;
  const mgUser = data?.currentUserMindGate ?? null;
  const mgBoard = data?.mindGateLeaderboard ?? null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 pb-12">
      <Header />

      <div className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <Trophy className="h-7 w-7 text-amber-400" />
              <h1 className="bg-gradient-to-r from-amber-300 to-amber-500 bg-clip-text text-3xl font-bold text-transparent">
                Global Leaderboards
              </h1>
            </div>
            <p className="mt-1 text-sm text-gray-400">
              Two strictly independent ranking systems: pure Accuracy-Based
              Ranking and the multi-difficulty MindGate Ranking System.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "mindgate" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowUnqualified((prev) => !prev)}
                className="border-gray-700 bg-gray-900 text-gray-200 hover:bg-gray-800"
              >
                <Users className="mr-1.5 h-3.5 w-3.5" />
                {showUnqualified ? "Hide Unqualified" : "Show Unqualified"}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadLeaderboard({ refresh: true })}
              disabled={refreshing || loading}
              className="border-gray-700 bg-gray-900 text-gray-200 hover:bg-gray-800"
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              Refresh
            </Button>
          </div>
        </div>

        {/* Independent Leaderboard Tabs */}
        <div className="flex flex-wrap gap-3 border-b border-gray-800 pb-3">
          <Button
            onClick={() => setActiveTab("accuracy")}
            variant={activeTab === "accuracy" ? "default" : "outline"}
            className={
              activeTab === "accuracy"
                ? "bg-gradient-to-r from-blue-500 to-cyan-600 text-white border-0"
                : "border-gray-700 bg-gray-900 text-gray-300 hover:bg-gray-800"
            }
          >
            <Target className="mr-2 h-4 w-4" />
            Accuracy-Based Leaderboard
          </Button>

          <Button
            onClick={() => setActiveTab("mindgate")}
            variant={activeTab === "mindgate" ? "default" : "outline"}
            className={
              activeTab === "mindgate"
                ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white border-0"
                : "border-gray-700 bg-gray-900 text-gray-300 hover:bg-gray-800"
            }
          >
            <Sparkles className="mr-2 h-4 w-4" />
            MindGate Leaderboard
          </Button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="space-y-4">
            <Skeleton className="h-28 w-full rounded-xl bg-gray-800/80" />
            <Skeleton className="h-64 w-full rounded-xl bg-gray-800/80" />
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <Card className="border-red-500/40 bg-red-950/20">
            <CardContent className="flex items-start gap-3 p-5 text-sm text-red-100">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              <div className="space-y-1">
                <p className="font-semibold">Unable to load leaderboards</p>
                <p className="text-xs text-red-200/90">{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* =================== TAB 1: ACCURACY-BASED LEADERBOARD =================== */}
        {!loading && !error && data && activeTab === "accuracy" && (
          <div className="space-y-6">
            <Card className="border-blue-500/30 bg-blue-950/20">
              <CardContent className="flex flex-col gap-2 p-4 text-xs text-blue-100/90 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                  <span>
<<<<<<< HEAD
                    <strong>
                      Accuracy = (Total Correct / Total Valid Attempts) × 100
                    </strong>{" "}
                    • Every student with ≥ 1 valid attempt is ranked • Equal
                    weight across all questions • Zero time factors • Tied
=======
                    <strong>Accuracy = (Total Correct / Total Valid Attempts) × 100</strong>{" "}
                    • Every student with ≥ 1 valid attempt is ranked • Equal
                    weight across Easy, Medium & Hard • Zero time factors • Tied
>>>>>>> main
                    accuracy shares the same rank (1, 1, 3…)
                  </span>
                </div>
                <Badge className="w-fit bg-blue-500/20 text-blue-200">
                  {data.accuracyLeaderboard.totalParticipants} Ranked
                </Badge>
              </CardContent>
            </Card>

            {/* Personal Accuracy Standing (No qualification status) */}
            {accUser && (
              <Card className="border-gray-700 bg-gradient-to-br from-gray-800/90 to-gray-900/90">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base text-white">
                    <Award className="h-4 w-4 text-blue-400" />
                    Your Accuracy-Based Standing
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-gray-400">Rank</p>
                    <p className="text-2xl font-bold text-blue-400">
                      {accUser.rank !== null ? `#${accUser.rank}` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Overall Accuracy</p>
                    <p className="text-2xl font-bold text-white">
                      {accUser.formattedAccuracy}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Correct Answers</p>
                    <p className="text-2xl font-bold text-emerald-400">
                      {accUser.totalCorrect}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Total Attempts</p>
                    <p className="text-2xl font-bold text-cyan-300">
                      {accUser.totalValidAttempts}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

<<<<<<< HEAD
            {/* Accuracy Leaderboard Table (Desktop) + Cards (Mobile) */}
=======
            {/* Accuracy Table */}
>>>>>>> main
            <Card className="border-gray-700 bg-gray-900/90">
              <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="flex items-center gap-2 text-base text-white">
                  <Target className="h-4 w-4 text-blue-400" />
                  Accuracy-Based Leaderboard
                </CardTitle>
                <span className="text-xs text-gray-400">
                  Updated {new Date(data.updatedAt).toLocaleTimeString()}
                </span>
              </CardHeader>
              <CardContent>
                {data.accuracyLeaderboard.entries.length === 0 ? (
                  <div className="rounded-lg border border-gray-800 bg-gray-950/60 p-8 text-center text-sm text-gray-400">
                    No students have submitted a valid attempt yet. Answer at
                    least 1 question to appear here!
                  </div>
                ) : (
<<<<<<< HEAD
                  <>
                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-800">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-gray-950 text-xs uppercase tracking-wider text-gray-400">
                          <tr>
                            <th className="border-b border-gray-800 px-4 py-3">
                              Rank
                            </th>
                            <th className="border-b border-gray-800 px-4 py-3">
                              Student
                            </th>
                            <th className="border-b border-gray-800 px-4 py-3 text-right">
                              Overall Accuracy
                            </th>
                            <th className="border-b border-gray-800 px-4 py-3 text-right">
                              Correct Answers
                            </th>
                            <th className="border-b border-gray-800 px-4 py-3 text-right">
                              Total Attempts
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800/80 text-gray-200">
                          {data.accuracyLeaderboard.entries.map((student) => {
                            const isMe = student.userId === user.id;
                            return (
                              <tr
                                key={student.userId}
                                className={
                                  isMe
                                    ? "bg-blue-500/10 hover:bg-blue-500/15"
                                    : "hover:bg-gray-800/50"
                                }
                              >
                                <td className="px-4 py-3">
                                  <Badge
                                    variant="outline"
                                    className={`font-mono ${rankBadgeStyle(
                                      student.rank
                                    )}`}
                                  >
                                    #{student.rank}
                                  </Badge>
                                </td>
                                <td className="px-4 py-3 font-medium text-white">
                                  {student.displayName}
                                  {isMe && (
                                    <Badge className="ml-2 bg-blue-500/20 text-[10px] text-blue-200">
                                      You
                                    </Badge>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-300">
                                  {student.formattedAccuracy}
                                </td>
                                <td className="px-4 py-3 text-right font-mono">
                                  {student.totalCorrect}
                                </td>
                                <td className="px-4 py-3 text-right font-mono">
                                  {student.totalValidAttempts}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="space-y-3 md:hidden">
                      {data.accuracyLeaderboard.entries.map((student) => {
                        const isMe = student.userId === user.id;
                        return (
                          <div
                            key={student.userId}
                            className={`rounded-lg border p-3.5 ${
                              isMe
                                ? "border-blue-500/50 bg-blue-500/10"
                                : "border-gray-800 bg-gray-950/60"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Badge
                                  variant="outline"
                                  className={`shrink-0 font-mono ${rankBadgeStyle(
=======
                  <div className="overflow-x-auto rounded-lg border border-gray-800">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-950 text-xs uppercase tracking-wider text-gray-400">
                        <tr>
                          <th className="border-b border-gray-800 px-4 py-3">
                            Rank
                          </th>
                          <th className="border-b border-gray-800 px-4 py-3">
                            Student
                          </th>
                          <th className="border-b border-gray-800 px-4 py-3 text-right">
                            Overall Accuracy
                          </th>
                          <th className="border-b border-gray-800 px-4 py-3 text-right">
                            Correct Answers
                          </th>
                          <th className="border-b border-gray-800 px-4 py-3 text-right">
                            Total Attempts
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/80 text-gray-200">
                        {data.accuracyLeaderboard.entries.map((student) => {
                          const isMe = student.userId === user.id;
                          return (
                            <tr
                              key={student.userId}
                              className={
                                isMe
                                  ? "bg-blue-500/10 hover:bg-blue-500/15"
                                  : "hover:bg-gray-800/50"
                              }
                            >
                              <td className="px-4 py-3">
                                <Badge
                                  variant="outline"
                                  className={`font-mono ${rankBadgeStyle(
>>>>>>> main
                                    student.rank
                                  )}`}
                                >
                                  #{student.rank}
                                </Badge>
<<<<<<< HEAD
                                <span className="truncate font-medium text-white">
                                  {student.displayName}
                                </span>
                                {isMe && (
                                  <Badge className="shrink-0 bg-blue-500/20 text-[10px] text-blue-200">
                                    You
                                  </Badge>
                                )}
                              </div>
                              <span className="font-mono text-base font-bold text-emerald-300">
                                {student.formattedAccuracy}
                              </span>
                            </div>
                            <div className="mt-2.5 flex items-center justify-between text-xs text-gray-400">
                              <span>
                                Correct:{" "}
                                <strong className="font-mono text-gray-200">
                                  {student.totalCorrect}
                                </strong>
                              </span>
                              <span>
                                Attempts:{" "}
                                <strong className="font-mono text-gray-200">
                                  {student.totalValidAttempts}
                                </strong>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
=======
                              </td>
                              <td className="px-4 py-3 font-medium text-white">
                                {student.displayName}
                                {isMe && (
                                  <Badge className="ml-2 bg-blue-500/20 text-[10px] text-blue-200">
                                    You
                                  </Badge>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-300">
                                {student.formattedAccuracy}
                              </td>
                              <td className="px-4 py-3 text-right font-mono">
                                {student.totalCorrect}
                              </td>
                              <td className="px-4 py-3 text-right font-mono">
                                {student.totalValidAttempts}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
>>>>>>> main
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* =================== TAB 2: MINDGATE LEADERBOARD =================== */}
        {!loading && !error && data && mgBoard && activeTab === "mindgate" && (
          <div className="space-y-6">
            <Card className="border-amber-500/30 bg-amber-950/20">
              <CardContent className="flex flex-col gap-2 p-4 text-xs text-amber-100/90 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    <strong>MindGate Score (0–100):</strong>{" "}
                    {Math.round(mgBoard.weights.overall * 100)}% Overall +{" "}
                    {Math.round(mgBoard.weights.easy * 100)}% Easy +{" "}
                    {Math.round(mgBoard.weights.medium * 100)}% Medium +{" "}
                    {Math.round(mgBoard.weights.hard * 100)}% Hard +{" "}
                    {Math.round(mgBoard.weights.volume * 100)}% Log-Volume (cap{" "}
<<<<<<< HEAD
                    {mgBoard.volumeCap}) • Difficulty cells show{" "}
                    <strong>accuracy</strong> above{" "}
                    <strong>correct/attempted</strong> • Unattempted shows{" "}
                    <code>N/A</code> • Zero time factors
=======
                    {mgBoard.volumeCap}) • Unattempted difficulties display{" "}
                    <code>N/A</code> ({mgBoard.missingDifficultyStrategy} weight)
                    • Zero time factors
>>>>>>> main
                  </span>
                </div>
                <Badge className="w-fit bg-amber-500/20 text-amber-200">
                  Min {mgBoard.minValidAttempts} Valid Attempts to Qualify
                </Badge>
              </CardContent>
            </Card>

            {/* Personal MindGate Standing */}
            {mgUser && (
              <Card className="border-gray-700 bg-gradient-to-br from-gray-800/90 to-gray-900/90">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between text-base text-white">
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-400" />
                      Your MindGate Standing
                    </span>
                    <Badge
                      className={
                        mgUser.qualified
                          ? "bg-emerald-500/20 text-emerald-200"
                          : "bg-amber-500/20 text-amber-200"
                      }
                    >
                      {mgUser.qualified ? "Qualified" : "Not Qualified"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
<<<<<<< HEAD
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-md border border-gray-800 bg-gray-950/60 p-3">
=======
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    <div>
>>>>>>> main
                      <p className="text-xs text-gray-400">MindGate Rank</p>
                      <p className="text-2xl font-bold text-amber-400">
                        {mgUser.qualified && mgUser.mindGateRank
                          ? `#${mgUser.mindGateRank}`
                          : "—"}
                      </p>
                    </div>
<<<<<<< HEAD
                    <div className="rounded-md border border-gray-800 bg-gray-950/60 p-3">
                      <p className="text-xs text-gray-400">MindGate Score</p>
=======
                    <div>
                      <p className="text-xs text-gray-400">Score</p>
>>>>>>> main
                      <p className="text-2xl font-bold text-white">
                        {mgUser.formattedMindGateScore}
                      </p>
                    </div>
<<<<<<< HEAD
                    <DifficultyMiniCard
                      label="Overall"
                      stats={mgUser.overall}
                      accentClass="text-gray-300"
                    />
                    <DifficultyMiniCard
                      label="Easy"
                      stats={mgUser.easy}
                      accentClass="text-emerald-300"
                    />
                    <DifficultyMiniCard
                      label="Medium"
                      stats={mgUser.medium}
                      accentClass="text-yellow-300"
                    />
                    <DifficultyMiniCard
                      label="Hard"
                      stats={mgUser.hard}
                      accentClass="text-red-300"
                    />
=======
                    <div>
                      <p className="text-xs text-gray-400">Overall</p>
                      <p className="text-xl font-semibold text-white">
                        {mgUser.overall.formattedAccuracy}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-emerald-300">Easy</p>
                      <p className="text-xl font-semibold text-emerald-200">
                        {mgUser.easy.formattedAccuracy}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-yellow-300">Medium</p>
                      <p className="text-xl font-semibold text-yellow-200">
                        {mgUser.medium.formattedAccuracy}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-red-300">Hard</p>
                      <p className="text-xl font-semibold text-red-200">
                        {mgUser.hard.formattedAccuracy}
                      </p>
                    </div>
>>>>>>> main
                  </div>

                  {!mgUser.qualified && (
                    <div className="space-y-1.5">
                      <Progress
                        value={Math.min(
                          100,
                          (mgUser.totalValidAttempts /
                            Math.max(1, mgBoard.minValidAttempts)) *
                            100
                        )}
                        className="h-2 bg-gray-700"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-300">
                        <span>
                          Complete {mgUser.attemptsRemaining} more valid{" "}
                          {mgUser.attemptsRemaining === 1
                            ? "attempt"
                            : "attempts"}{" "}
                          ({mgUser.totalValidAttempts}/
                          {mgBoard.minValidAttempts}) to automatically qualify
                          for MindGate Ranking.
                        </span>
                        <Link
                          href="/practice"
                          className="font-medium text-amber-400 hover:underline"
                        >
                          Practice now →
                        </Link>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

<<<<<<< HEAD
            {/* Qualified MindGate Table (Desktop) + Cards (Mobile) */}
=======
            {/* Qualified MindGate Table */}
>>>>>>> main
            <Card className="border-gray-700 bg-gray-900/90">
              <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="flex items-center gap-2 text-base text-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  MindGate Qualified Leaderboard
                  <Badge className="bg-emerald-500/20 text-emerald-200">
                    {mgBoard.qualifiedCount} qualified
                  </Badge>
                </CardTitle>
                <span className="text-xs text-gray-400">
                  Updated {new Date(data.updatedAt).toLocaleTimeString()}
                </span>
              </CardHeader>
              <CardContent>
                {mgBoard.qualified.length === 0 ? (
                  <div className="rounded-lg border border-gray-800 bg-gray-950/60 p-8 text-center text-sm text-gray-400">
                    No students have reached {mgBoard.minValidAttempts} valid
                    attempts yet.
                  </div>
                ) : (
<<<<<<< HEAD
                  <>
                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-800">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-gray-950 text-xs uppercase tracking-wider text-gray-400">
                          <tr>
                            <th className="border-b border-gray-800 px-3 py-3">
                              Rank
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3">
                              Student
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right">
                              Score
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right">
                              Overall
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right text-emerald-300">
                              Easy
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right text-yellow-300">
                              Medium
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right text-red-300">
                              Hard
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right">
                              Attempts
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-center">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800/80 text-gray-200">
                          {mgBoard.qualified.map((student) => {
                            const isMe = student.userId === user.id;
                            return (
                              <tr
                                key={student.userId}
                                className={
                                  isMe
                                    ? "bg-amber-500/10 hover:bg-amber-500/15"
                                    : "hover:bg-gray-800/50"
                                }
                              >
                                <td className="px-3 py-3">
                                  <Badge
                                    variant="outline"
                                    className={`font-mono ${rankBadgeStyle(
                                      student.mindGateRank
                                    )}`}
                                  >
                                    #{student.mindGateRank}
                                  </Badge>
                                </td>
                                <td className="px-3 py-3 font-medium text-white whitespace-nowrap">
                                  {student.displayName}
                                  {isMe && (
                                    <Badge className="ml-2 bg-amber-500/20 text-[10px] text-amber-200">
                                      You
                                    </Badge>
                                  )}
                                </td>
                                <td className="px-3 py-3 text-right font-mono font-bold text-amber-300">
                                  {student.formattedMindGateScore}
                                </td>
                                <td className="px-3 py-3">
                                  <DifficultyCell
                                    stats={student.overall}
                                    colorClass="text-white"
                                  />
                                </td>
                                <td className="px-3 py-3">
                                  <DifficultyCell
                                    stats={student.easy}
                                    colorClass="text-emerald-300"
                                  />
                                </td>
                                <td className="px-3 py-3">
                                  <DifficultyCell
                                    stats={student.medium}
                                    colorClass="text-yellow-300"
                                  />
                                </td>
                                <td className="px-3 py-3">
                                  <DifficultyCell
                                    stats={student.hard}
                                    colorClass="text-red-300"
                                  />
                                </td>
                                <td className="px-3 py-3 text-right font-mono">
                                  {student.totalValidAttempts}
                                </td>
                                <td className="px-3 py-3 text-center">
                                  <Badge className="bg-emerald-500/20 text-emerald-200">
                                    Qualified
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="space-y-3 md:hidden">
                      {mgBoard.qualified.map((student) => {
                        const isMe = student.userId === user.id;
                        return (
                          <div
                            key={student.userId}
                            className={`rounded-lg border p-3.5 space-y-3 ${
                              isMe
                                ? "border-amber-500/50 bg-amber-500/10"
                                : "border-gray-800 bg-gray-950/60"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Badge
                                  variant="outline"
                                  className={`shrink-0 font-mono ${rankBadgeStyle(
=======
                  <div className="overflow-x-auto rounded-lg border border-gray-800">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-950 text-xs uppercase tracking-wider text-gray-400">
                        <tr>
                          <th className="border-b border-gray-800 px-3 py-3">
                            MindGate Rank
                          </th>
                          <th className="border-b border-gray-800 px-3 py-3">
                            Student
                          </th>
                          <th className="border-b border-gray-800 px-3 py-3 text-right">
                            Score
                          </th>
                          <th className="border-b border-gray-800 px-3 py-3 text-right">
                            Overall
                          </th>
                          <th className="border-b border-gray-800 px-3 py-3 text-right">
                            Easy
                          </th>
                          <th className="border-b border-gray-800 px-3 py-3 text-right">
                            Medium
                          </th>
                          <th className="border-b border-gray-800 px-3 py-3 text-right">
                            Hard
                          </th>
                          <th className="border-b border-gray-800 px-3 py-3 text-right">
                            Valid Attempts
                          </th>
                          <th className="border-b border-gray-800 px-3 py-3 text-center">
                            Qualification Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/80 text-gray-200">
                        {mgBoard.qualified.map((student) => {
                          const isMe = student.userId === user.id;
                          return (
                            <tr
                              key={student.userId}
                              className={
                                isMe
                                  ? "bg-amber-500/10 hover:bg-amber-500/15"
                                  : "hover:bg-gray-800/50"
                              }
                            >
                              <td className="px-3 py-3">
                                <Badge
                                  variant="outline"
                                  className={`font-mono ${rankBadgeStyle(
>>>>>>> main
                                    student.mindGateRank
                                  )}`}
                                >
                                  #{student.mindGateRank}
                                </Badge>
<<<<<<< HEAD
                                <span className="truncate font-medium text-white">
                                  {student.displayName}
                                </span>
                                {isMe && (
                                  <Badge className="shrink-0 bg-amber-500/20 text-[10px] text-amber-200">
                                    You
                                  </Badge>
                                )}
                              </div>
                              <Badge className="shrink-0 bg-emerald-500/20 text-[10px] text-emerald-200">
                                Qualified
                              </Badge>
                            </div>

                            <div className="flex items-center justify-between text-xs">
                              <span className="text-gray-400">
                                Score:{" "}
                                <strong className="font-mono text-amber-300 text-sm">
                                  {student.formattedMindGateScore}
                                </strong>
                              </span>
                              <span className="text-gray-400">
                                Overall:{" "}
                                <strong className="font-mono text-white">
                                  {student.overall.formattedAccuracy}
                                </strong>{" "}
                                <span className="font-mono text-[11px]">
                                  ({student.totalCorrect}/
                                  {student.totalValidAttempts})
                                </span>
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <DifficultyMiniCard
                                label="Easy"
                                stats={student.easy}
                                accentClass="text-emerald-300"
                              />
                              <DifficultyMiniCard
                                label="Medium"
                                stats={student.medium}
                                accentClass="text-yellow-300"
                              />
                              <DifficultyMiniCard
                                label="Hard"
                                stats={student.hard}
                                accentClass="text-red-300"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
=======
                              </td>
                              <td className="px-3 py-3 font-medium text-white whitespace-nowrap">
                                {student.displayName}
                                {isMe && (
                                  <Badge className="ml-2 bg-amber-500/20 text-[10px] text-amber-200">
                                    You
                                  </Badge>
                                )}
                              </td>
                              <td className="px-3 py-3 text-right font-mono font-bold text-amber-300">
                                {student.formattedMindGateScore}
                              </td>
                              <td className="px-3 py-3 text-right font-mono text-white">
                                {student.overall.formattedAccuracy}
                              </td>
                              <td className="px-3 py-3 text-right font-mono text-emerald-300">
                                {student.easy.formattedAccuracy}
                              </td>
                              <td className="px-3 py-3 text-right font-mono text-yellow-300">
                                {student.medium.formattedAccuracy}
                              </td>
                              <td className="px-3 py-3 text-right font-mono text-red-300">
                                {student.hard.formattedAccuracy}
                              </td>
                              <td className="px-3 py-3 text-right font-mono">
                                {student.totalValidAttempts}
                              </td>
                              <td className="px-3 py-3 text-center">
                                <Badge className="bg-emerald-500/20 text-emerald-200">
                                  Qualified
                                </Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
>>>>>>> main
                )}
              </CardContent>
            </Card>

            {/* Unqualified Students Section */}
            {showUnqualified && (
              <Card className="border-gray-800 bg-gray-900/70">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between text-base text-gray-200">
                    <span>
                      Unqualified Students (Fewer than{" "}
                      {mgBoard.minValidAttempts} Valid Attempts)
                    </span>
                    <Badge className="bg-gray-800 text-gray-300">
                      {mgBoard.unqualifiedCount} unqualified
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {mgBoard.unqualified.length === 0 ? (
                    <p className="py-4 text-center text-sm text-gray-400">
                      All active students have qualified for MindGate Ranking.
                    </p>
                  ) : (
<<<<<<< HEAD
                    <>
                      {/* Desktop Table */}
                      <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-800">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-950 text-xs uppercase tracking-wider text-gray-400">
                            <tr>
                              <th className="border-b border-gray-800 px-3 py-3">
                                Rank
                              </th>
                              <th className="border-b border-gray-800 px-3 py-3">
                                Student
                              </th>
                              <th className="border-b border-gray-800 px-3 py-3 text-right">
                                Overall
                              </th>
                              <th className="border-b border-gray-800 px-3 py-3 text-right text-emerald-300">
                                Easy
                              </th>
                              <th className="border-b border-gray-800 px-3 py-3 text-right text-yellow-300">
                                Medium
                              </th>
                              <th className="border-b border-gray-800 px-3 py-3 text-right text-red-300">
                                Hard
                              </th>
                              <th className="border-b border-gray-800 px-3 py-3 text-right">
                                Attempts
                              </th>
                              <th className="border-b border-gray-800 px-3 py-3 text-center">
                                Status
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-800/80 text-gray-300">
                            {mgBoard.unqualified.map((student) => {
                              const isMe = student.userId === user.id;
                              return (
                                <tr
                                  key={student.userId}
                                  className={
                                    isMe
                                      ? "bg-amber-500/10"
                                      : "hover:bg-gray-800/40"
                                  }
                                >
                                  <td className="px-3 py-3 font-mono text-gray-500">
                                    Unranked
                                  </td>
                                  <td className="px-3 py-3 font-medium text-gray-200 whitespace-nowrap">
                                    {student.displayName}
                                    {isMe && (
                                      <Badge className="ml-2 bg-amber-500/20 text-[10px] text-amber-200">
                                        You
                                      </Badge>
                                    )}
                                  </td>
                                  <td className="px-3 py-3">
                                    <DifficultyCell
                                      stats={student.overall}
                                      colorClass="text-gray-200"
                                    />
                                  </td>
                                  <td className="px-3 py-3">
                                    <DifficultyCell
                                      stats={student.easy}
                                      colorClass="text-emerald-300"
                                    />
                                  </td>
                                  <td className="px-3 py-3">
                                    <DifficultyCell
                                      stats={student.medium}
                                      colorClass="text-yellow-300"
                                    />
                                  </td>
                                  <td className="px-3 py-3">
                                    <DifficultyCell
                                      stats={student.hard}
                                      colorClass="text-red-300"
                                    />
                                  </td>
                                  <td className="px-3 py-3 text-right font-mono">
                                    {student.totalValidAttempts} /{" "}
                                    {mgBoard.minValidAttempts}
                                  </td>
                                  <td className="px-3 py-3 text-center">
                                    <Badge className="bg-amber-500/20 text-amber-200">
                                      Not Qualified
                                    </Badge>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Cards */}
                      <div className="space-y-3 md:hidden">
                        {mgBoard.unqualified.map((student) => {
                          const isMe = student.userId === user.id;
                          return (
                            <div
                              key={student.userId}
                              className={`rounded-lg border p-3.5 space-y-2.5 ${
                                isMe
                                  ? "border-amber-500/40 bg-amber-500/10"
                                  : "border-gray-800 bg-gray-950/60"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate font-medium text-gray-200">
=======
                    <div className="overflow-x-auto rounded-lg border border-gray-800">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-gray-950 text-xs uppercase tracking-wider text-gray-400">
                          <tr>
                            <th className="border-b border-gray-800 px-3 py-3">
                              MindGate Rank
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3">
                              Student
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right">
                              Overall
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right">
                              Easy
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right">
                              Medium
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right">
                              Hard
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-right">
                              Valid Attempts
                            </th>
                            <th className="border-b border-gray-800 px-3 py-3 text-center">
                              Qualification Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800/80 text-gray-300">
                          {mgBoard.unqualified.map((student) => {
                            const isMe = student.userId === user.id;
                            return (
                              <tr
                                key={student.userId}
                                className={
                                  isMe
                                    ? "bg-amber-500/10"
                                    : "hover:bg-gray-800/40"
                                }
                              >
                                <td className="px-3 py-3 font-mono text-gray-500">
                                  Unranked
                                </td>
                                <td className="px-3 py-3 font-medium text-gray-200 whitespace-nowrap">
>>>>>>> main
                                  {student.displayName}
                                  {isMe && (
                                    <Badge className="ml-2 bg-amber-500/20 text-[10px] text-amber-200">
                                      You
                                    </Badge>
                                  )}
<<<<<<< HEAD
                                </span>
                                <Badge className="shrink-0 bg-amber-500/20 text-[10px] text-amber-200">
                                  Not Qualified
                                </Badge>
                              </div>
                              <div className="flex items-center justify-between text-xs text-gray-400">
                                <span>
                                  Overall:{" "}
                                  <strong className="font-mono text-gray-200">
                                    {student.overall.formattedAccuracy}
                                  </strong>
                                </span>
                                <span className="font-mono">
                                  {student.totalValidAttempts}/
                                  {mgBoard.minValidAttempts} attempts
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-2">
                                <DifficultyMiniCard
                                  label="Easy"
                                  stats={student.easy}
                                  accentClass="text-emerald-300"
                                />
                                <DifficultyMiniCard
                                  label="Medium"
                                  stats={student.medium}
                                  accentClass="text-yellow-300"
                                />
                                <DifficultyMiniCard
                                  label="Hard"
                                  stats={student.hard}
                                  accentClass="text-red-300"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
=======
                                </td>
                                <td className="px-3 py-3 text-right font-mono">
                                  {student.overall.formattedAccuracy}
                                </td>
                                <td className="px-3 py-3 text-right font-mono">
                                  {student.easy.formattedAccuracy}
                                </td>
                                <td className="px-3 py-3 text-right font-mono">
                                  {student.medium.formattedAccuracy}
                                </td>
                                <td className="px-3 py-3 text-right font-mono">
                                  {student.hard.formattedAccuracy}
                                </td>
                                <td className="px-3 py-3 text-right font-mono">
                                  {student.totalValidAttempts} /{" "}
                                  {mgBoard.minValidAttempts}
                                </td>
                                <td className="px-3 py-3 text-center">
                                  <Badge className="bg-amber-500/20 text-amber-200">
                                    Not Qualified
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
>>>>>>> main
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
