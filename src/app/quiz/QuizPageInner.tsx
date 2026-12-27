"use client";

import useZustandStore from "../store/quizZustandStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  calculateAccuracy,
  formatAccuracy,
  type AccuracyRankedStudent,
  type MindGateRankedStudent,
} from "@/lib/ranking";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Clock,
  Lightbulb,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import Stopwatch from "../_components/Stopwatch";

type Question = {
  id?: number;
  questionId?: string;
  question: string;
  options: string[];
  correct: number;
  topic: string;
  explanation: string;
  difficulty: "Easy" | "Medium" | "Hard";
};

type SubmitSummary = {
  validAttempts: number;
  validCorrect: number;
  accuracy: number | null;
  ignoredUnanswered: number;
  ignoredDuplicates: number;
  ignoredInvalid: number;
};

export default function QuizPageInner() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState<string>("");
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<number, number>>({});
  const [showResult, setShowResult] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [serverSummary, setServerSummary] = useState<SubmitSummary | null>(null);
  const [accuracyStats, setAccuracyStats] =
    useState<AccuracyRankedStudent | null>(null);
  const [mindGateStats, setMindGateStats] =
    useState<MindGateRankedStudent | null>(null);
  const [difficultyPersisted, setDifficultyPersisted] = useState<boolean>(true);
  const hasSubmittedSessionRef = useRef(false);

  const quizQuestions: Question[] = useZustandStore(
    (state) => state.QuizQuestions
  );
  const sessionToken: string | null = useZustandStore(
    (state) => state.sessionToken
  );

  const localValidAttempts = Object.keys(submittedAnswers).length;
  const localScore = Object.entries(submittedAnswers).reduce(
    (acc, [idxStr, selectedIdx]) => {
      const q = quizQuestions[Number(idxStr)];
      return q && selectedIdx === q.correct ? acc + 1 : acc;
    },
    0
  );

  const isCurrentSubmitted = submittedAnswers[currentQuestion] !== undefined;
  const displayedSelection = isCurrentSubmitted
    ? String(submittedAnswers[currentQuestion])
    : draftAnswer;

  const handleAnswerSubmit = () => {
    if (isCurrentSubmitted || draftAnswer === "") return;
    const answerIndex = Number.parseInt(draftAnswer, 10);
    const question = quizQuestions[currentQuestion];
    if (
      !question ||
      !Number.isInteger(answerIndex) ||
      answerIndex < 0 ||
      answerIndex >= question.options.length
    ) {
      return;
    }

    setSubmittedAnswers((prev) => {
      if (prev[currentQuestion] !== undefined) return prev;
      return { ...prev, [currentQuestion]: answerIndex };
    });
  };

  const finalizeQuiz = useCallback(
    async (answersSnapshot: Record<number, number>) => {
      if (hasSubmittedSessionRef.current) return;
      hasSubmittedSessionRef.current = true;
      setShowResult(true);
      setSubmitError(null);

      // Submit ONLY valid answered questions (unanswered questions excluded).
      const answerItems = quizQuestions
        .map((q, idx) => {
          const selected = answersSnapshot[idx];
          if (selected === undefined) return null;
          return {
            questionId: q.questionId ?? "",
            selectedIndex: selected,
          };
        })
        .filter(
          (item): item is { questionId: string; selectedIndex: number } =>
            item !== null && Boolean(item.questionId)
        );

      if (answerItems.length === 0) {
        setSubmitError(
          "No questions were answered, so no attempts were recorded."
        );
        return;
      }

      if (!sessionToken) {
        setSubmitError(
          "Missing server quiz session token. Start a new session from Practice to record verified rankings."
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await fetch("/api/quiz/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionToken,
            answers: answerItems,
          }),
        });

        const payload = await res.json();

        if (!res.ok) {
          if (payload?.submission) {
            setServerSummary(payload.submission);
          }
          setSubmitError(
            payload?.error ?? "Unable to save verified quiz results."
          );
          toast.error(payload?.error ?? "Failed to record quiz stats.");
          return;
        }

        setServerSummary(payload.submission);
        setAccuracyStats(payload.accuracyStats ?? null);
        setMindGateStats(payload.mindGateStats ?? null);
        setDifficultyPersisted(Boolean(payload.difficultyPersisted ?? true));
        toast.success("Quiz verified and both leaderboards updated!");
      } catch (error) {
        console.error("Quiz submission error:", error);
        setSubmitError("Network error while submitting quiz results.");
        toast.error("Network error submitting quiz results.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [quizQuestions, sessionToken]
  );

  const handleNext = () => {
    if (currentQuestion < quizQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setDraftAnswer("");
    } else {
      void finalizeQuiz(submittedAnswers);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
      setDraftAnswer("");
    }
  };

  const handleTimeUp = useCallback(() => {
    void finalizeQuiz(submittedAnswers);
  }, [finalizeQuiz, submittedAnswers]);

  const progress =
    quizQuestions.length > 0
      ? ((currentQuestion + 1) / quizQuestions.length) * 100
      : 0;

  const question = quizQuestions?.[currentQuestion];

  if (!quizQuestions || quizQuestions.length === 0 || !question) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4 text-center">
        <div className="text-white text-lg">No active quiz session found.</div>
        <Link href="/practice">
          <Button className="bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0">
            Start a New Practice Session
          </Button>
        </Link>
      </div>
    );
  }

  if (showResult) {
    const displayedCorrect = serverSummary?.validCorrect ?? localScore;
    const displayedAttempts = serverSummary?.validAttempts ?? localValidAttempts;
    const displayedAccuracy =
      serverSummary !== null
        ? serverSummary.accuracy
        : calculateAccuracy(displayedCorrect, displayedAttempts);

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <div className="max-w-3xl mx-auto">
          <Card className="text-center bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-2xl">
            <CardHeader>
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 rounded-full flex items-center justify-center mb-4">
                <Trophy className="h-8 w-8 text-white" />
              </div>
              <CardTitle className="text-2xl text-white">
                Quiz Completed!
              </CardTitle>
              <p className="text-xs text-gray-400">
                Session Accuracy = (Correct / Valid Attempts) × 100
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              {isSubmitting && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-sm text-amber-200">
                  Verifying answers and updating Accuracy-Based & MindGate
                  leaderboards...
                </div>
              )}

              {submitError && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-left text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>{submitError}</span>
                </div>
              )}

              {!difficultyPersisted && !submitError && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-left text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    Overall stats saved, but Appwrite <code>USER_STATS</code>{" "}
                    needs the 6 optional per-difficulty columns to persist
                    Easy/Medium/Hard breakdowns.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="p-4 bg-gradient-to-r from-green-500 to-green-700 rounded-lg">
                  <p className="text-2xl font-bold text-white">
                    {displayedCorrect}
                  </p>
                  <p className="text-xs text-green-100">Correct Answers</p>
                </div>
                <div className="p-4 bg-gradient-to-r from-indigo-500 to-indigo-700 rounded-lg">
                  <p className="text-2xl font-bold text-white">
                    {displayedAttempts}
                  </p>
                  <p className="text-xs text-indigo-100">Valid Attempts</p>
                </div>
                <div className="p-4 bg-gradient-to-r from-blue-500 to-blue-700 rounded-lg">
                  <p className="text-2xl font-bold text-white">
                    {formatAccuracy(displayedAccuracy)}
                  </p>
                  <p className="text-xs text-blue-100">Session Accuracy</p>
                </div>
              </div>

              {serverSummary &&
                (serverSummary.ignoredUnanswered > 0 ||
                  serverSummary.ignoredDuplicates > 0 ||
                  serverSummary.ignoredInvalid > 0) && (
                  <p className="text-xs text-gray-400">
                    Excluded from count: {serverSummary.ignoredUnanswered}{" "}
                    unanswered, {serverSummary.ignoredDuplicates} duplicate,{" "}
                    {serverSummary.ignoredInvalid} invalid.
                  </p>
                )}

              {/* Two Independent Standing Cards */}
              {(accuracyStats || mindGateStats) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                  {/* Accuracy-Based Standing (NO qualification status) */}
                  {accuracyStats && (
                    <div className="rounded-lg border border-blue-500/30 bg-blue-950/20 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium text-blue-200">
                        <Target className="h-4 w-4 text-blue-400" />
                        Accuracy-Based Ranking
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                        <div>
                          <p className="text-gray-400">Rank</p>
                          <p className="text-lg font-bold text-blue-300">
                            {accuracyStats.rank !== null
                              ? `#${accuracyStats.rank}`
                              : "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-400">Overall Accuracy</p>
                          <p className="text-lg font-bold text-white">
                            {accuracyStats.formattedAccuracy}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-400">Correct</p>
                          <p className="font-semibold text-gray-200">
                            {accuracyStats.totalCorrect}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-400">Total Attempts</p>
                          <p className="font-semibold text-gray-200">
                            {accuracyStats.totalValidAttempts}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* MindGate Standing */}
                  {mindGateStats && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm font-medium text-amber-200">
                          <Sparkles className="h-4 w-4 text-amber-400" />
                          MindGate Ranking
                        </span>
                        <Badge
                          className={
                            mindGateStats.qualified
                              ? "bg-emerald-500/20 text-emerald-200 text-[10px]"
                              : "bg-amber-500/20 text-amber-200 text-[10px]"
                          }
                        >
                          {mindGateStats.qualified
                            ? "Qualified"
                            : "Not Qualified"}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                        <div>
                          <p className="text-gray-400">MindGate Rank</p>
                          <p className="text-lg font-bold text-amber-300">
                            {mindGateStats.qualified &&
                            mindGateStats.mindGateRank
                              ? `#${mindGateStats.mindGateRank}`
                              : "Unranked"}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-400">Score</p>
                          <p className="text-lg font-bold text-white">
                            {mindGateStats.formattedMindGateScore}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-center">
                        <div className="rounded bg-gray-900/70 p-1.5">
                          <span className="text-emerald-300">E: </span>
                          {mindGateStats.easy.formattedAccuracy}
                        </div>
                        <div className="rounded bg-gray-900/70 p-1.5">
                          <span className="text-yellow-300">M: </span>
                          {mindGateStats.medium.formattedAccuracy}
                        </div>
                        <div className="rounded bg-gray-900/70 p-1.5">
                          <span className="text-red-300">H: </span>
                          {mindGateStats.hard.formattedAccuracy}
                        </div>
                      </div>
                      {!mindGateStats.qualified && (
                        <div className="pt-1 space-y-1">
                          <Progress
                            value={
                              (mindGateStats.totalValidAttempts /
                                Math.max(1, mindGateStats.minValidAttempts)) *
                              100
                            }
                            className="h-1.5 bg-gray-800"
                          />
                          <p className="text-[11px] text-gray-300">
                            {mindGateStats.attemptsRemaining} more valid{" "}
                            {mindGateStats.attemptsRemaining === 1
                              ? "attempt"
                              : "attempts"}{" "}
                            to qualify ({mindGateStats.totalValidAttempts}/
                            {mindGateStats.minValidAttempts})
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2 text-left">
                <p className="font-medium text-white">Performance Breakdown:</p>
                {quizQuestions.map((q, index) => {
                  const chosen = submittedAnswers[index];
                  const answered = chosen !== undefined;
                  const correct = answered && chosen === q.correct;
                  return (
                    <div
                      key={q.questionId ?? index}
                      className="flex items-center justify-between p-2 bg-gray-700/50 rounded border border-gray-600"
                    >
                      <span className="text-sm text-gray-300">
                        Q{index + 1}: {q.topic}{" "}
                        <span className="text-xs text-gray-400">
                          ({q.difficulty})
                        </span>
                      </span>
                      {!answered ? (
                        <Badge className="bg-gray-600 text-gray-200 text-xs">
                          Unanswered
                        </Badge>
                      ) : correct ? (
                        <CheckCircle className="h-4 w-4 text-green-400" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-400" />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link href="/leaderboard" className="flex-1 min-w-[140px]">
                  <Button
                    variant="outline"
                    className="w-full bg-gray-700 border-amber-500/40 text-amber-200 hover:bg-gray-600"
                  >
                    <Trophy className="mr-2 h-4 w-4" />
                    Leaderboards
                  </Button>
                </Link>
                <Link href="/practice" className="flex-1 min-w-[140px]">
                  <Button
                    variant="outline"
                    className="w-full bg-gray-600 border-gray-600 text-white"
                  >
                    Practice Again
                  </Button>
                </Link>
                <Link href="/dashboard" className="flex-1 min-w-[140px]">
                  <Button className="w-full bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0">
                    Dashboard
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex gap-4 items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/practice">
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-300 hover:text-white hover:bg-gray-800"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
                AI Practice Quiz
              </h1>
              <div className="flex items-center gap-4 mt-2 text-md text-gray-400">
                <span>
                  Question {currentQuestion + 1} of {quizQuestions.length}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col border border-amber-500 p-2 rounded-lg items-center gap-2">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-6 w-6 text-amber-400" />
              <Stopwatch
                initialTime={quizQuestions.length * 2 * 60}
                isRunning={!showResult}
                onTimeUp={handleTimeUp}
              />
            </div>
            <Badge className="text-sm font-bold text-amber-500">
              Score: {localScore}/{localValidAttempts}
            </Badge>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <Progress value={progress} className="h-2 bg-gray-700" />
        </div>

        {/* Question Card */}
        <Card className="mb-6 bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
          <CardHeader>
            <CardTitle className="text-lg leading-relaxed text-white">
              <div className="flex items-start gap-4">
                <Badge className="bg-gradient-to-r p-2 from-amber-400 to-amber-600 text-white border-0">
                  {question.topic}
                </Badge>
                <Badge
                  className={`p-2 border-0 text-white ${
                    question.difficulty === "Easy"
                      ? "bg-gradient-to-r from-green-400 to-green-600"
                      : question.difficulty === "Medium"
                      ? "bg-gradient-to-r from-yellow-400 to-yellow-600"
                      : "bg-gradient-to-r from-red-400 to-red-600"
                  }`}
                >
                  {question.difficulty}
                </Badge>
              </div>
              <hr className="border-gray-600 my-4" />
              {question.question}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={displayedSelection}
              onValueChange={(value) => {
                if (!isCurrentSubmitted) {
                  setDraftAnswer(value);
                }
              }}
            >
              <div className="space-y-3">
                {question.options.map((option, index) => {
                  const isCorrect = index === question.correct;
                  const isSelected = displayedSelection === index.toString();

                  let bgClass = "bg-gray-700/50 border-gray-600";
                  if (isCurrentSubmitted) {
                    if (isCorrect) {
                      bgClass = "bg-green-600/20 border-green-500/50";
                    } else if (isSelected) {
                      bgClass = "bg-red-600/20 border-red-500/50";
                    }
                  } else if (isSelected) {
                    bgClass = "bg-amber-400/20 border-amber-500/50";
                  }

                  return (
                    <div
                      key={index}
                      className={`flex items-center space-x-3 p-3 rounded-lg border ${bgClass}`}
                    >
                      <RadioGroupItem
                        value={index.toString()}
                        id={`option-${index}`}
                        disabled={isCurrentSubmitted}
                        className="text-white"
                      />
                      <Label
                        htmlFor={`option-${index}`}
                        className="flex-1 text-white cursor-pointer"
                      >
                        {option}
                      </Label>
                      {isCurrentSubmitted && isCorrect && (
                        <CheckCircle className="h-5 w-5 text-green-400" />
                      )}
                      {isCurrentSubmitted && isSelected && !isCorrect && (
                        <XCircle className="h-5 w-5 text-red-400" />
                      )}
                    </div>
                  );
                })}
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Explanation */}
        {isCurrentSubmitted && (
          <Card className="mb-6 bg-gradient-to-r from-amber-600/10 to-yellow-600/10 border-amber-500/30 shadow-xl">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Lightbulb className="h-8 w-8 text-amber-400 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-300 mb-2">
                    Explanation:
                  </p>
                  <p className="text-amber-100">{question.explanation}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between gap-3">
          <Button
            variant="outline"
            disabled={currentQuestion === 0}
            onClick={handlePrevious}
            className="bg-gray-700 border-gray-600 text-white hover:bg-gray-600"
          >
            Previous
          </Button>
          <div className="flex gap-3">
            {!isCurrentSubmitted ? (
              <>
                <Button
                  variant="outline"
                  onClick={handleNext}
                  className="bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
                >
                  {currentQuestion === quizQuestions.length - 1
                    ? "Finish Quiz"
                    : "Skip"}
                </Button>
                <Button
                  onClick={handleAnswerSubmit}
                  disabled={draftAnswer === ""}
                  className="bg-gradient-to-r from-amber-400 to-amber-600 text-white"
                >
                  Submit Answer
                </Button>
              </>
            ) : (
              <Button
                onClick={handleNext}
                className="bg-gradient-to-r from-amber-400 to-amber-600 text-white"
              >
                {currentQuestion === quizQuestions.length - 1
                  ? "Finish Quiz"
                  : "Next Question"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
