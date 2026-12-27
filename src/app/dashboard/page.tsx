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
import {
  BookOpen,
  Brain,
  Clock,
  PauseCircle,
  Play,
  Target,
  Trash2,
  Trophy,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Header from "../_components/Header/page";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@clerk/nextjs";
import useZustandStore from "../store/quizZustandStore";
import type { TestAttemptRecord } from "@/lib/test-attempts";
import {
  mergeRemoteAndLocalAttempts,
  syncPendingLocalAttempts,
} from "@/lib/local-test-attempts";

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
  const [stats, setStats] = useState({
    questionsAttempted: 0,
    correctAnswers: 0,
    accuracy: 0,
    testattempted: 0,
    rank: 0,
  });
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

    const fetchStats = async () => {
      try {
        const res = await fetch("/api/user-stats", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`Failed to fetch stats (${res.status})`);
        }
        const data = await res.json();
        const userStats = data?.stats;
        const attempted = Number(userStats?.question_attempted || 0);
        const corrected = Number(userStats?.question_corrected || 0);
        setStats({
          questionsAttempted: attempted,
          correctAnswers: corrected,
          accuracy:
            attempted > 0 && corrected > 0
              ? Math.round((corrected / attempted) * 100)
              : 0,
          testattempted: Number(userStats?.test_attempted || 0),
          rank: Number(userStats?.global_rank || 0),
        });
      } catch (error) {
        console.warn("Unable to load user stats:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchRecentTests = async () => {
      const cached = mergeRemoteAndLocalAttempts([], user.id);
      if (cached.length > 0) {
        setRecentTests(cached);
      }

      try {
        await syncPendingLocalAttempts(user.id);
        const res = await fetch("/api/test-attempts", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { attempts?: TestAttemptRecord[] };
          const remoteList = Array.isArray(data.attempts) ? data.attempts : [];
          setRecentTests(mergeRemoteAndLocalAttempts(remoteList, user.id));
        }
        await fetchStats();
      } catch (error) {
        console.error("Error fetching past tests:", error);
      } finally {
        setLoadingTests(false);
      }
    };

    // Check cross-device paused draft in Appwrite (if Test_Details is configured)
    const fetchRemotePausedTest = async () => {
      try {
        const res = await fetch("/api/paused-test", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (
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

    fetchStats();
    fetchRecentTests();
    fetchRemotePausedTest();
  }, [user, setPausedTest, setUserDetails]);

  if (!isLoaded || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <Header />
        <div className="max-w-6xl mt-4 mx-auto text-center">
          <div className="animate-pulse">
            <div className="h-10 w-10  rounded-full mx-auto mb-4 border-b-2 border-white  animate-spin"></div>
          </div>
        </div>
      </div>
    );
  }

  // Prefer User_stats (preserves pre-Test_Details history and updates in O(1)),
  // falling back to local/recorded Past Tests when User_stats has no entries yet.
  const recordedQuestionsAttempted = recentTests.reduce(
    (sum, t) => sum + t.attemptedCount,
    0
  );
  const recordedTotalQuestions = recentTests.reduce(
    (sum, t) => sum + t.totalQuestions,
    0
  );
  const recordedCorrect = recentTests.reduce(
    (sum, t) => sum + t.correctCount,
    0
  );
  const hasStoredStats =
    stats.testattempted > 0 || stats.questionsAttempted > 0;
  const displayQuestionsAttempted = hasStoredStats
    ? stats.questionsAttempted
    : !loadingTests
    ? recordedQuestionsAttempted
    : stats.questionsAttempted;
  const displayAccuracy = hasStoredStats
    ? stats.accuracy
    : !loadingTests
    ? recordedTotalQuestions > 0
      ? Math.round((recordedCorrect / recordedTotalQuestions) * 100)
      : 0
    : stats.accuracy;
  const displayTestAttempted = hasStoredStats
    ? stats.testattempted
    : !loadingTests
    ? recentTests.length
    : stats.testattempted;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <Header />
      <div className="max-w-6xl mt-4 mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-amber-400  to-amber-600 bg-clip-text text-transparent mb-2">
            MindGATE
          </h1>
          <p className="text-lg text-gray-300">
            Your AI-powered companion for GATE success
          </p>
        </div>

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

        {/* Stats Cards */}
        {/* Questions Attempted*/}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {loading ? (
            <Skeleton className="w-full bg-gradient-to-br from-blue-400 to-blue-700">
              <div className="flex items-center justify-between p-4">
                <p className="text-blue-100">Questions Attempted</p>

                <Target className="h-8 w-8 text-blue-200" />
              </div>
            </Skeleton>
          ) : (
            <Card className="bg-gradient-to-br from-blue-400 to-blue-700  border-blue-400 text-white shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100">Questions Attempted</p>
                    <p className="text-2xl font-bold">
                      {displayQuestionsAttempted}
                    </p>
                  </div>
                  <Target className="h-8 w-8 text-blue-200" />
                </div>
              </CardContent>
            </Card>
          )}
          {/*Accuracy */}
          {loading ? (
            <Skeleton className="w-full bg-gradient-to-br from-green-400 to-green-800">
              <div className="flex items-center justify-between p-4">
                <p className="text-green-100">Accuracy</p>
                <Trophy className="h-8 w-8 text-green-200" />
              </div>
            </Skeleton>
          ) : (
            <Card className="bg-gradient-to-br from-green-400  to-green-800 border-green-400 text-white shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100">Accuracy</p>
                    <p className="text-2xl font-bold">
                      {displayAccuracy ? `${displayAccuracy}%` : "N/A"}
                    </p>
                  </div>
                  <Trophy className="h-8 w-8 text-green-200" />
                </div>
              </CardContent>
            </Card>
          )}
          {/* Total Test Attempted*/}

          {loading ? (
            <Skeleton className="w-full bg-gradient-to-br from-orange-400  to-orange-700">
              <div className="flex items-center justify-between p-4">
                <p className="text-orange-100">Test Attempted</p>
                <Zap className="h-8 w-8 text-orange-200" />
              </div>
            </Skeleton>
          ) : (
            <Card className="bg-gradient-to-br from-orange-400  to-orange-700 border-orange-500 text-white shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100">Test Attempted</p>
                    <p className="text-2xl font-bold">{displayTestAttempted}</p>
                  </div>
                  <Zap className="h-8 w-8 text-orange-200" />
                </div>
              </CardContent>
            </Card>
          )}
          {/* Global Rank */}

          {loading ? (
            <Skeleton className="w-full bg-gradient-to-br from-purple-400  to-purple-800">
              <div className="flex items-center justify-between p-4">
                <p className="text-purple-100">Global Rank</p>
                <Trophy className="h-8 w-8 text-purple-200" />
              </div>
            </Skeleton>
          ) : (
            <Card className="bg-gradient-to-br from-purple-400  to-purple-800 border-purple-500 text-white shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100">Global Rank</p>
                    <p className="text-2xl font-bold">
                      {stats?.rank ? `#${stats.rank}` : "N/A"}
                    </p>
                  </div>
                  <Trophy className="h-8 w-8 text-purple-200" />
                </div>
              </CardContent>
            </Card>
          )}
        </div>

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
