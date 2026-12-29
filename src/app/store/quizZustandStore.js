import { create } from "zustand";
<<<<<<< HEAD
import { persist, createJSONStorage } from "zustand/middleware";

// SSR-safe localStorage wrapper so Zustand persist never errors on the server
const noopStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const useZustandStore = create(
  persist(
    (set) => ({
      // Quiz questions & diagram cache
      QuizQuestions: [],
      sessionId: null,
      sessionToken: null,
      setQuizQuestions: (data) =>
        set({ QuizQuestions: Array.isArray(data) ? data : [] }),
      setQuizSession: ({ questions, sessionId, sessionToken }) =>
        set({
          QuizQuestions: Array.isArray(questions) ? questions : [],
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

      // Paused test snapshot (for "Save & Resume Later" across tab closes)
      pausedTest: null,
      setPausedTest: (draft) => set({ pausedTest: draft ?? null }),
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
=======

const useZustandStore = create((set) => ({
  // Quiz-related state
  QuizQuestions: [],
  sessionId: null,
  sessionToken: null,
  setQuizQuestions: (data) => set({ QuizQuestions: data }),
  setQuizSession: ({ questions, sessionId, sessionToken }) =>
    set({
      QuizQuestions: questions ?? [],
      sessionId: sessionId ?? null,
      sessionToken: sessionToken ?? null,
>>>>>>> main
    }),
    {
      name: "mindgate-quiz-store",
      version: 1,
      storage: createJSONStorage(() =>
        typeof window !== "undefined" && window.localStorage
          ? window.localStorage
          : typeof globalThis !== "undefined" && globalThis.localStorage
          ? globalThis.localStorage
          : noopStorage
      ),
      // Persist only quiz data & drafts (avoid storing Clerk user object or transient flags)
      partialize: (state) => ({
        QuizQuestions: state.QuizQuestions,
        sessionId: state.sessionId,
        sessionToken: state.sessionToken,
        quizConfig: state.quizConfig,
        pausedTest: state.pausedTest,
        completedTests: state.completedTests,
      }),
      // Migrate older v0 persisted snapshots cleanly to v1 without errors
      migrate: (persistedState) => {
        const state =
          persistedState && typeof persistedState === "object"
            ? persistedState
            : {};
        return {
          QuizQuestions: Array.isArray(state.QuizQuestions)
            ? state.QuizQuestions
            : [],
          sessionId: state.sessionId ?? null,
          sessionToken: state.sessionToken ?? null,
          quizConfig: state.quizConfig ?? null,
          pausedTest: state.pausedTest ?? null,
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
        QuizQuestions: Array.isArray(persistedState?.QuizQuestions)
          ? persistedState.QuizQuestions
          : currentState.QuizQuestions,
        sessionId: persistedState?.sessionId ?? currentState.sessionId ?? null,
        sessionToken:
          persistedState?.sessionToken ?? currentState.sessionToken ?? null,
        completedTests: Array.isArray(persistedState?.completedTests)
          ? persistedState.completedTests
          : currentState.completedTests,
        resumeRequested: false,
      }),
    }
  )
);

<<<<<<< HEAD
=======
  // User-related state
  userDetails: null,
  setUserDetails: (data) => set({ userDetails: data }),

  // Optional: Clear store
  clearStore: () =>
    set({
      QuizQuestions: [],
      sessionId: null,
      sessionToken: null,
      userDetails: null,
    }),
}));

>>>>>>> main
export default useZustandStore;
