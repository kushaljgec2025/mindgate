"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { ArrowLeft, Brain, PauseCircle, Play, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  streams,
  topics,
  branchQuestionBanks,
} from "../(data)/staticData";
import useZustandStore from "../../app/store/quizZustandStore";
import Header from "../_components/Header/page";

export default function PracticePage() {
  const [selectedStream, setSelectedStream] = useState("");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState([2]);
  const [questionCount, setQuestionCount] = useState([10]);
  const [loading, setLoading] = useState(false);

  const handleTopicToggle = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleStreamChange = (stream: string) => {
    setSelectedStream(stream);
    setSelectedTopics([]);
  };

  const getDifficultyLabel = (value: number) => {
    switch (value) {
      case 1:
        return "Easy";
      case 2:
        return "Medium";
      case 3:
        return "Hard";
      default:
        return "Medium";
    }
  };

  const setQuizSession = useZustandStore((state) => state.setQuizSession);
<<<<<<< HEAD
  const setQuestions = useZustandStore((state) => state.setQuizQuestions);
  const setQuizConfig = useZustandStore((state) => state.setQuizConfig);
  const pausedTest = useZustandStore((state) => state.pausedTest);
  const clearPausedTest = useZustandStore((state) => state.clearPausedTest);
  const setResumeRequested = useZustandStore(
    (state) => state.setResumeRequested
  );
  const router = useRouter();

  const hasPausedDraft = Boolean(
    pausedTest &&
      Array.isArray(pausedTest.questions) &&
      pausedTest.questions.length > 0
  );

  const confirmReplacePausedDraft = () => {
    if (!hasPausedDraft) return true;
    const ok = window.confirm(
      `You have a paused test saved (Question ${
        (pausedTest.currentQuestion ?? 0) + 1
      } of ${
        pausedTest.questions.length
      }). Starting a new practice session will replace it. Continue?`
    );
    if (ok) {
      clearPausedTest();
      fetch("/api/paused-test", { method: "DELETE" }).catch(() => {});
    }
    return ok;
  };

  const handleResumeDraftFromPractice = () => {
    if (!hasPausedDraft) return;
    setQuestions(pausedTest.questions);
    setResumeRequested(true);
    router.push("/quiz");
  };

=======
  const router = useRouter();
  const handleStreamChange = (stream: string) => {
    setSelectedStream(stream);
    setSelectedTopics([]);
  };
>>>>>>> main
  const generateQuestions = async () => {
    if (!confirmReplacePausedDraft()) return;
    setLoading(true);
    const config = {
      stream: selectedStream,
      topics: selectedTopics,
      difficulty: getDifficultyLabel(difficulty[0]),
      questionCount: questionCount[0],
    };
    const showToast = (title: string, type: "success" | "error") => {
      const toastFn = type === "error" ? toast.error : toast.success;
      toastFn(title, {
        duration: 2000,
      });
    };

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        const message =
          errBody?.error || `Failed to generate questions (${res.status})`;
        throw new Error(message);
      }

      const response = await res.json();
      const generatedQuestions = Array.isArray(response)
        ? response
        : response?.questions;

      if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
        throw new Error("Invalid questions received");
      }

<<<<<<< HEAD
      setQuizConfig({
        stream: selectedStream,
        topics: selectedTopics,
        difficulty: config.difficulty,
      });
