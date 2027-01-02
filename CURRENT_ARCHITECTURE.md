# MindGATE — Current Architecture Analysis

This document summarizes the current implementation based on inspecting `src/lib/question-types.ts`, `src/lib/quiz-sessions.ts`, `src/lib/stats-service.ts`, `src/app/api/generate/route.ts`, `src/app/utils/AIModel.ts`, and their connected quiz/persistence routes (`src/app/practice/page.tsx`, `src/app/quiz/QuizPageInner.tsx`, `src/app/api/quiz/submit/route.ts`, `src/app/api/paused-test/route.ts`, `src/app/store/quizZustandStore.js`, `src/lib/ranking.ts`, `src/lib/test-attempts.ts`).

---

## Architecture Q&A

| Question | Current Behavior |
| :--- | :--- |
| **Question structure**<br>*Can it support MCQ, MSQ and NAT?* | **No (MCQ only).** `Question` (`src/lib/question-types.ts`) only models single-choice MCQs with `options: string[]` and `correct: number`. `AIModel.ts` requires 4 options with a single 0-based `correct` index, `attachQuestionIds()` (`src/lib/quiz-sessions.ts`) rejects questions without `optionCount >= 2` and an integer `correctIndex`, and `evaluateQuizSubmission()` (`src/lib/ranking.ts`) only checks a single `selectedIndex: number`. |
| **Answer storage**<br>*Where is the correct answer stored?* | **Three places:**<br>1. Returned directly to the client in `POST /api/generate` (`questions[].correct`) and persisted in browser `localStorage` (`mindgate-quiz-store` via Zustand), as well as bundled in static branch banks (`src/app/(data)/*.ts`).<br>2. Embedded inside the signed `sessionToken` (`base64url` JSON payload containing `correctIndex` — tamper-proof via HMAC-SHA256, but readable if decoded on the client).<br>3. Persisted after completion in Appwrite `Question_attempts` (`correct`) via `/api/test-attempts`. |
| **Quiz session**<br>*How are questions assigned to a quiz?* | **Two paths from `/practice`:**<br>1. **AI Practice:** Client calls `POST /api/generate` → `generateAIQuestions()` (`gemini-3.5-flash-lite`, two-phase JSON + SVG generation) → `attachQuestionIds()` attaches deterministic `q_<idx>_<sha256>` IDs → `createQuizSessionToken()` signs a 3-hour `sessionToken` → client saves `{ questions, sessionId, sessionToken }` in Zustand and navigates to `/quiz`.<br>2. **Curated Question Bank:** Client slices static data from `branchQuestionBanks[stream]` locally and sets `sessionId: null, sessionToken: null`. |
| **User attempts**<br>*Are individual answers saved?* | **Yes, via `/api/test-attempts` (separate from `/api/quiz/submit`).** During a quiz, answers live in React state in `QuizPageInner.tsx`. On finish, `saveTestAttempt()` stores a copy in `localStorage` and `POST`s the questions + `selectedAnswer`s to `/api/test-attempts`, which writes 1 summary row to Appwrite `Test_Details` and 1 row per question to `Question_attempts`. `/api/quiz/submit` does **not** save individual answers—it only updates aggregate counts in `User_stats` and records fingerprints in an in-memory `Map`. |
| **Evaluation**<br>*Is answer checking done on the server?* | **Partially.**<br>- **For AI session rankings (`/api/quiz/submit`):** Yes—`verifyQuizSessionToken()` validates the HMAC signature, expiry, and `userId`, and `evaluateQuizSubmission()` scores `answers` server-side before `recordVerifiedQuizSubmission()` updates `User_stats`.<br>- **Gaps:** Curated question-bank sessions have `sessionToken = null` and skip `/api/quiz/submit` completely. Also, `QuizPageInner.tsx` still computes the displayed UI `score` client-side, and `POST /api/test-attempts` trusts the client-sent `correct` / `selectedAnswer` values without verifying any `sessionToken`. |
| **Persistence**<br>*Does quiz data survive a refresh?* | **Partially.**<br>- **Questions & `sessionToken`:** Survive refresh via Zustand `persist` (`localStorage` key `mindgate-quiz-store`).<br>- **Active quiz progress (`currentQuestion`, `answers`, `timeLeft`, `markedForReview`):** **Lost on normal refresh** unless the user explicitly clicks **Save & Exit** (`pausedTest` in `localStorage` + `POST /api/paused-test` to Appwrite when configured).<br>- **Server replay/dedup maps (`submittedSessions`, `userAnsweredFingerprints`):** Stored in **in-memory JS `Map`s** in `src/lib/quiz-sessions.ts`, so they are lost on server restarts or across serverless instances. |

