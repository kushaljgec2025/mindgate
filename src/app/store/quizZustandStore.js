import { create } from "zustand";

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
    }),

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

export default useZustandStore;