=======
>>>>>>> main
      setQuizSession({
        questions: generatedQuestions,
        sessionId: Array.isArray(response) ? null : (response?.sessionId ?? null),
        sessionToken: Array.isArray(response)
          ? null
          : (response?.sessionToken ?? null),
      });
      router.push("/quiz");
      showToast(`Generated ${generatedQuestions.length} questions!`, "success");
    } catch (error) {
      console.error("FULL ERROR:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to generate questions. Please try again.";
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  };

  const activeBank = selectedStream
    ? branchQuestionBanks[selectedStream] || []
    : [];

  const startBranchQuestionBank = () => {
    if (activeBank.length === 0) return;
    if (!confirmReplacePausedDraft()) return;

    const targetCount = questionCount[0];
    const targetDifficulty = getDifficultyLabel(difficulty[0]);

    const sortPool = (list: typeof activeBank) =>
      [...list].sort((a, b) => {
        const diffScoreA = a.difficulty === targetDifficulty ? 0 : 1;
        const diffScoreB = b.difficulty === targetDifficulty ? 0 : 1;
        if (diffScoreA !== diffScoreB) return diffScoreA - diffScoreB;
        const diagScoreA = a.diagramSvg || a.imageUrl ? 0 : 1;
        const diagScoreB = b.diagramSvg || b.imageUrl ? 0 : 1;
        return diagScoreA - diagScoreB;
      });

    const matchingTopics =
      selectedTopics.length > 0
        ? sortPool(activeBank.filter((q) => selectedTopics.includes(q.topic)))
        : sortPool(activeBank);

    const selected = [...matchingTopics.slice(0, targetCount)];

    if (selected.length < targetCount) {
      const usedIds = new Set(selected.map((q) => q.id));
      const extras = sortPool(activeBank.filter((q) => !usedIds.has(q.id)));
      selected.push(...extras.slice(0, targetCount - selected.length));
    }

    setQuizConfig({
      stream: selectedStream,
      topics: selectedTopics,
      difficulty: targetDifficulty,
    });
    // Curated local question banks do not carry a signed AI session token.
    setQuizSession({
      questions: selected,
      sessionId: null,
      sessionToken: null,
    });
    const toppedUp =
      selectedTopics.length > 0 && matchingTopics.length < selected.length;
    toast.success(
      toppedUp
        ? `Loaded ${selected.length} ${selectedStream} GATE questions (topped up from related topics).`
        : `Loaded ${selected.length} ${selectedStream} GATE questions!`
    );
    router.push("/quiz");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
      <Header />
      <div className="max-w-6xl mt-4 mx-auto">
        <div className="flex items-center gap-4 mb-6">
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
              AI Practice Session
            </h1>
            <p className="text-gray-300">Customize your practice session</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Configuration Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* Stream Selection */}
            <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Settings className="h-5 w-5" />
                  Engineering Stream
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Select your engineering discipline
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Select
                  value={selectedStream}
                  onValueChange={handleStreamChange}
                >
                  <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                    <SelectValue placeholder="Choose your stream" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    <SelectGroup>
                      {streams.map((stream) => (
                        <SelectItem
                          key={stream}
                          value={stream}
                          className="text-white"
                        >
                          {stream}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Topic Selection */}
            {selectedStream && (
              <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
                <CardHeader>
                  <CardTitle className="text-white">Topics</CardTitle>
                  <CardDescription className="text-gray-400">
                    Select topics you want to practice
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-2">
                    {topics[selectedStream as keyof typeof topics]?.map(
                      (topic) => (
                        <Button
                          key={topic}
                          variant={
                            selectedTopics.includes(topic)
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() => handleTopicToggle(topic)}
                          className={
                            selectedTopics.includes(topic)
                              ? "justify-start bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0"
                              : "justify-start bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600 hover:text-white"
                          }
                        >
                          {topic}
                        </Button>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Difficulty & Question Count */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
                <CardHeader>
                  <CardTitle className="text-white">Difficulty Level</CardTitle>
                  <CardDescription className="text-gray-400">
                    Adjust question difficulty
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="px-2">
                    <Slider
                      value={difficulty}
                      onValueChange={setDifficulty}
                      max={3}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                  </div>
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>Easy</span>
                    <span>Medium</span>
                    <span>Hard</span>
                  </div>
                  <div className="text-center">
                    <Badge
                      className={`bg-gradient-to-r text-white border-0
                        ${difficulty[0] === 1 && "from-green-400 to-green-600"}
                        ${
                          difficulty[0] === 2 && "from-yellow-400 to-yellow-600"
                        }
                        ${difficulty[0] === 3 && "from-red-400 to-red-600"}
                        `}
                    >
                      {getDifficultyLabel(difficulty[0])}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
                <CardHeader>
                  <CardTitle className="text-white">
                    Number of Questions
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    2 minutes per question is estimated
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="px-2">
                    <Slider
                      value={questionCount}
                      onValueChange={setQuestionCount}
                      max={20}
                      min={5}
                      step={5}
                      className="w-full"
                    />
                  </div>
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>5</span>
                    <span>10</span>
                    <span>15</span>
                    <span>20</span>
                  </div>
                  <div className="text-center">
                    <Badge className="bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0">
                      {questionCount[0]} Questions
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Summary Panel */}
          <div className="space-y-6">
            <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Brain className="h-5 w-5" />
                  Session Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-300">Stream</p>
                  <p className="text-sm text-gray-400">
                    {selectedStream || "Not selected"}
                  </p>
                </div>

                <Separator className="bg-gray-700" />

                <div>
                  <p className="text-sm font-medium text-gray-300">
                    Topics ({selectedTopics.length})
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedTopics.length > 0 ? (
                      selectedTopics.map((topic) => (
                        <Badge
                          key={topic}
                          className="text-xs bg-gray-700 text-gray-300 border-gray-600"
                        >
                          {topic}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">None selected</p>
                    )}
                  </div>
                </div>

                <Separator className="bg-gray-700" />

                <div>
                  <p className="text-sm font-medium text-gray-300">
                    Difficulty
                  </p>
                  <Badge
                    className={`bg-gradient-to-r ${
                      difficulty[0] === 1 && "from-green-400 to-green-600"
                    }
                        ${
                          difficulty[0] === 2 && "from-yellow-400 to-yellow-600"
                        }
                        ${difficulty[0] === 3 && "from-red-400 to-red-600"}
                         text-white border-0`}
                  >
                    {getDifficultyLabel(difficulty[0])}
                  </Badge>
                </div>

                <Separator className="bg-gray-700" />

                <div>
                  <p className="text-sm font-medium text-gray-300">Questions</p>
                  <p className="text-sm text-gray-400">
                    {questionCount[0]} questions
                  </p>
                </div>

                <Separator className="bg-gray-700" />

                <div>
                  <p className="text-sm font-medium text-gray-300">
                    Estimated Time
                  </p>
                  <p className="text-sm text-gray-400">
                    {Math.ceil(questionCount[0] * 2)} minutes
                  </p>
                </div>
              </CardContent>
            </Card>

            {hasPausedDraft && (
              <Card className="border-amber-500/50 bg-gradient-to-br from-amber-600/15 to-gray-900 shadow-lg">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <PauseCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Paused Test In Progress
                      </p>
                      <p className="text-xs text-gray-300 mt-0.5">
                        Question {(pausedTest.currentQuestion ?? 0) + 1} of{" "}
                        {pausedTest.questions.length}. Starting a new session
                        will replace your saved draft.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleResumeDraftFromPractice}
                    className="w-full bg-gray-800 border-amber-500/50 text-amber-300 hover:bg-gray-700 hover:text-amber-200"
                  >
                    <Play className="h-3.5 w-3.5 mr-1.5" />
                    Resume Paused Test
                  </Button>
                </CardContent>
              </Card>
            )}

            <Button
              className={`w-full bg-gradient-to-r from-amber-400 to-amber-600 text-white hover:from-amber-400/90 hover:to-amber-600/90 ${
                loading ? "animate-pulse" : ""
              }`}
              disabled={
                !selectedStream || selectedTopics.length === 0 || loading
              }
              onClick={generateQuestions}
            >
              {loading ? (
                <div className="flex items-center gap-2 animate-pulse">
                  <div className="h-4 w-4 border-b-2 border-white rounded-full animate-spin" />
                  Generating...
                </div>
              ) : (
                "Start Practice Session"
              )}
            </Button>

            {selectedStream && activeBank.length > 0 && (
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full bg-gray-800 border-amber-500/40 text-amber-300 hover:bg-gray-700 hover:text-amber-200"
                  disabled={loading}
                  onClick={startBranchQuestionBank}
                >
                  Practice Question Bank (Instant)
                </Button>
                <p className="text-xs text-gray-400 text-center">
                  Includes {activeBank.length} curated {selectedStream} GATE
                  questions (
                  {activeBank.filter((q) => q.requiresDiagram).length}{" "}
                  image-based with required diagrams,{" "}
                  {activeBank.filter((q) => !q.requiresDiagram).length}{" "}
                  text-only).
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
