import { create } from 'zustand'

const useZustandStore = create((set) => ({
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
    clearStore: () => set({
        QuizQuestions: [],
        quizConfig: null,
        userDetails: null
    }),

}))



export default useZustandStore