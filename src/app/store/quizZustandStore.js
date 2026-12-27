import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

const useZustandStore = create(
  persist(
    (set) => ({
      // Quiz-related state
      QuizQuestions: [],
      setQuizQuestions: (data) => set({ QuizQuestions: data }),
      updateQuestionDiagram: (index, diagramSvg) =>
        set((state) => ({
          QuizQuestions: state.QuizQuestions.map((q, i) =>
            i === index ? { ...q, diagramSvg } : q
          ),
        })),

      // Paused test snapshot (for "Save & Resume Later" across tab closes)
      pausedTest: null,
      setPausedTest: (draft) => set({ pausedTest: draft }),
      resumeRequested: false,
      setResumeRequested: (flag) => set({ resumeRequested: Boolean(flag) }),
      clearPausedTest: () => set({ pausedTest: null, resumeRequested: false }),

      // Completed quiz history (powers "Recent Activity" on /dashboard)
      completedTests: [],
      addCompletedTest: (entry) =>
        set((state) => ({
          completedTests: [entry, ...(state.completedTests || [])].slice(0, 20),
        })),
      clearCompletedTests: () => set({ completedTests: [] }),

      // User-related state (not persisted to localStorage)
      userDetails: null,
      setUserDetails: (data) => set({ userDetails: data }),

      // Optional: Clear store
      clearStore: () =>
        set({
          QuizQuestions: [],
          pausedTest: null,
          resumeRequested: false,
          completedTests: [],
          userDetails: null,
        }),
    }),
    {
      name: "mindgate-quiz-store",
      storage: createJSONStorage(() => localStorage),
      // Persist only quiz questions, paused draft, and recent history (avoid storing Clerk user object)
      partialize: (state) => ({
        QuizQuestions: state.QuizQuestions,
        pausedTest: state.pausedTest,
        completedTests: state.completedTests,
      }),
    }
  )
);

export default useZustandStore;
