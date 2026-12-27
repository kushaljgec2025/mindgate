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
import appwriteServices from "@/appwrite/config";
import {
  buildAccuracyStanding,
  buildMindGateStanding,
  DEFAULT_MINDGATE_CONFIG,
  formatAccuracy,
  type AccuracyRankedStudent,
  type MindGateRankedStudent,
} from "@/lib/ranking";
import { useUser } from "@clerk/nextjs";
import { BookOpen, Brain, Clock, Sparkles, Target, Trophy, Zap } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import Header from "../_components/Header/page";
import useZustandStore from "../store/quizZustandStore";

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

  const [accuracyStats, setAccuracyStats] =
    useState<AccuracyRankedStudent | null>(null);
  const [mindGateStats, setMindGateStats] =
    useState<MindGateRankedStudent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setUserDetails(user);

    let active = true;
    const fetchStats = async () => {
      try {
        // Prefer authoritative backend calculation for both independent systems.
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

        // Read-only client fallback (never assigns unverified ranks).
        const doc = await appwriteServices
          .getUserStats(user.id)
          .catch((err) => {
            if (err?.code === 404) return null;
            throw err;
          });

        const raw = doc as Record<string, unknown> | null;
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

        if (active) {
          setAccuracyStats(buildAccuracyStanding(input));
          setMindGateStats(buildMindGateStanding(input, DEFAULT_MINDGATE_CONFIG));
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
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

    void fetchStats();
    return () => {
      active = false;
    };
  }, [user, setUserDetails]);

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

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {/* Valid Attempts */}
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

          {/* Overall Accuracy (No qualification required) */}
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
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Clock className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities?.map((activity, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-700 to-gray-600 rounded-lg border border-gray-600"
                >
                  <div>
                    <p className="font-medium text-white">{activity?.title}</p>
                    <p className="text-sm text-gray-300">
                      {activity?.description}
                    </p>
                  </div>
                  <Badge
                    className={`bg-gradient-to-r ${activity?.badgeGradient} text-white border-0`}
                  >
                    {activity?.badge}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
