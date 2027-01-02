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
  Bookmark,
  CheckCircle,
  Clock,
  History,
  LayoutGrid,
  Lightbulb,
  Loader2,
  LogOut,
  Maximize2,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  Target,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import Stopwatch from "../_components/Stopwatch";
import type { Question } from "@/lib/question-types";
import { sanitizeSvg } from "@/lib/sanitize-svg";
import MathText from "@/components/MathText";
import {
  buildLocalTestAttemptRecord,
  markLocalTestAttemptSynced,
  saveLocalTestAttempt,
} from "@/lib/local-test-attempts";
import type { TestAttemptRecord } from "@/lib/test-attempts";

type RankingSubmitSummary = {
  validAttempts: number;
  validCorrect: number;
  accuracy: number | null;
  ignoredUnanswered: number;
  ignoredDuplicates: number;
  ignoredInvalid: number;
};

export default function QuizPageInner() {
  const router = useRouter();
  const { user } = useUser();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string>("");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [skippedQuestions, setSkippedQuestions] = useState<
    Record<number, boolean>
  >({});
  const [markedForReview, setMarkedForReview] = useState<
    Record<number, boolean>
  >({});
  const [showOverviewModal, setShowOverviewModal] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [initialTimerSeconds, setInitialTimerSeconds] = useState<number | null>(
    null
  );
  const [timerKey, setTimerKey] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const timeLeftRef = useRef<number>(0);
  const resumedRef = useRef(false);
  const [generatingIndices, setGeneratingIndices] = useState<
    Record<number, boolean>
  >({});
  const attemptedDiagramsRef = useRef<Set<string>>(new Set());
  const activeQuestionIndexRef = useRef<number>(0);
  const generatingDiagram = Boolean(generatingIndices[currentQuestion]);
  const [diagramZoomOpen, setDiagramZoomOpen] = useState(false);
  const [expandedExplanations, setExpandedExplanations] = useState<
    Record<number, boolean>
  >({});
  const [resultZoomQuestion, setResultZoomQuestion] = useState<Question | null>(
    null
  );
  const [attemptSaveState, setAttemptSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [rankingSubmitting, setRankingSubmitting] = useState(false);
  const [rankingError, setRankingError] = useState<string | null>(null);
  const [rankingSummary, setRankingSummary] =
    useState<RankingSubmitSummary | null>(null);
  const [accuracyStats, setAccuracyStats] =
    useState<AccuracyRankedStudent | null>(null);
  const [mindGateStats, setMindGateStats] =
    useState<MindGateRankedStudent | null>(null);
  const [difficultyPersisted, setDifficultyPersisted] = useState(true);
  // Server-revealed answer key & explanations — populated ONLY after final submission
  const [gradedSolutions, setGradedSolutions] = useState<
    Record<string, { correct: number; explanation: string }>
  >({});
  const statsSubmittedRef = useRef(false);

  const toggleExplanation = (index: number) => {
    setExpandedExplanations((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const quizQuestions: Question[] = useZustandStore(
    (state) => state.QuizQuestions
  );
  const sessionToken: string | null = useZustandStore(
    (state) => state.sessionToken
  );
  const setQuizQuestions = useZustandStore((state) => state.setQuizQuestions);
  const updateQuestionDiagram = useZustandStore(
    (state) => state.updateQuestionDiagram
  );
  const pausedTest = useZustandStore((state) => state.pausedTest);
  const setPausedTest = useZustandStore((state) => state.setPausedTest);
  const resumeRequested = useZustandStore((state) => state.resumeRequested);
  const setResumeRequested = useZustandStore(
    (state) => state.setResumeRequested
  );
  const clearPausedTest = useZustandStore((state) => state.clearPausedTest);
  const addCompletedTest = useZustandStore((state) => state.addCompletedTest);
  const quizConfig = useZustandStore((state) => state.quizConfig);
  const userDetails = useZustandStore((state) => state.userDetails);

  // Restore saved snapshot when resuming a paused test (or initialize fresh timer)
  useEffect(() => {
    if (resumedRef.current) return;

    if (
      resumeRequested &&
      pausedTest &&
      Array.isArray(pausedTest.questions) &&
      pausedTest.questions.length > 0
    ) {
      resumedRef.current = true;
      setQuizQuestions(pausedTest.questions);
      const restoredIndex = Math.min(
        Math.max(0, Number(pausedTest.currentQuestion || 0)),
        pausedTest.questions.length - 1
      );
      const restoredAnswers = pausedTest.answers || {};
      const restoredSkipped = pausedTest.skippedQuestions || {};
      const restoredMarked = pausedTest.markedForReview || {};
      const restoredTime = Math.max(
        1,
        Number(pausedTest.timeLeft || pausedTest.questions.length * 2 * 60)
      );

      setCurrentQuestion(restoredIndex);
      setAnswers(restoredAnswers);
      setSkippedQuestions(restoredSkipped);
      setMarkedForReview(restoredMarked);
      setScore(Number(pausedTest.score || 0));
      setSelectedAnswer(
        restoredAnswers[restoredIndex] !== undefined
          ? restoredAnswers[restoredIndex].toString()
          : ""
      );
      setInitialTimerSeconds(restoredTime);
      setTimeLeft(restoredTime);
      timeLeftRef.current = restoredTime;
      setTimerKey((k) => k + 1);
      setIsPaused(false);
      setResumeRequested(false);
      toast.success("Resumed your paused test!");
      return;
    }

    if (quizQuestions.length > 0 && initialTimerSeconds === null) {
      const defaultDuration = quizQuestions.length * 2 * 60;
      setInitialTimerSeconds(defaultDuration);
      setTimeLeft(defaultDuration);
      timeLeftRef.current = defaultDuration;
    }
  }, [
    resumeRequested,
    pausedTest,
    quizQuestions.length,
    initialTimerSeconds,
    setQuizQuestions,
    setResumeRequested,
  ]);

  const handleSaveAndExit = async () => {
    if (!quizQuestions || quizQuestions.length === 0) return;

    setIsPaused(true);
    setSavingDraft(true);

    const latestAnswers =
      selectedAnswer !== ""
        ? {
          ...answers,
          [currentQuestion]: Number.parseInt(selectedAnswer, 10),
        }
        : answers;

    const remaining =
      timeLeftRef.current > 0
        ? timeLeftRef.current
        : initialTimerSeconds ?? quizQuestions.length * 2 * 60;

    // Never compute or store `score`, `correct`, or `explanation` in paused drafts.
    const snapshot = {
      questions: quizQuestions,
      currentQuestion,
      answers: latestAnswers,
      skippedQuestions,
      markedForReview,
      timeLeft: remaining,
      status: "paused" as const,
      savedAt: new Date().toISOString(),
    };

    setPausedTest(snapshot);

    try {
      await fetch("/api/paused-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(snapshot),
      });
    } catch {
      // Local snapshot is already saved cleanly
    } finally {
      setSavingDraft(false);
    }

    toast.success("Test paused & saved. Resume anytime from your dashboard.");
    router.push("/dashboard");
  };

  useEffect(() => {
    const nextImageUrl = quizQuestions?.[currentQuestion + 1]?.imageUrl;
    if (nextImageUrl && typeof window !== "undefined") {
      const img = new window.Image();
      img.src = nextImageUrl;
    }
  }, [currentQuestion, quizQuestions]);

  useEffect(() => {
    if (!diagramZoomOpen && !resultZoomQuestion && !showOverviewModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDiagramZoomOpen(false);
        setResultZoomQuestion(null);
        setShowOverviewModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [diagramZoomOpen, resultZoomQuestion, showOverviewModal]);

  useEffect(() => {
    activeQuestionIndexRef.current = currentQuestion;
  }, [currentQuestion]);

  const handleGenerateDiagram = async (
    targetIndex: number = currentQuestion,
    { silent = false }: { silent?: boolean } = {}
  ) => {
    const activeQuestion = quizQuestions?.[targetIndex];
    if (!activeQuestion || activeQuestion.imageUrl || activeQuestion.diagramSvg) {
      return;
    }

    const attemptKey = activeQuestion.questionId ?? `idx_${targetIndex}`;
    attemptedDiagramsRef.current.add(attemptKey);

    setGeneratingIndices((prev) => ({ ...prev, [targetIndex]: true }));
    try {
      const res = await fetch("/api/generate-diagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: activeQuestion.question,
          options: activeQuestion.options,
          topic: activeQuestion.topic,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || "Failed to generate diagram");
      }

      const data = (await res.json()) as { diagramSvg?: string };
      const cleanSvg = sanitizeSvg(data.diagramSvg);
      if (!cleanSvg) {
        throw new Error("Received invalid SVG diagram");
      }

      // Always write back to the captured targetIndex to avoid stale-closure
      // overwrites if the user navigated while the diagram was generating.
      updateQuestionDiagram(targetIndex, cleanSvg);
      if (!silent && activeQuestionIndexRef.current === targetIndex) {
        toast.success("Diagram generated!");
      }
    } catch (error) {
      console.error("Diagram generation error:", error);
      if (!silent && activeQuestionIndexRef.current === targetIndex) {
        toast.error("Could not generate a diagram for this question.");
      }
    } finally {
      setGeneratingIndices((prev) => {
        const next = { ...prev };
        delete next[targetIndex];
        return next;
      });
    }
  };

  // Auto-trigger missing diagrams on question load AND silently prefetch the
  // next required diagram so it appears instantly when the user clicks Next.
  useEffect(() => {
    if (showResult || isPaused) return;
    const targets = [currentQuestion, currentQuestion + 1];
    for (const idx of targets) {
      const q = quizQuestions?.[idx];
      if (!q || q.requiresDiagram !== true || q.imageUrl || q.diagramSvg) {
        continue;
      }
      const attemptKey = q.questionId ?? `idx_${idx}`;
      if (attemptedDiagramsRef.current.has(attemptKey)) continue;
      void handleGenerateDiagram(idx, { silent: idx !== currentQuestion });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion, quizQuestions, showResult, isPaused]);

  const handleSelectAnswer = (value: string) => {
    setSelectedAnswer(value);
    const answerIndex = Number.parseInt(value, 10);
    if (Number.isFinite(answerIndex)) {
      setAnswers((prev) => ({
        ...prev,
        [currentQuestion]: answerIndex,
      }));
      setSkippedQuestions((prev) => {
        if (!prev[currentQuestion]) return prev;
        const copy = { ...prev };
        delete copy[currentQuestion];
        return copy;
      });
    }
  };

  const submitForRankings = async (
    latestAnswers: Record<number, number>
  ): Promise<{
    serverScore: number | null;
    solutionMap: Record<string, { correct: number; explanation: string }>;
  }> => {
    const answerItems = quizQuestions
      .map((q, idx) => {
        const selected = latestAnswers[idx];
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

    setRankingSubmitting(true);
    setRankingError(null);
    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(sessionToken ? { sessionToken } : {}),
          answers: answerItems,
        }),
      });

      const payload = await res.json();
      const solutionMap: Record<
        string,
        { correct: number; explanation: string }
      > = {};
      if (Array.isArray(payload?.solutions)) {
        for (const s of payload.solutions) {
          if (
            s &&
            typeof s.questionId === "string" &&
            typeof s.correct === "number"
          ) {
            solutionMap[s.questionId] = {
              correct: s.correct,
              explanation: String(s.explanation ?? ""),
            };
          }
        }
        setGradedSolutions(solutionMap);
      }

      if (payload?.submission) {
        setRankingSummary(payload.submission);
      }

      if (!res.ok) {
        setRankingError(
          payload?.error ?? "Unable to update verified ranking stats."
        );
        return {
          serverScore:
            typeof payload?.sessionCorrectCount === "number"
              ? payload.sessionCorrectCount
              : null,
          solutionMap,
        };
      }

      setAccuracyStats(payload.accuracyStats ?? null);
      setMindGateStats(payload.mindGateStats ?? null);
      setDifficultyPersisted(Boolean(payload.difficultyPersisted ?? true));

      return {
        serverScore:
          typeof payload?.sessionCorrectCount === "number"
            ? payload.sessionCorrectCount
            : typeof payload?.submission?.validCorrect === "number"
              ? payload.submission.validCorrect
              : null,
        solutionMap,
      };
    } catch (error) {
      console.error("Ranking submission error:", error);
      setRankingError("Network error updating rankings.");
      return { serverScore: null, solutionMap: {} };
    } finally {
      setRankingSubmitting(false);
    }
  };

  const saveTestAttempt = async (
    latestAnswers: Record<number, number>,
    activeUserId: string,
    solutionMap: Record<string, { correct: number; explanation: string }> = {}
  ) => {
    setAttemptSaveState("saving");
    const payload = {
      stream:
        quizConfig?.stream ||
        quizQuestions.find((q) => q.stream)?.stream ||
        "General",
      difficulty: quizConfig?.difficulty || "Mixed",
      topics:
        Array.isArray(quizConfig?.topics) && quizConfig.topics.length > 0
          ? quizConfig.topics
          : Array.from(new Set(quizQuestions.map((q) => q.topic))),
      questions: quizQuestions.map((q, idx) => {
        const sol = q.questionId ? solutionMap[q.questionId] : undefined;
        const resolvedCorrect =
          typeof sol?.correct === "number"
            ? sol.correct
            : typeof q.correct === "number"
              ? q.correct
              : 0;
        const resolvedExplanation =
          typeof sol?.explanation === "string"
            ? sol.explanation
            : typeof q.explanation === "string"
              ? q.explanation
              : "";
        const selected =
          typeof latestAnswers[idx] === "number" ? latestAnswers[idx] : null;
        return {
          question: q.question,
          options: q.options,
          correct: resolvedCorrect,
          selectedAnswer: selected,
          isCorrect: selected !== null && selected === resolvedCorrect,
          explanation: resolvedExplanation,
          topic: q.topic,
          difficulty: q.difficulty,
        };
      }),
    };

    const localRecord = buildLocalTestAttemptRecord(activeUserId, payload);
    if (activeUserId) {
      saveLocalTestAttempt(activeUserId, localRecord, false);
    }

    try {
      const res = await fetch("/api/test-attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Failed to save test attempt (${res.status})`);
      }

      const data = (await res.json()) as { attempt?: TestAttemptRecord };
      if (activeUserId && data.attempt) {
        markLocalTestAttemptSynced(activeUserId, localRecord.id, data.attempt);
      }

      setAttemptSaveState("saved");
    } catch (error) {
      console.error("Error saving test attempt:", error);
      setAttemptSaveState("error");
    }
  };

  const finishQuiz = async (
    latestAnswers: Record<number, number> = answers
  ) => {
    const totalAttempted = Object.keys(latestAnswers).length;
    setShowOverviewModal(false);
    setShowResult(true);
    setIsPaused(false);

    clearPausedTest();
    fetch("/api/paused-test", { method: "DELETE" }).catch(() => { });

    if (statsSubmittedRef.current) return;
    statsSubmittedRef.current = true;

    // Submit answers to server (reads HttpOnly encrypted answer-key cookie),
    // receives authoritative score + revealed solutions ONLY after submission.
    const { serverScore, solutionMap } = await submitForRankings(latestAnswers);

    const fallbackScore = quizQuestions.reduce((total, q, idx) => {
      const sol = q.questionId ? solutionMap[q.questionId] : undefined;
      const correctIdx =
        typeof sol?.correct === "number" ? sol.correct : q.correct;
      return correctIdx !== undefined && latestAnswers[idx] === correctIdx
        ? total + 1
        : total;
    }, 0);
    const finalScore = serverScore ?? fallbackScore;

    setScore(finalScore);

    const totalQuestions = quizQuestions.length;
    const uniqueTopics = Array.from(
      new Set(quizQuestions.map((q) => q.topic).filter(Boolean))
    );
    const primaryStream =
      quizQuestions.find((q) => q.stream)?.stream || "GATE Practice";
    const title =
      uniqueTopics.length === 1
        ? uniqueTopics[0]
        : uniqueTopics.length > 1
          ? `${uniqueTopics[0]} + ${uniqueTopics.length - 1} more`
          : primaryStream;
    const accuracy =
      totalQuestions > 0 ? Math.round((finalScore / totalQuestions) * 100) : 0;

    const currentSkippedCount = Object.keys(skippedQuestions).filter(
      (k) => latestAnswers[Number(k)] === undefined
    ).length;
    const currentMarkedCount = Object.keys(markedForReview).filter(
      (k) => markedForReview[Number(k)]
    ).length;

    addCompletedTest({
      id: `quiz-${Date.now()}`,
      title,
      stream: primaryStream,
      totalQuestions,
      attemptedCount: totalAttempted,
      skippedCount: currentSkippedCount,
      markedCount: currentMarkedCount,
      correctCount: finalScore,
      accuracy,
      completedAt: new Date().toISOString(),
    });

    const activeUserId = user?.id || userDetails?.id || "";
    void saveTestAttempt(latestAnswers, activeUserId, solutionMap);
  };

  const handleToggleMarkForReview = () => {
    setMarkedForReview((prev) => {
      const next = { ...prev };
      if (next[currentQuestion]) {
        delete next[currentQuestion];
      } else {
        next[currentQuestion] = true;
      }
      return next;
    });
  };

  const handleSkip = () => {
    if (currentQuestion >= quizQuestions.length - 1) {
      setShowOverviewModal(true);
      return;
    }

    const updatedAnswers = { ...answers };
    delete updatedAnswers[currentQuestion];
    setAnswers(updatedAnswers);
    setSkippedQuestions((prev) => ({
      ...prev,
      [currentQuestion]: true,
    }));

    const nextIndex = currentQuestion + 1;
    setCurrentQuestion(nextIndex);
    const saved = updatedAnswers[nextIndex];
    setSelectedAnswer(saved !== undefined ? saved.toString() : "");
  };

  const goToQuestion = (nextIndex: number) => {
    setCurrentQuestion(nextIndex);
    const saved = answers[nextIndex];
    setSelectedAnswer(saved !== undefined ? saved.toString() : "");
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      goToQuestion(currentQuestion - 1);
    }
  };

  const handleNext = () => {
    const latestAnswers =
      selectedAnswer !== ""
        ? {
          ...answers,
          [currentQuestion]: Number.parseInt(selectedAnswer, 10),
        }
        : answers;

    if (selectedAnswer !== "") {
      setAnswers(latestAnswers);
    }

    if (currentQuestion < quizQuestions.length - 1) {
      const nextIndex = currentQuestion + 1;
      setCurrentQuestion(nextIndex);
      const saved = latestAnswers[nextIndex];
      setSelectedAnswer(saved !== undefined ? saved.toString() : "");
    } else {
      finishQuiz(latestAnswers);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const skippedCount = Object.keys(skippedQuestions).filter(
    (k) => answers[Number(k)] === undefined
  ).length;
  const markedCount = Object.keys(markedForReview).filter(
    (k) => markedForReview[Number(k)]
  ).length;
  const notAttemptedOverviewCount = Math.max(
    0,
    quizQuestions.length - answeredCount - skippedCount
  );
  const isLastQuestion = currentQuestion === quizQuestions.length - 1;
  const isCurrentMarked = Boolean(markedForReview[currentQuestion]);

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
    const totalQuestions = quizQuestions.length;
    const attemptedCount = Object.keys(answers).length;
    const notAttemptedCount = totalQuestions - attemptedCount;
    const correctCount = score;
    const incorrectCount = Math.max(0, attemptedCount - correctCount);
    const overallAccuracy =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const attemptedAccuracy =
      attemptedCount > 0 ? (correctCount / attemptedCount) * 100 : null;

    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const correctLen =
      totalQuestions > 0 ? (correctCount / totalQuestions) * circumference : 0;
    const incorrectLen =
      totalQuestions > 0
        ? (incorrectCount / totalQuestions) * circumference
        : 0;
    const notAttemptedLen = Math.max(
      0,
      circumference - correctLen - incorrectLen
    );

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <div className="max-w-3xl mx-auto">
          <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-2xl">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-14 h-14 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 rounded-full flex items-center justify-center mb-3">
                <Trophy className="h-7 w-7 text-white" />
              </div>
              <CardTitle className="text-2xl text-white">
                Quiz Completed!
              </CardTitle>
              <p className="text-xs text-gray-400 mt-1">
                Test Score is calculated strictly based on correct answers.
              </p>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Donut Metrics Dashboard */}
              <div className="rounded-xl border border-gray-700 bg-gray-900/70 p-4">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="relative flex items-center justify-center shrink-0">
                    <svg
                      width="136"
                      height="136"
                      viewBox="0 0 136 136"
                      className="-rotate-90"
                      role="img"
                      aria-label={`Score ${correctCount} out of ${totalQuestions}`}
                    >
                      <circle
                        cx="68"
                        cy="68"
                        r={radius}
                        fill="none"
                        stroke="#334155"
                        strokeWidth="12"
                      />
                      {correctLen > 0 && (
                        <circle
                          cx="68"
                          cy="68"
                          r={radius}
                          fill="none"
                          stroke="#22c55e"
                          strokeWidth="12"
                          strokeDasharray={`${correctLen} ${circumference}`}
                          strokeDashoffset={0}
                          strokeLinecap="butt"
                        />
                      )}
                      {incorrectLen > 0 && (
                        <circle
                          cx="68"
                          cy="68"
                          r={radius}
                          fill="none"
                          stroke="#ef4444"
                          strokeWidth="12"
                          strokeDasharray={`${incorrectLen} ${circumference}`}
                          strokeDashoffset={-correctLen}
                          strokeLinecap="butt"
                        />
                      )}
                      {notAttemptedLen > 0 && (
                        <circle
                          cx="68"
                          cy="68"
                          r={radius}
                          fill="none"
                          stroke="#64748b"
                          strokeWidth="12"
                          strokeDasharray={`${notAttemptedLen} ${circumference}`}
                          strokeDashoffset={-(correctLen + incorrectLen)}
                          strokeLinecap="butt"
                        />
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-bold text-white leading-none">
                        {correctCount}
                        <span className="text-sm font-medium text-gray-400">
                          /{totalQuestions}
                        </span>
                      </span>
                      <span className="text-[11px] font-medium text-amber-400 mt-1">
                        Test Score
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {overallAccuracy}% overall
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg border border-gray-700 bg-gray-800/70 p-2">
                        <p className="text-lg font-bold text-white">
                          {totalQuestions}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          Total Questions
                        </p>
                      </div>
                      <div className="rounded-lg border border-blue-500/30 bg-blue-600/10 p-2">
                        <p className="text-lg font-bold text-blue-300">
                          {attemptedCount}
                        </p>
                        <p className="text-[11px] text-blue-200/80">
                          Attempted
                        </p>
                      </div>
                      <div className="rounded-lg border border-gray-600 bg-gray-700/40 p-2">
                        <p className="text-lg font-bold text-gray-200">
                          {notAttemptedCount}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          Not Attempted
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-green-400 font-medium">
                            Correct (Score)
                          </span>
                          <span className="text-gray-200">
                            {correctCount} / {totalQuestions}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                          <div
                            className="h-full bg-green-500 rounded-full"
                            style={{
                              width: `${totalQuestions > 0
                                  ? (correctCount / totalQuestions) * 100
                                  : 0
                                }%`,
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-red-400 font-medium">
                            Incorrect
                          </span>
                          <span className="text-gray-200">
                            {incorrectCount} / {totalQuestions}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                          <div
                            className="h-full bg-red-500 rounded-full"
                            style={{
                              width: `${totalQuestions > 0
                                  ? (incorrectCount / totalQuestions) * 100
                                  : 0
                                }%`,
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-gray-400 font-medium">
                            Not Attempted / Skipped
                          </span>
                          <span className="text-gray-200">
                            {notAttemptedCount} / {totalQuestions}
                            {skippedCount > 0 ? ` (${skippedCount} skipped)` : ""}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                          <div
                            className="h-full bg-slate-500 rounded-full"
                            style={{
                              width: `${totalQuestions > 0
                                  ? (notAttemptedCount / totalQuestions) * 100
                                  : 0
                                }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-gray-400 border-t border-gray-800">
                      <span>
                        Attempted Accuracy:{" "}
                        <strong className="text-white">
                          {formatAccuracy(attemptedAccuracy)}
                        </strong>
                      </span>
                      <span>
                        Final Score:{" "}
                        <strong className="text-amber-400">
                          {correctCount} / {totalQuestions}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ranking Verification & Two Independent Standings */}
              {rankingSubmitting && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-center text-xs text-amber-200">
                  Verifying answers and updating Accuracy-Based & MindGate
                  leaderboards...
                </div>
              )}

              {rankingError && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>{rankingError}</span>
                </div>
              )}

              {!difficultyPersisted && !rankingError && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    Overall stats saved, but Appwrite <code>USER_STATS</code>{" "}
                    needs the 6 optional per-difficulty columns to persist
                    Easy/Medium/Hard breakdowns.
                  </span>
                </div>
              )}

              {rankingSummary &&
                (rankingSummary.ignoredUnanswered > 0 ||
                  rankingSummary.ignoredDuplicates > 0 ||
                  rankingSummary.ignoredInvalid > 0) && (
                  <p className="text-xs text-center text-gray-400">
                    Ranking excluded: {rankingSummary.ignoredUnanswered}{" "}
                    unanswered, {rankingSummary.ignoredDuplicates} duplicate,{" "}
                    {rankingSummary.ignoredInvalid} invalid.
                  </p>
                )}

              {(accuracyStats || mindGateStats) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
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

              {/* Compact per-question breakdown with inline Explain button */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-white">
                    Question Breakdown &amp; Explanations
                  </p>
                  <span className="text-xs text-gray-400">
                    Click &ldquo;Explain&rdquo; on any question
                  </span>
                </div>

                {quizQuestions.map((q, index) => {
                  const userAnswerIndex = answers[index];
                  const isAnswered = userAnswerIndex !== undefined;
                  const sol = q.questionId
                    ? gradedSolutions[q.questionId]
                    : undefined;
                  const resolvedCorrect =
                    typeof sol?.correct === "number" ? sol.correct : q.correct;
                  const resolvedExplanation =
                    typeof sol?.explanation === "string"
                      ? sol.explanation
                      : q.explanation ?? "";
                  const isCorrect =
                    isAnswered &&
                    resolvedCorrect !== undefined &&
                    userAnswerIndex === resolvedCorrect;
                  const isSkipped =
                    !isAnswered && Boolean(skippedQuestions[index]);
                  const isExpanded = Boolean(expandedExplanations[index]);
                  const cleanSvg = sanitizeSvg(q.diagramSvg);
                  const isImageBased = Boolean(
                    q.imageUrl || cleanSvg || q.requiresDiagram
                  );

                  return (
                    <div
                      key={q.questionId ?? index}
                      className="rounded-lg border border-gray-700 bg-gray-900/50 overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {isCorrect ? (
                            <CheckCircle className="h-4 w-4 text-green-400 shrink-0" />
                          ) : isAnswered ? (
                            <XCircle className="h-4 w-4 text-red-400 shrink-0" />
                          ) : (
                            <SkipForward className="h-4 w-4 text-gray-400 shrink-0" />
                          )}
                          <span className="text-sm text-gray-200 truncate">
                            Q{index + 1}. {q.topic}{" "}
                            <span className="text-xs text-gray-400">
                              ({q.difficulty})
                            </span>
                          </span>
                          {isImageBased && (
                            <Badge className="hidden sm:inline-flex px-1.5 py-0 text-[10px] border border-blue-500/40 bg-blue-600/20 text-blue-200">
                              Image
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Badge
                            className={`text-[10px] px-2 py-0.5 ${isCorrect
                                ? "bg-green-600/20 text-green-300 border border-green-500/40"
                                : isAnswered
                                  ? "bg-red-600/20 text-red-300 border border-red-500/40"
                                  : "bg-gray-700 text-gray-300 border border-gray-600"
                              }`}
                          >
                            {isCorrect
                              ? "Correct"
                              : isAnswered
                                ? "Incorrect"
                                : isSkipped
                                  ? "Skipped"
                                  : "Not Attempted"}
                          </Badge>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => toggleExplanation(index)}
                            className="h-7 px-2.5 text-xs bg-gray-800 border-amber-500/40 text-amber-300 hover:bg-gray-700 hover:text-amber-200"
                          >
                            <Lightbulb className="h-3.5 w-3.5 mr-1" />
                            {isExpanded ? "Hide" : "Explain"}
                          </Button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="border-t border-gray-700 bg-gray-950/60 p-3.5 space-y-3 text-left">
                          <p className="text-sm font-medium text-white leading-relaxed">
                            <MathText text={q.question} />
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                            <div
                              className={`rounded-md border p-2 ${isCorrect
                                  ? "border-green-500/40 bg-green-600/10 text-green-200"
                                  : isAnswered
                                    ? "border-red-500/40 bg-red-600/10 text-red-200"
                                    : "border-gray-700 bg-gray-800/60 text-gray-300"
                                }`}
                            >
                              <p className="opacity-75 mb-0.5">Your Answer</p>
                              <p className="font-medium">
                                {isAnswered ? (
                                  <MathText text={q.options[userAnswerIndex]} />
                                ) : isSkipped ? (
                                  "Skipped"
                                ) : (
                                  "Not attempted"
                                )}
                              </p>
                            </div>
                            <div className="rounded-md border border-green-500/40 bg-green-600/10 p-2 text-green-200">
                              <p className="opacity-75 mb-0.5">
                                Correct Answer
                              </p>
                              <p className="font-medium">
                                {resolvedCorrect !== undefined ? (
                                  <MathText text={q.options[resolvedCorrect]} />
                                ) : (
                                  "Grading..."
                                )}
                              </p>
                            </div>
                          </div>

                          {isImageBased && (q.imageUrl || cleanSvg) && (
                            <div className="rounded-md border border-blue-500/30 bg-gray-900/90 p-2.5 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-blue-300">
                                  Image Reference (used in this explanation):
                                </span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setResultZoomQuestion(q)}
                                  className="h-6 px-2 text-xs text-gray-300 hover:text-white"
                                >
                                  <Maximize2 className="h-3 w-3 mr-1" />
                                  Expand
                                </Button>
                              </div>
                              {q.imageUrl ? (
                                <div className="flex justify-center">
                                  <img
                                    src={q.imageUrl}
                                    alt={`Reference diagram for question ${index + 1
                                      }`}
                                    className="max-h-56 rounded object-contain bg-white/95 p-1.5 cursor-zoom-in"
                                    onClick={() => setResultZoomQuestion(q)}
                                  />
                                </div>
                              ) : (
                                <div
                                  className="max-w-lg mx-auto cursor-zoom-in [&_svg]:w-full [&_svg]:h-auto"
                                  onClick={() => setResultZoomQuestion(q)}
                                  dangerouslySetInnerHTML={{
                                    __html: cleanSvg || "",
                                  }}
                                />
                              )}
                            </div>
                          )}

                          <div className="rounded-md border border-amber-500/30 bg-gradient-to-r from-amber-600/10 to-yellow-600/10 p-3">
                            <div className="flex items-start gap-2">
                              <Lightbulb className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                              <div>
                                <p className="text-xs font-semibold text-amber-300 mb-0.5">
                                  {isImageBased
                                    ? "Explanation (with reference to the diagram above):"
                                    : "Explanation:"}
                                </p>
                                <p className="text-sm text-amber-100 leading-relaxed">
                                  {resolvedExplanation ? (
                                    <MathText text={resolvedExplanation} />
                                  ) : rankingSubmitting ? (
                                    "Loading explanation from server..."
                                  ) : (
                                    "No explanation available for this question."
                                  )}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/leaderboard" className="flex-1 min-w-[130px]">
                  <Button
                    variant="outline"
                    className="w-full bg-gray-700 border-amber-500/40 text-amber-200 hover:bg-gray-600"
                  >
                    <Trophy className="mr-2 h-4 w-4" />
                    Leaderboards
                  </Button>
                </Link>
                <Link href="/practice" className="flex-1 min-w-[130px]">
                  <Button
                    variant="outline"
                    className="w-full bg-gray-600 border-gray-600 text-white"
                  >
                    Practice Again
                  </Button>
                </Link>
                <Link href="/past-tests" className="flex-1 min-w-[130px]">
                  <Button
                    variant="outline"
                    className="w-full bg-gray-700 border-amber-500/40 text-amber-300 hover:bg-gray-600 hover:text-amber-200"
                  >
                    <History className="h-4 w-4 mr-2" />
                    Past Tests
                  </Button>
                </Link>
                <Link href="/dashboard" className="flex-1 min-w-[130px]">
                  <Button className="w-full bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0">
                    Dashboard
                  </Button>
                </Link>
              </div>
              {attemptSaveState === "saving" && (
                <p className="text-xs text-gray-400 text-center">
                  Saving test attempt &amp; solutions...
                </p>
              )}
              {attemptSaveState === "saved" && (
                <p className="text-xs text-green-400 text-center">
                  Attempt and solutions saved to Past Tests.
                </p>
              )}
              {attemptSaveState === "error" && (
                <p className="text-xs text-red-400 text-center">
                  Could not save this attempt to Past Tests.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {resultZoomQuestion &&
          (resultZoomQuestion.imageUrl || resultZoomQuestion.diagramSvg) && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
              onClick={() => setResultZoomQuestion(null)}
            >
              <div
                className="relative w-full max-w-4xl rounded-xl border border-gray-700 bg-gray-900 p-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setResultZoomQuestion(null)}
                  className="absolute right-3 top-3 text-gray-300 hover:text-white"
                  aria-label="Close expanded diagram"
                >
                  <X className="h-5 w-5" />
                </Button>
                <div className="mt-6 flex justify-center">
                  {resultZoomQuestion.imageUrl ? (
                    <img
                      src={resultZoomQuestion.imageUrl}
                      alt={`Expanded reference diagram for ${resultZoomQuestion.topic}`}
                      className="max-h-[80vh] rounded object-contain bg-white/95 p-2"
                    />
                  ) : (
                    <div
                      className="w-full [&_svg]:w-full [&_svg]:max-h-[80vh] [&_svg]:h-auto"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeSvg(resultZoomQuestion.diagramSvg) || "",
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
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

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-col border border-amber-500 p-2 rounded-lg items-center gap-2">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-5 w-5 text-amber-400" />
                <Stopwatch
                  key={timerKey}
                  initialTime={
                    initialTimerSeconds ?? quizQuestions.length * 2 * 60
                  }
                  isRunning={!showResult && !isPaused}
                  onTick={(t) => {
                    timeLeftRef.current = t;
                    setTimeLeft(t);
                  }}
                  onTimeUp={() => finishQuiz()}
                />
              </div>
              <Badge className="text-xs font-bold text-amber-500">
                Attempted: {answeredCount}/{quizQuestions.length}
                {skippedCount > 0 ? ` • Skipped: ${skippedCount}` : ""}
              </Badge>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsPaused((prev) => !prev)}
                className="bg-gray-800 border-amber-500/50 text-amber-300 hover:bg-gray-700 hover:text-amber-200"
              >
                {isPaused ? (
                  <>
                    <Play className="h-4 w-4 mr-1.5" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4 mr-1.5" />
                    Pause
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={savingDraft}
                onClick={handleSaveAndExit}
                className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 hover:text-white"
              >
                {savingDraft ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <LogOut className="h-4 w-4 mr-1.5" />
                    Pause &amp; Exit
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <Progress value={progress} className="h-2 bg-gray-700" />
        </div>

        {/* Question Card with Pause Overlay */}
        <div className="relative mb-6">
          {isPaused && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-xl border border-amber-500/40 bg-gray-950/75 backdrop-blur-md p-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/20 border border-amber-500/40">
                <Pause className="h-7 w-7 text-amber-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  Test Paused — Resume when ready
                </h2>
                <p className="text-sm text-gray-300 mt-1">
                  The timer is stopped and this question is hidden until you
                  resume.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="bg-gradient-to-r from-amber-400 to-amber-600 text-white"
                >
                  <Play className="h-4 w-4 mr-1.5" />
                  Resume Test
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingDraft}
                  onClick={handleSaveAndExit}
                  className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 hover:text-white"
                >
                  <LogOut className="h-4 w-4 mr-1.5" />
                  Pause &amp; Exit
                </Button>
              </div>
            </div>
          )}

          <Card
            className={`bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl transition ${isPaused ? "blur-md select-none pointer-events-none" : ""
              }`}
          >
            <CardHeader>
              <CardTitle className="text-lg leading-relaxed text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge className="bg-gradient-to-r p-2 from-amber-400 to-amber-600 text-white border-0">
                      {question.topic}
                    </Badge>
                    <Badge
                      className={`p-2 border-0 text-white ${question.difficulty === "Easy"
                          ? "bg-gradient-to-r from-green-400 to-green-600"
                          : question.difficulty === "Medium"
                            ? "bg-gradient-to-r from-yellow-400 to-yellow-600"
                            : "bg-gradient-to-r from-red-400 to-red-600"
                        }`}
                    >
                      {question.difficulty}
                    </Badge>
                    {(question.imageUrl ||
                      question.diagramSvg ||
                      question.requiresDiagram) && (
                        <Badge className="p-2 border border-blue-500/40 bg-blue-600/20 text-blue-200">
                          Image-Based
                        </Badge>
                      )}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleToggleMarkForReview}
                    className={
                      isCurrentMarked
                        ? "bg-purple-600/25 border-purple-400 text-purple-200 hover:bg-purple-600/35"
                        : "bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
                    }
                  >
                    <Bookmark
                      className={`h-4 w-4 mr-1.5 ${isCurrentMarked ? "fill-purple-300 text-purple-300" : ""
                        }`}
                    />
                    {isCurrentMarked ? "Marked for Later" : "Mark for Later"}
                  </Button>
                </div>
                <hr className="border-gray-600 my-4" />
                <MathText text={question.question} />
              </CardTitle>

              {question.imageUrl ? (
                <div className="mt-4 p-3 rounded-lg bg-gray-900/80 border border-gray-700">
                  <div className="flex justify-end mb-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDiagramZoomOpen(true)}
                      className="h-7 px-2 text-xs text-gray-300 hover:text-white"
                    >
                      <Maximize2 className="h-3.5 w-3.5 mr-1" />
                      Expand
                    </Button>
                  </div>
                  <div className="flex justify-center">
                    <img
                      src={question.imageUrl}
                      alt={`Diagram for ${question.topic} question`}
                      className="max-h-72 rounded object-contain bg-white/95 p-2 cursor-zoom-in"
                      onClick={() => setDiagramZoomOpen(true)}
                    />
                  </div>
                </div>
              ) : question.diagramSvg && sanitizeSvg(question.diagramSvg) ? (
                <div className="mt-4 p-3 rounded-lg bg-gray-900/80 border border-gray-700">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-gray-400">
                      Reference Diagram
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDiagramZoomOpen(true)}
                      className="h-7 px-2 text-xs text-gray-300 hover:text-white"
                    >
                      <Maximize2 className="h-3.5 w-3.5 mr-1" />
                      Expand
                    </Button>
                  </div>
                  <div
                    className="w-full max-w-2xl mx-auto overflow-hidden cursor-zoom-in [&_svg]:block [&_svg]:w-full [&_svg]:h-auto [&_svg]:max-h-80"
                    onClick={() => setDiagramZoomOpen(true)}
                    dangerouslySetInnerHTML={{
                      __html: sanitizeSvg(question.diagramSvg) || "",
                    }}
                  />
                </div>
              ) : question.requiresDiagram === true ||
                question.allowDiagramGen === true ? (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 px-3 py-2">
                  <span className="text-xs text-amber-200">
                    This is an image-based question, but its diagram is not
                    loaded yet. Generate the required diagram below.
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={generatingDiagram}
                    onClick={() => void handleGenerateDiagram(currentQuestion)}
                    className="shrink-0 bg-gray-800 border-amber-500/40 text-amber-300 hover:bg-gray-700 hover:text-amber-200"
                  >
                    {generatingDiagram ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                        Generate Diagram (AI)
                      </>
                    )}
                  </Button>
                </div>
              ) : null}
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={selectedAnswer}
                onValueChange={handleSelectAnswer}
              >
                <div className="space-y-3">
                  {question.options.map((option, index) => {
                    const isSelected = selectedAnswer === index.toString();
                    const bgClass = isSelected
                      ? "bg-amber-400/20 border-amber-500/50"
                      : "bg-gray-700/50 border-gray-600";

                    return (
                      <div
                        key={index}
                        className={`flex items-center space-x-3 p-3 rounded-lg border ${bgClass}`}
                      >
                        <RadioGroupItem
                          value={index.toString()}
                          id={`option-${index}`}
                          className="text-white"
                        />
                        <Label
                          htmlFor={`option-${index}`}
                          className="flex-1 text-white cursor-pointer"
                        >
                          <MathText text={option} />
                        </Label>
                      </div>
                    );
                  })}
                </div>
              </RadioGroup>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={currentQuestion === 0 || isPaused}
              onClick={handlePrevious}
              className="bg-gray-700 border-gray-600 text-white hover:bg-gray-600"
            >
              Previous
            </Button>
            {!isLastQuestion && (
              <Button
                type="button"
                variant="outline"
                disabled={isPaused}
                onClick={() => setShowOverviewModal(true)}
                className="bg-gray-800 border-blue-500/40 text-blue-300 hover:bg-gray-700 hover:text-blue-200"
              >
                <LayoutGrid className="h-4 w-4 mr-1.5" />
                Overview
              </Button>
            )}
          </div>
          <div className="flex items-center gap-3">
            {isLastQuestion ? (
              <Button
                type="button"
                variant="outline"
                disabled={isPaused}
                onClick={() => setShowOverviewModal(true)}
                className="bg-gray-800 border-blue-500/50 text-blue-200 hover:bg-gray-700 hover:text-white"
              >
                <LayoutGrid className="h-4 w-4 mr-1.5" />
                Check Overview
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={isPaused}
                onClick={handleSkip}
                className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 hover:text-white"
              >
                <SkipForward className="h-4 w-4 mr-1.5" />
                Skip
              </Button>
            )}
            <Button
              disabled={isPaused}
              onClick={handleNext}
              className="bg-gradient-to-r from-amber-400 to-amber-600 text-white"
            >
              {isLastQuestion ? "Submit & Finish Quiz" : "Next Question"}
            </Button>
          </div>
        </div>
      </div>

      {/* Test Overview / GATE Question Palette Modal */}
      {showOverviewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowOverviewModal(false)}
        >
          <div
            className="relative w-full max-w-2xl rounded-xl border border-gray-700 bg-gray-900 p-5 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <LayoutGrid className="h-5 w-5 text-amber-400" />
                  Test Overview (Before Submit)
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Click any question number below to review or change your
                  answer before submitting.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowOverviewModal(false)}
                className="text-gray-300 hover:text-white"
                aria-label="Close test overview"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="rounded-lg border border-green-500/40 bg-green-600/15 p-2.5">
                <p className="text-xl font-bold text-green-300">
                  {answeredCount}
                </p>
                <p className="text-[11px] text-green-200/80">Attempted</p>
              </div>
              <div className="rounded-lg border border-amber-500/40 bg-amber-600/15 p-2.5">
                <p className="text-xl font-bold text-amber-300">
                  {skippedCount}
                </p>
                <p className="text-[11px] text-amber-200/80">Skipped</p>
              </div>
              <div className="rounded-lg border border-purple-500/40 bg-purple-600/15 p-2.5">
                <p className="text-xl font-bold text-purple-300">
                  {markedCount}
                </p>
                <p className="text-[11px] text-purple-200/80">
                  Marked for Later
                </p>
              </div>
              <div className="rounded-lg border border-gray-600 bg-gray-800/70 p-2.5">
                <p className="text-xl font-bold text-gray-200">
                  {notAttemptedOverviewCount}
                </p>
                <p className="text-[11px] text-gray-400">Not Attempted</p>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto pr-1">
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                {quizQuestions.map((q, idx) => {
                  const isAnswered = answers[idx] !== undefined;
                  const isSkipped =
                    !isAnswered && Boolean(skippedQuestions[idx]);
                  const isMarked = Boolean(markedForReview[idx]);
                  const isCurrent = idx === currentQuestion;

                  let tileClass =
                    "bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700";
                  if (isAnswered && isMarked) {
                    tileClass =
                      "bg-green-600/30 border-purple-400 text-white hover:bg-green-600/40";
                  } else if (isAnswered) {
                    tileClass =
                      "bg-green-600/25 border-green-500/60 text-green-200 hover:bg-green-600/35";
                  } else if (isMarked) {
                    tileClass =
                      "bg-purple-600/25 border-purple-400 text-purple-200 hover:bg-purple-600/35";
                  } else if (isSkipped) {
                    tileClass =
                      "bg-amber-600/25 border-amber-500/60 text-amber-200 hover:bg-amber-600/35";
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        goToQuestion(idx);
                        setShowOverviewModal(false);
                      }}
                      title={`Q${idx + 1}: ${q.topic}${isMarked ? " (Marked for Later)" : ""
                        }`}
                      className={`relative flex items-center justify-center h-10 rounded-lg border text-xs font-bold transition ${tileClass} ${isCurrent
                          ? "ring-2 ring-amber-400 ring-offset-1 ring-offset-gray-900"
                          : ""
                        }`}
                    >
                      {idx + 1}
                      {isMarked && (
                        <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-purple-400 border border-gray-900" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowOverviewModal(false)}
                className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 hover:text-white"
              >
                Continue Test
              </Button>
              <Button
                type="button"
                onClick={() => finishQuiz()}
                className="bg-gradient-to-r from-amber-400 to-amber-600 text-white"
              >
                Submit &amp; Finish Quiz
              </Button>
            </div>
          </div>
        </div>
      )}

      {diagramZoomOpen && (question.imageUrl || question.diagramSvg) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setDiagramZoomOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl rounded-xl border border-gray-700 bg-gray-900 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setDiagramZoomOpen(false)}
              className="absolute right-3 top-3 text-gray-300 hover:text-white"
              aria-label="Close expanded diagram"
            >
              <X className="h-5 w-5" />
            </Button>
            <div className="mt-6 flex justify-center">
              {question.imageUrl ? (
                <img
                  src={question.imageUrl}
                  alt={`Expanded diagram for ${question.topic} question`}
                  className="max-h-[80vh] rounded object-contain bg-white/95 p-2"
                />
              ) : (
                <div
                  className="w-full [&_svg]:w-full [&_svg]:max-h-[80vh] [&_svg]:h-auto"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeSvg(question.diagramSvg) || "",
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
