"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
<<<<<<< HEAD
=======
import appwriteServices from "@/appwrite/config";
>>>>>>> main
import {
  buildAccuracyStanding,
  buildMindGateStanding,
  DEFAULT_MINDGATE_CONFIG,
  formatAccuracy,
  type AccuracyRankedStudent,
  type MindGateRankedStudent,
} from "@/lib/ranking";
<<<<<<< HEAD
import type { TestAttemptRecord } from "@/lib/test-attempts";
import {
  mergeRemoteAndLocalAttempts,
  syncPendingLocalAttempts,
} from "@/lib/local-test-attempts";
import { useUser } from "@clerk/nextjs";
import {
  BookOpen,
  Brain,
  Clock,
  PauseCircle,
  Play,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Zap,
} from "lucide-react";
=======
import { useUser } from "@clerk/nextjs";
import { BookOpen, Brain, Clock, Sparkles, Target, Trophy, Zap } from "lucide-react";
>>>>>>> main
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Header from "../_components/Header/page";
import useZustandStore from "../store/quizZustandStore";
<<<<<<< HEAD

export default function Dashboard() {
  const { user, isLoaded } = useUser();
  const router = useRouter();

  const setUserDetails = useZustandStore((state) => state.setUserDetails);
  const pausedTest = useZustandStore((state) => state.pausedTest);
  const setPausedTest = useZustandStore((state) => state.setPausedTest);
  const setQuizQuestions = useZustandStore((state) => state.setQuizQuestions);
  const setResumeRequested = useZustandStore(
    (state) => state.setResumeRequested
  );
  const clearPausedTest = useZustandStore((state) => state.clearPausedTest);
=======

const recentActivities = [
  {
    title: "Data Structures - Trees",
    description: "Completed 15 questions • 87% accuracy",
    badge: "Computer Science",
    badgeGradient: "from-blue-400 to-blue-600",
  },
  {
    title: "Digital Logic Design",
    description: "Completed 20 questions • 92% accuracy",
    badge: "Electronics",
    badgeGradient: "from-pink-400 to-pink-600",
  },
  {
    title: "GATE 2023 - Set 1",
    description: "Previous year paper • 78% score",
    badge: "Previous Year",
    badgeGradient: "from-orange-500 to-red-600",
  },
];

export default function Dashboard() {
  const { user, isLoaded } = useUser();
  const setUserDetails = useZustandStore((state) => state.setUserDetails);
>>>>>>> main

  const [accuracyStats, setAccuracyStats] =
    useState<AccuracyRankedStudent | null>(null);
  const [mindGateStats, setMindGateStats] =
    useState<MindGateRankedStudent | null>(null);
  const [loading, setLoading] = useState(true);
  const [recentTests, setRecentTests] = useState<TestAttemptRecord[]>([]);
  const [loadingTests, setLoadingTests] = useState(true);

  const formatRemainingTime = (seconds: number) => {
    const safe = Math.max(0, Math.trunc(Number(seconds || 0)));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleResumePausedTest = () => {
    if (!pausedTest || !Array.isArray(pausedTest.questions)) return;
    setQuizQuestions(pausedTest.questions);
    setResumeRequested(true);
    router.push("/quiz");
  };

  const handleDiscardPausedTest = async () => {
    clearPausedTest();
    try {
      await fetch("/api/paused-test", { method: "DELETE" });
    } catch {
      // Ignore network errors after local clear
    }
  };

  useEffect(() => {
    if (!user) return;
    setUserDetails(user);

    let active = true;
    const fetchStats = async () => {
      try {
<<<<<<< HEAD
        // Prefer authoritative dual-ranking backend endpoint.
=======
        // Prefer authoritative backend calculation for both independent systems.
>>>>>>> main
        const res = await fetch("/api/stats/me", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as {
            accuracyStats: AccuracyRankedStudent;
            mindGateStats: MindGateRankedStudent;
          };
          if (active) {
            setAccuracyStats(data.accuracyStats);
            setMindGateStats(data.mindGateStats);
          }
          return;
        }

<<<<<<< HEAD
        // Fallback to upstream /api/user-stats endpoint (read-only personal standing).
        const legacyRes = await fetch("/api/user-stats", { cache: "no-store" });
        if (!legacyRes.ok) {
          throw new Error(`Failed to fetch stats (${legacyRes.status})`);
        }
        const legacyData = await legacyRes.json();
        const raw = legacyData?.stats as Record<string, unknown> | undefined;
=======
        // Read-only client fallback (never assigns unverified ranks).
        const doc = await appwriteServices
          .getUserStats(user.id)
          .catch((err) => {
            if (err?.code === 404) return null;
            throw err;
          });

        const raw = doc as Record<string, unknown> | null;
>>>>>>> main
        const input = {
          userId: user.id,
          displayName: user.fullName || user.username || "Student",
          totalCorrect: Number(raw?.question_corrected ?? 0),
          totalValidAttempts: Number(raw?.question_attempted ?? 0),
          easyCorrect: Number(raw?.easy_corrected ?? 0),
          easyAttempts: Number(raw?.easy_attempted ?? 0),
          mediumCorrect: Number(raw?.medium_corrected ?? 0),
          mediumAttempts: Number(raw?.medium_attempted ?? 0),
          hardCorrect: Number(raw?.hard_corrected ?? 0),
          hardAttempts: Number(raw?.hard_attempted ?? 0),
          testsAttempted: Number(raw?.test_attempted ?? 0),
        };
<<<<<<< HEAD
=======

>>>>>>> main
        if (active) {
          setAccuracyStats(buildAccuracyStanding(input));
          setMindGateStats(buildMindGateStanding(input, DEFAULT_MINDGATE_CONFIG));
        }
      } catch (error) {
<<<<<<< HEAD
        console.warn("Unable to load user stats:", error);
=======
        console.error("Error fetching stats:", error);
>>>>>>> main
        const empty = {
          userId: user.id,
          displayName: user.fullName || user.username || "Student",
          totalCorrect: 0,
          totalValidAttempts: 0,
        };
        if (active) {
          setAccuracyStats(buildAccuracyStanding(empty));
          setMindGateStats(buildMindGateStanding(empty, DEFAULT_MINDGATE_CONFIG));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

<<<<<<< HEAD
    const fetchRecentTests = async () => {
      const cached = mergeRemoteAndLocalAttempts([], user.id);
      if (cached.length > 0 && active) {
        setRecentTests(cached);
      }

      try {
        await syncPendingLocalAttempts(user.id);
        const res = await fetch("/api/test-attempts", { cache: "no-store" });
        if (res.ok && active) {
          const data = (await res.json()) as { attempts?: TestAttemptRecord[] };
          const remoteList = Array.isArray(data.attempts) ? data.attempts : [];
          setRecentTests(mergeRemoteAndLocalAttempts(remoteList, user.id));
        }
        await fetchStats();
      } catch (error) {
        console.error("Error fetching past tests:", error);
      } finally {
        if (active) setLoadingTests(false);
      }
    };

    const fetchRemotePausedTest = async () => {
      try {
        const res = await fetch("/api/paused-test", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (
          active &&
          data?.pausedTest &&
          Array.isArray(data.pausedTest.questions) &&
          data.pausedTest.questions.length > 0
        ) {
          setPausedTest(data.pausedTest);
        }
      } catch {
        // Keep localStorage draft intact if offline or unconfigured
      }
    };

    void fetchStats();
    void fetchRecentTests();
    void fetchRemotePausedTest();
    return () => {
      active = false;
    };
  }, [user, setPausedTest, setUserDetails]);
=======
    void fetchStats();
    return () => {
      active = false;
    };
  }, [user, setUserDetails]);
>>>>>>> main

  if (!isLoaded || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <Header />
        <div className="max-w-6xl mt-4 mx-auto text-center">
          <div className="animate-pulse">
            <div className="h-10 w-10 rounded-full mx-auto mb-4 border-b-2 border-white animate-spin"></div>
          </div>
        </div>
      </div>
    );
  }

  const attempts = accuracyStats?.totalValidAttempts ?? 0;
  const mgThreshold =
    mindGateStats?.minValidAttempts ?? DEFAULT_MINDGATE_CONFIG.minValidAttempts;
  const mgQualified = Boolean(mindGateStats?.qualified);
  const mgRemaining =
    mindGateStats?.attemptsRemaining ?? Math.max(0, mgThreshold - attempts);
  const mgProgressPct = Math.min(100, (attempts / Math.max(1, mgThreshold)) * 100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <Header />
      <div className="max-w-6xl mt-4 mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent mb-2">
            MindGATE
          </h1>
          <p className="text-lg text-gray-300">
            Your AI-powered companion for GATE success
          </p>
        </div>

<<<<<<< HEAD
        {/* Resume Paused Test Banner */}
        {pausedTest &&
          Array.isArray(pausedTest.questions) &&
          pausedTest.questions.length > 0 && (
            <Card className="mb-8 border-amber-500/50 bg-gradient-to-r from-amber-600/15 via-gray-800 to-gray-900 shadow-xl">
              <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-500/40 shrink-0">
                    <PauseCircle className="h-6 w-6 text-amber-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">
                      Resume Paused Test
                    </p>
                    <p className="text-sm text-gray-300">
                      Question {(pausedTest.currentQuestion ?? 0) + 1} of{" "}
                      {pausedTest.questions.length} •{" "}
                      {Object.keys(pausedTest.answers || {}).length} attempted •{" "}
                      <span className="text-amber-300 font-medium">
                        {formatRemainingTime(pausedTest.timeLeft)} remaining
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDiscardPausedTest}
                    className="bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Discard
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleResumePausedTest}
                    className="flex-1 sm:flex-initial bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0"
                  >
                    <Play className="h-4 w-4 mr-1.5" />
                    Resume Test
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
=======
        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {/* Valid Attempts */}
>>>>>>> main
          {loading ? (
            <Skeleton className="w-full h-24 bg-gradient-to-br from-blue-400 to-blue-700" />
          ) : (
            <Card className="bg-gradient-to-br from-blue-400 to-blue-700 border-blue-400 text-white shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100">Valid Attempts</p>
                    <p className="text-2xl font-bold">{attempts}</p>
                    <p className="text-xs text-blue-100/90">
                      {accuracyStats?.totalCorrect ?? 0} correct
                    </p>
                  </div>
                  <Target className="h-8 w-8 text-blue-200" />
                </div>
              </CardContent>
            </Card>
          )}

<<<<<<< HEAD
=======
          {/* Overall Accuracy (No qualification required) */}
>>>>>>> main
          {loading ? (
            <Skeleton className="w-full h-24 bg-gradient-to-br from-green-400 to-green-800" />
          ) : (
            <Card className="bg-gradient-to-br from-green-400 to-green-800 border-green-400 text-white shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100">Overall Accuracy</p>
                    <p className="text-2xl font-bold">
                      {formatAccuracy(accuracyStats?.accuracy ?? null)}
                    </p>
                    <p className="text-xs text-green-100/90">
                      {accuracyStats?.rank
                        ? `Accuracy Rank #${accuracyStats.rank}`
                        : "1 attempt to rank"}
                    </p>
                  </div>
                  <Trophy className="h-8 w-8 text-green-200" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tests Attempted */}
          {loading ? (
            <Skeleton className="w-full h-24 bg-gradient-to-br from-orange-400 to-orange-700" />
          ) : (
            <Card className="bg-gradient-to-br from-orange-400 to-orange-700 border-orange-500 text-white shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100">Tests Attempted</p>
                    <p className="text-2xl font-bold">
                      {mindGateStats?.testsAttempted ?? 0}
                    </p>
                  </div>
                  <Zap className="h-8 w-8 text-orange-200" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* MindGate Rank */}
          {loading ? (
            <Skeleton className="w-full h-24 bg-gradient-to-br from-purple-400 to-purple-800" />
          ) : (
            <Link href="/leaderboard" className="block">
              <Card className="h-full bg-gradient-to-br from-purple-400 to-purple-800 border-purple-500 text-white shadow-xl hover:brightness-110 transition">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100">MindGate Rank</p>
                      <p className="text-2xl font-bold">
                        {mgQualified && mindGateStats?.mindGateRank
                          ? `#${mindGateStats.mindGateRank}`
                          : "Unranked"}
                      </p>
                      <p className="text-xs text-purple-100/90">
                        {mgQualified
                          ? `Score: ${mindGateStats?.formattedMindGateScore}`
                          : `${attempts}/${mgThreshold} to qualify`}
                      </p>
                    </div>
                    <Sparkles className="h-8 w-8 text-purple-200" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          )}
        </div>

        {/* MindGate Ranking Breakdown & Qualification Progress */}
        {!loading && mindGateStats && (
          <Card className="mb-8 bg-gradient-to-br from-gray-800/90 to-gray-900/90 border-gray-700 shadow-xl">
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-400" />
                    <span className="text-sm font-semibold text-white">
                      MindGate Ranking Progress
                    </span>
                    <Badge
                      className={
                        mgQualified
                          ? "bg-emerald-500/20 text-emerald-200"
                          : "bg-amber-500/20 text-amber-200"
                      }
                    >
                      {mgQualified ? "Qualified" : "Not Qualified"}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-300">
                    {mgQualified
                      ? `MindGate Score: ${mindGateStats.formattedMindGateScore} / 100 across Overall, Easy, Medium, Hard accuracy & valid attempts.`
                      : `Complete ${mgRemaining} more valid ${
                          mgRemaining === 1 ? "attempt" : "attempts"
                        } (${attempts}/${mgThreshold}) to qualify for MindGate Ranking. Your Accuracy-Based Ranking requires no minimum threshold.`}
                  </p>
                </div>
                <Link href="/leaderboard">
                  <Button className="bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0 whitespace-nowrap">
                    <Trophy className="mr-2 h-4 w-4" />
                    View Leaderboards
                  </Button>
                </Link>
              </div>

              {!mgQualified && (
                <Progress value={mgProgressPct} className="h-2 bg-gray-700" />
              )}

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg border border-gray-700 bg-gray-950/60 p-3">
                  <p className="text-xs text-emerald-300">Easy Accuracy</p>
                  <p className="text-lg font-bold text-white">
                    {mindGateStats.easy.formattedAccuracy}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {mindGateStats.easy.correct}/{mindGateStats.easy.attempted}
                  </p>
                </div>
                <div className="rounded-lg border border-gray-700 bg-gray-950/60 p-3">
                  <p className="text-xs text-yellow-300">Medium Accuracy</p>
                  <p className="text-lg font-bold text-white">
                    {mindGateStats.medium.formattedAccuracy}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {mindGateStats.medium.correct}/{mindGateStats.medium.attempted}
                  </p>
                </div>
                <div className="rounded-lg border border-gray-700 bg-gray-950/60 p-3">
                  <p className="text-xs text-red-300">Hard Accuracy</p>
                  <p className="text-lg font-bold text-white">
                    {mindGateStats.hard.formattedAccuracy}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {mindGateStats.hard.correct}/{mindGateStats.hard.attempted}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 hover:shadow-lg hover:shadow-amber-400/20 transition-all duration-300 cursor-pointer group">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-r from-amber-400 to-amber-600 rounded-lg group-hover:scale-110 transition-transform">
                  <Brain className="h-6 w-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-white">
                    AI Practice Session
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    Generate custom questions with AI
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-300 mb-4">
                Create personalized practice sessions with AI-generated
                questions tailored to your chosen topics, difficulty level, and
                engineering stream.
              </p>
              <Link href="/practice">
                <Button className="w-full bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-400/90 hover:to-amber-600/90 text-white border-0">
                  Start AI Practice
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 hover:shadow-lg hover:shadow-blue-400/20 transition-all duration-300 cursor-pointer group">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-r from-blue-400 to-blue-600 rounded-lg group-hover:scale-110 transition-transform">
                  <BookOpen className="h-6 w-6 text-white" />
                </div>

                <div>
                  <CardTitle className="text-white">
                    Previous Year Papers
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    Practice with real GATE questions
                  </CardDescription>
                </div>
                <Badge className="bg-orange-500 p-2 text-white">
                  Coming Soon
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-300 mb-4">
                Access and practice with authentic GATE questions from previous
                years, organized by year and engineering stream.
              </p>
              <Link href={"/dashboard"}>
                <Button
                  disabled
                  className="w-full bg-gradient-to-r from-blue-400 to-blue-600 hover:from-blue-400/90 hover:to-blue-600/90 text-white border-0"
                >
                  Browse Papers
                </Button>
              </Link>
              <a
                href="https://gate2027.iitm.ac.in/mock_test_links"
                target="_blank"
                rel="noopener noreferrer"
                className="block mt-2"
              >
                <Button
                  variant="outline"
                  className="w-full bg-gray-800 border-blue-500/40 text-blue-300 hover:bg-gray-700 hover:text-blue-200"
                >
                  Official GATE 2027 Mock Test Links
                </Button>
              </a>
            </CardContent>
          </Card>
        </div>

        {/* Recent Past Tests */}
        <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2 text-white">
              <Clock className="h-5 w-5 text-amber-400" />
              Past Tests & Solutions
            </CardTitle>
            <Link href="/past-tests">
              <Button
                variant="outline"
                size="sm"
                className="bg-gray-800 border-amber-500/40 text-amber-300 hover:bg-gray-700 hover:text-amber-200"
              >
                View All Past Tests
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {loadingTests ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full bg-gray-700" />
                <Skeleton className="h-16 w-full bg-gray-700" />
              </div>
            ) : recentTests.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <p className="text-sm text-gray-400">
                  You haven&apos;t completed any tests yet. Take a practice test
                  to see your solved problems and solutions here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentTests.slice(0, 5).map((attempt) => (
                  <Link
                    key={attempt.id}
                    href="/past-tests"
                    className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gradient-to-r from-gray-700 to-gray-600 rounded-lg border border-gray-600 hover:border-amber-500/50 transition-colors"
                  >
                    <div>
                      <p className="font-medium text-white">
                        {attempt.topics.join(", ") || "Practice Session"}
                      </p>
                      <p className="text-sm text-gray-300">
                        Solved {attempt.correctCount}/{attempt.totalQuestions}{" "}
                        questions • {attempt.accuracy}% accuracy •{" "}
                        {new Date(attempt.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge className="bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0">
                      {attempt.stream}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