---

## 1. What Already Works

- **Two-phase AI question & diagram generation (`src/app/utils/AIModel.ts`, `src/app/api/generate/route.ts`):**
  - Clerk-authenticated `POST /api/generate` validates `stream`, `topics`, `difficulty`, and `questionCount` (`1..25`).
  - Phase 1 generates structured MCQ JSON (`gemini-3.5-flash-lite`) with LaTeX formatting and retry/JSON-cleanup handling; Phase 2 generates sanitized inline SVGs only for `requiresDiagram: true` questions.
- **Tamper-proof session signing & server-side ranking pipeline (`src/lib/quiz-sessions.ts`, `src/app/api/quiz/submit/route.ts`, `src/lib/stats-service.ts`, `src/lib/ranking.ts`):**
  - `attachQuestionIds()` generates deterministic SHA-256 content fingerprints.
  - `createQuizSessionToken()` / `verifyQuizSessionToken()` sign and verify quiz sessions bound to `userId` with a 3-hour TTL using HMAC-SHA256 (`timingSafeEqual`).
  - `evaluateQuizSubmission()` ignores unanswered/invalid/duplicate answers and computes overall + per-difficulty (`Easy`, `Medium`, `Hard`) deltas.
  - `recordVerifiedQuizSubmission()` uses a per-user async lock (`withUserLock`), updates Appwrite `User_stats` (supporting both `TablesDB` and `Databases` APIs with legacy fallback), invalidates the 30s leaderboard cache, and recomputes both independent leaderboards (Accuracy-Based and MindGate Weighted).
- **Test history & offline fallback (`src/lib/test-attempts.ts`, `src/lib/local-test-attempts.ts`, `src/app/api/test-attempts/route.ts`):**
  - Saves completed quizzes to Appwrite `Test_Details` and `Question_attempts` with dynamic column resolution, plus `localStorage` caching and pending-sync retry on `/dashboard`.
- **Client state & explicit Pause/Resume (`src/app/store/quizZustandStore.js`, `src/app/api/paused-test/route.ts`):**
  - Persists `QuizQuestions`, `sessionId`, `sessionToken`, `quizConfig`, `pausedTest`, and `completedTests` to `localStorage`, with optional Appwrite draft backup on **Save & Exit**.

---

## 2. What Is Missing

- **MSQ and NAT question support:**
  - No `questionType` (`"MCQ" | "MSQ" | "NAT"`) field on `Question`, `VerifiableQuestion`, `AIModel` schema, `QuizPageInner` UI, or `Question_attempts` persistence.
  - No support for multi-select answers (`number[]` for MSQ), numeric answers + tolerance/range (`number` / `[min, max]` for NAT), or negative/partial marking rules.
- **True answer secrecy during an active quiz:**
  - Correct answers (`correct`) and `explanation` are still sent to the browser upfront in `POST /api/generate` and embedded in plain `base64url` inside `sessionToken`, allowing a user inspecting network responses or `localStorage` to see answers before submitting.
- **Server-side quiz session state & durable anti-replay storage:**
  - `submittedSessions` and `userAnsweredFingerprints` in `src/lib/quiz-sessions.ts` are in-memory `Map`s only—they reset on Vercel cold starts and aren't shared across serverless instances.
  - No server-side `quiz_sessions` store holds the authoritative answer key, question list, or live in-progress answers.
