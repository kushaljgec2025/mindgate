"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "../_components/Header/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@clerk/nextjs";
import {
  mergeRemoteAndLocalAttempts,
  syncPendingLocalAttempts,
} from "@/lib/local-test-attempts";
import type { TestAttemptRecord } from "@/lib/test-attempts";
import MathText from "@/components/MathText";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Lightbulb,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function PastTestsPage() {
  const { user, isLoaded } = useUser();
  const [attempts, setAttempts] = useState<TestAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<"all" | "solved" | "unsolved">(
    "all"
  );

  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;

    const cached = mergeRemoteAndLocalAttempts([], user.id);
    if (cached.length > 0) {
      setAttempts(cached);
      setExpandedId(cached[0].id);
      setLoading(false);
    }

    const loadAttempts = async () => {
      try {
        await syncPendingLocalAttempts(user.id);
        const res = await fetch("/api/test-attempts", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Failed to load past tests");
        }
        const data = (await res.json()) as { attempts?: TestAttemptRecord[] };
        if (!active) return;
        const remoteList = Array.isArray(data.attempts) ? data.attempts : [];
        const merged = mergeRemoteAndLocalAttempts(remoteList, user.id);
        setAttempts(merged);
        if (merged.length > 0) {
          setExpandedId((prev) => prev ?? merged[0].id);
        }
      } catch (err) {
        if (!active) return;
        if (cached.length === 0) {
          setError(
            err instanceof Error ? err.message : "Could not load past tests"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadAttempts();
    return () => {
      active = false;
    };
  }, [isLoaded, user]);

  const totalTests = attempts.length;
  const totalSolved = attempts.reduce((sum, a) => sum + a.correctCount, 0);
  const totalQuestions = attempts.reduce((sum, a) => sum + a.totalQuestions, 0);
  const overallAccuracy =
    totalQuestions > 0 ? Math.round((totalSolved / totalQuestions) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <Header />
      <div className="max-w-6xl mx-auto mt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-300 hover:text-white hover:bg-gray-800"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
                Past Tests & Solutions
              </h1>
              <p className="text-sm text-gray-400">
                Review every test attempt, your selected answers, and full
                solutions
              </p>
            </div>
          </div>

          <Link href="/practice">
            <Button className="bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-400/90 hover:to-amber-600/90 text-white border-0">
              Take New Test
            </Button>
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 text-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Tests Completed</p>
                <p className="text-2xl font-bold">{totalTests}</p>
              </div>
              <History className="h-8 w-8 text-amber-400" />
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 text-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Problems Solved</p>
                <p className="text-2xl font-bold">
                  {totalSolved}{" "}
                  <span className="text-sm font-normal text-gray-400">
                    / {totalQuestions}
                  </span>
                </p>
              </div>
              <Target className="h-8 w-8 text-green-400" />
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 text-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Overall Accuracy</p>
                <p className="text-2xl font-bold">
                  {totalQuestions > 0 ? `${overallAccuracy}%` : "N/A"}
                </p>
              </div>
              <Trophy className="h-8 w-8 text-blue-400" />
            </CardContent>
          </Card>
        </div>

        {loading && (
          <div className="space-y-4">
            <Skeleton className="h-28 w-full bg-gray-800" />
            <Skeleton className="h-28 w-full bg-gray-800" />
          </div>
        )}

        {!loading && error && (
          <Card className="bg-red-950/30 border-red-700/50 text-red-200">
            <CardContent className="p-6 text-center">{error}</CardContent>
          </Card>
        )}

        {!loading && !error && attempts.length === 0 && (
          <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 text-center">
            <CardContent className="p-10 space-y-4">
              <History className="h-12 w-12 text-amber-400 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-white">
                  No past tests recorded yet
                </h2>
                <p className="text-sm text-gray-400">
                  Complete an AI Practice Session and your attempt, solved
                  problems, and solutions will appear here automatically.
                </p>
              </div>
              <Link href="/practice">
                <Button className="bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0">
                  Start Practice Session
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {!loading && !error && attempts.length > 0 && (
          <div className="space-y-4">
            {attempts.map((attempt, index) => {
              const isExpanded = expandedId === attempt.id;
              const filteredQuestions = attempt.questions.filter((q) => {
                if (filterMode === "solved") return q.isCorrect;
                if (filterMode === "unsolved") return !q.isCorrect;
                return true;
              });

              return (
                <Card
                  key={attempt.id}
                  className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl"
                >
                  <CardHeader
                    className="cursor-pointer select-none"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : attempt.id)
                    }
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle className="text-lg text-white">
                            Test #{attempts.length - index} • {attempt.stream}
                          </CardTitle>
                          <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            {attempt.difficulty}
                          </Badge>
                          <Badge
                            className={
                              attempt.accuracy >= 70
                                ? "bg-green-500/20 text-green-300 border border-green-500/40"
                                : attempt.accuracy >= 40
                                ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40"
                                : "bg-red-500/20 text-red-300 border border-red-500/40"
                            }
                          >
                            {attempt.correctCount}/{attempt.totalQuestions}{" "}
                            Solved ({attempt.accuracy}%)
                          </Badge>
                        </div>
                        <CardDescription className="flex flex-wrap items-center gap-3 text-gray-400">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDate(attempt.createdAt)}
                          </span>
                          <span>•</span>
                          <span>
                            Topics: {attempt.topics.join(", ") || "General"}
                          </span>
                          <span>•</span>
                          <span>
                            Attempted: {attempt.attemptedCount}/
                            {attempt.totalQuestions}
                          </span>
                        </CardDescription>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-gray-300 hover:text-white hover:bg-gray-700"
                      >
                        {isExpanded ? (
                          <>
                            Hide Solutions
                            <ChevronUp className="h-4 w-4 ml-1" />
                          </>
                        ) : (
                          <>
                            View Problems & Solutions
                            <ChevronDown className="h-4 w-4 ml-1" />
                          </>
                        )}
                      </Button>
                    </div>
                  </CardHeader>

                  {isExpanded && (
                    <CardContent className="border-t border-gray-700 pt-5 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-gray-300">
                          Problem-by-Problem Review
                        </p>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant={filterMode === "all" ? "default" : "outline"}
                            onClick={() => setFilterMode("all")}
                            className={
                              filterMode === "all"
                                ? "bg-amber-500 text-white hover:bg-amber-600"
                                : "bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700"
                            }
                          >
                            All ({attempt.questions.length})
                          </Button>
                          <Button
                            size="sm"
                            variant={
                              filterMode === "solved" ? "default" : "outline"
                            }
                            onClick={() => setFilterMode("solved")}
                            className={
                              filterMode === "solved"
                                ? "bg-green-600 text-white hover:bg-green-700"
                                : "bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700"
                            }
                          >
                            Solved ({attempt.correctCount})
                          </Button>
                          <Button
                            size="sm"
                            variant={
                              filterMode === "unsolved" ? "default" : "outline"
                            }
                            onClick={() => setFilterMode("unsolved")}
                            className={
                              filterMode === "unsolved"
                                ? "bg-red-600 text-white hover:bg-red-700"
                                : "bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700"
                            }
                          >
                            Incorrect / Skipped (
                            {attempt.totalQuestions - attempt.correctCount})
                          </Button>
                        </div>
                      </div>

                      {filteredQuestions.length === 0 ? (
                        <p className="text-sm text-gray-400 py-4 text-center">
                          No questions match this filter.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {filteredQuestions.map((q, qIndex) => {
                            const isUnattempted = q.selectedAnswer === null;

                            return (
                              <div
                                key={`${attempt.id}-q-${qIndex}`}
                                className="rounded-lg border border-gray-700 bg-gray-900/60 p-4 space-y-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge className="bg-gray-700 text-gray-200 border-0">
                                      Q{qIndex + 1}
                                    </Badge>
                                    <Badge className="bg-amber-500/20 text-amber-300 border-0">
                                      {q.topic}
                                    </Badge>
                                    <Badge className="bg-gray-700/80 text-gray-300 border-0">
                                      {q.difficulty}
                                    </Badge>
                                  </div>

                                  {q.isCorrect ? (
                                    <Badge className="bg-green-600/20 text-green-300 border border-green-500/40 inline-flex items-center gap-1">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Solved
                                    </Badge>
                                  ) : isUnattempted ? (
                                    <Badge className="bg-gray-600/30 text-gray-300 border border-gray-500/40">
                                      Not Attempted
                                    </Badge>
                                  ) : (
                                    <Badge className="bg-red-600/20 text-red-300 border border-red-500/40 inline-flex items-center gap-1">
                                      <XCircle className="h-3.5 w-3.5" />
                                      Incorrect
                                    </Badge>
                                  )}
                                </div>

                                <p className="text-white font-medium leading-relaxed">
                                  <MathText text={q.question} />
                                </p>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {q.options.map((opt, optIdx) => {
                                    const isCorrectOpt = optIdx === q.correct;
                                    const isUserChoice =
                                      optIdx === q.selectedAnswer;

                                    let optStyle =
                                      "bg-gray-800/70 border-gray-700 text-gray-300";
                                    if (isCorrectOpt) {
                                      optStyle =
                                        "bg-green-600/20 border-green-500/50 text-green-200";
                                    } else if (isUserChoice) {
                                      optStyle =
                                        "bg-red-600/20 border-red-500/50 text-red-200";
                                    }

                                    return (
                                      <div
                                        key={optIdx}
                                        className={`p-2.5 rounded border text-sm flex items-center justify-between gap-2 ${optStyle}`}
                                      >
                                        <span>
                                          <MathText text={opt} />
                                        </span>
                                        <span className="text-xs font-medium shrink-0">
                                          {isCorrectOpt && isUserChoice
                                            ? "Your Answer ✓"
                                            : isCorrectOpt
                                            ? "Correct Answer"
                                            : isUserChoice
                                            ? "Your Attempt"
                                            : ""}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>

                                <div className="rounded-md bg-amber-500/10 border border-amber-500/30 p-3 flex items-start gap-2.5">
                                  <Lightbulb className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                                  <div className="text-sm">
                                    <p className="font-medium text-amber-300 mb-0.5">
                                      Solution:
                                    </p>
                                    <p className="text-amber-100 leading-relaxed">
                                      {q.explanation ? (
                                        <MathText text={q.explanation} />
                                      ) : (
                                        "No explanation provided."
                                      )}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
