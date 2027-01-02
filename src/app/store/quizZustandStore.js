import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

// SSR-safe localStorage wrapper so Zustand persist never errors on the server
const noopStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

/**
 * Strip sensitive answer fields (`correct`, `explanation`) from question
 * arrays so DevTools / localStorage NEVER expose the solution key during an
 * active or paused quiz.
 */
function sanitizeQuestions(list) {
  if (!Array.isArray(list)) return [];
  return list.map((q) => {
    if (!q || typeof q !== "object") return q;
    const { correct: _c, explanation: _e, ...safe } = q;
    void _c;
    void _e;
    return safe;
  });
}

function sanitizePausedDraft(draft) {
  if (!draft || typeof draft !== "object") return null;
  const { score: _s, ...rest } = draft;
  void _s;
  return {
    ...rest,
    questions: sanitizeQuestions(draft.questions),
  };
}

const useZustandStore = create(
  persist(
    (set) => ({
      // Quiz questions & diagram cache (answer keys stripped for security)
      QuizQuestions: [],
      sessionId: null,
      sessionToken: null,
      setQuizQuestions: (data) =>
        set({ QuizQuestions: sanitizeQuestions(data) }),
      setQuizSession: ({ questions, sessionId, sessionToken }) =>
        set({
          QuizQuestions: sanitizeQuestions(questions),
          sessionId: sessionId ?? null,
          sessionToken: sessionToken ?? null,
        }),
      updateQuestionDiagram: (index, diagramSvg) =>
        set((state) => ({
          QuizQuestions: state.QuizQuestions.map((q, i) =>
            i === index ? { ...q, diagramSvg } : q
          ),
        })),

      // Quiz metadata (from Past Tests / Practice)
      quizConfig: null,
      setQuizConfig: (config) => set({ quizConfig: config ?? null }),

      // Paused test snapshot (sanitized: no `correct`, `explanation`, or `score`)
      pausedTest: null,
      setPausedTest: (draft) => set({ pausedTest: sanitizePausedDraft(draft) }),
      resumeRequested: false,
      setResumeRequested: (flag) => set({ resumeRequested: Boolean(flag) }),
      clearPausedTest: () => set({ pausedTest: null, resumeRequested: false }),

      // Completed quiz history (capped at latest 20)
      completedTests: [],
      addCompletedTest: (entry) =>
        set((state) => ({
          completedTests: [entry, ...(state.completedTests || [])].slice(0, 20),
        })),
      clearCompletedTests: () => set({ completedTests: [] }),

      // User-related state (kept in memory only — never persisted to localStorage)
      userDetails: null,
      setUserDetails: (data) => set({ userDetails: data }),

      // Clear all quiz and user state
      clearStore: () =>
        set({
          QuizQuestions: [],
          sessionId: null,
          sessionToken: null,
          quizConfig: null,
          pausedTest: null,
          resumeRequested: false,
          completedTests: [],
          userDetails: null,
        }),
    }),
    {
      name: "mindgate-quiz-store",
      version: 2,
      storage: createJSONStorage(() =>
        typeof window !== "undefined" && window.localStorage
          ? window.localStorage
          : typeof globalThis !== "undefined" && globalThis.localStorage
          ? globalThis.localStorage
          : noopStorage
      ),
      // Persist only sanitized quiz data & drafts — NEVER persist answer keys,
      // explanations, sessionToken, or Clerk user objects to localStorage.
      partialize: (state) => ({
        QuizQuestions: sanitizeQuestions(state.QuizQuestions),
        sessionId: state.sessionId,
        quizConfig: state.quizConfig,
        pausedTest: sanitizePausedDraft(state.pausedTest),
        completedTests: state.completedTests,
      }),
      // Migrate older v0/v1 persisted snapshots cleanly to v2 (stripping legacy answer keys)
      migrate: (persistedState) => {
        const state =
          persistedState && typeof persistedState === "object"
            ? persistedState
            : {};
        return {
          QuizQuestions: sanitizeQuestions(state.QuizQuestions),
          sessionId: state.sessionId ?? null,
          sessionToken: null,
          quizConfig: state.quizConfig ?? null,
          pausedTest: sanitizePausedDraft(state.pausedTest),
          completedTests: Array.isArray(state.completedTests)
            ? state.completedTests
            : [],
        };
      },
      // Safely merge older persisted snapshots so missing fields get clean defaults
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...(persistedState && typeof persistedState === "object"
          ? persistedState
          : {}),
        QuizQuestions: sanitizeQuestions(persistedState?.QuizQuestions),
        sessionId: persistedState?.sessionId ?? currentState.sessionId ?? null,
        sessionToken: null,
        pausedTest: sanitizePausedDraft(persistedState?.pausedTest),
        completedTests: Array.isArray(persistedState?.completedTests)
          ? persistedState.completedTests
          : currentState.completedTests,
        resumeRequested: false,
      }),
    }
  )
);

export default useZustandStore;