- **Server-verified sessions for Curated Question Banks:**
  - `startBranchQuestionBank()` in `src/app/practice/page.tsx` does not go through a server endpoint, so curated bank quizzes get `sessionToken: null` and cannot update verified rankings via `/api/quiz/submit`.
- **Automatic mid-quiz refresh recovery:**
  - Refreshing `/quiz` without clicking **Save & Exit** resets `currentQuestion`, `answers`, `skippedQuestions`, `markedForReview`, and `timeLeft` back to question 1 with a fresh timer.

---

## 3. What Needs Modification

1. **Extend Question & Evaluation Models (`src/lib/question-types.ts`, `src/app/utils/AIModel.ts`, `src/lib/quiz-sessions.ts`, `src/lib/ranking.ts`):**
   - Add a `questionType` (`"MCQ" | "MSQ" | "NAT"`) discriminated structure:
     - **MCQ:** `options: string[]`, `correctIndex: number`
     - **MSQ:** `options: string[]`, `correctIndices: number[]` (exact set match, zero partial credit per GATE rules)
     - **NAT:** `correctValue: number` (or `minValue` / `maxValue` / `tolerance` for floating-point answers), no options required
   - Update `AIModel.ts` prompt/schema and `attachQuestionIds()` so MSQ and NAT questions pass validation instead of being dropped when `options.length < 4` or `correct` is not a single option index.
   - Update `evaluateQuizSubmission()` (`src/lib/ranking.ts`) to accept a polymorphic `AnswerSubmissionItem` (`selectedIndex` / `selectedIndices` / `numericValue`) and grade MCQ, MSQ, and NAT uniformly.

2. **Decouple Client Payloads from Answer Keys (`src/app/api/generate/route.ts`, `src/lib/quiz-sessions.ts`, `src/app/quiz/QuizPageInner.tsx`):**
   - Strip `correct` and `explanation` from the initial `POST /api/generate` (and curated bank session creation) response; store the answer key server-side (or encrypted/DB-backed) keyed by `sessionId`, and return `correct` + `explanation` only in the `POST /api/quiz/submit` evaluation response.

3. **Unify `POST /api/quiz/submit` and `POST /api/test-attempts` (Eliminate Double-Counting & Unverified History Saves):**
   - Right now, `QuizPageInner.tsx` calls **both** `/api/quiz/submit` (which calls `recordVerifiedQuizSubmission()` → increments `User_stats`) **and** `/api/test-attempts` (whose `saveTestAttemptForUser()` in `src/lib/test-attempts.ts` *also* calls `incrementUserStats()` → increments `User_stats` a second time for the same AI quiz!).
   - Consolidate into a single authoritative server submission flow (or make `/api/test-attempts` verify the session/omit duplicate `User_stats` increments) so `User_stats`, `Test_Details`, and `Question_attempts` are written once from server-verified results.

4. **Move Session & Anti-Replay Tracking Out of Process Memory (`src/lib/quiz-sessions.ts`):**
   - Persist `submittedSessions` and `userAnsweredFingerprints` (and ideally active quiz sessions) in Appwrite instead of module-level `Map`s so deduplication and replay protection work reliably across Vercel serverless invocations.

5. **Persist Live Quiz Progress & Unify `paused-test` Env Keys (`src/app/quiz/QuizPageInner.tsx`, `src/app/api/paused-test/route.ts`):**
   - Auto-save `answers`, `currentQuestion`, `skippedQuestions`, `markedForReview`, and `timeLeft` (or `startedAt` / `expiresAt`) continuously (e.g., to Zustand `localStorage` and/or server session) so accidental refreshes do not lose progress.
   - Align `src/app/api/paused-test/route.ts` with `src/lib/test-attempts.ts` (which resolves `Test_Details` dynamically and uses `APPWRITE_TABLE_TEST_DETAILS` rather than requiring `NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS` + `snapshot`/`updated_at` columns that are not currently in `Test_Details`).
