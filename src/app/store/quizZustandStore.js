import { create } from "zustand";
import { persist } from "zustand/middleware";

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
      quizConfig: null,
      setQuizConfig: (config) => set({ quizConfig: config }),

      // User-related state
      userDetails: null,
      setUserDetails: (data) => set({ userDetails: data }),

      // Optional: Clear store
      clearStore: () =>
        set({
          QuizQuestions: [],
          quizConfig: null,
          userDetails: null,
        }),
    }),
    {
      name: "mindgate-quiz-store",
      partialize: (state) => ({
        QuizQuestions: state.QuizQuestions,
        quizConfig: state.quizConfig,
      }),
    }
  )
);

export default useZustandStore;
