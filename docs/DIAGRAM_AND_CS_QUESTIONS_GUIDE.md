# MindGate — Computer Science GATE Questions & On-Demand Diagram Guide

This document explains the **idea**, **architecture**, **complete list of code changes**, and **how to manage images/diagrams** in MindGate while keeping all previous app functionality intact.

---

## 1. Core Idea (Zero Exam Delay)

> **Show Existing Immediately → Generate Only On-Demand → Cache for Next Time**

Previous flow (still **100% preserved**):
- `PracticePage` → `POST /api/generate` → `generateAIQuestions()` (`gemini-2.5-flash`) → `useZustandStore` → `QuizPageInner`

New additive layer:
1. **Priority 1 — Pre-existing raster image (`imageUrl`):**
   If a question already has a JPEG/PNG/WebP URL (e.g., from Appwrite Storage), display it immediately. **No AI call.**
2. **Priority 2 — Pre-existing vector diagram (`diagramSvg`):**
   If a question already has an inline SVG diagram (pre-built or previously generated), sanitize and display it immediately. **No AI call.**
3. **Priority 3 — On-demand AI generation:**
   If a question has **neither** `imageUrl` nor `diagramSvg` (unless `allowDiagramGen: false`), show a non-blocking **"Generate Diagram (AI)"** button below the question text.
   - Students can keep reading the question and options with zero lag.
   - Only when clicked does the app call `POST /api/generate-diagram`.
   - The returned SVG is sanitized, displayed immediately, and cached inside Zustand (`updateQuestionDiagram`) so navigating **Previous / Next** never regenerates it.
4. **Background image prefetching:**
   While the student is on Question `i`, `QuizPageInner` quietly preloads Question `i + 1`'s `imageUrl` so moving to the next question feels instant.
5. **Click-to-zoom modal:**
   Clicking any diagram or **Expand** opens a fullscreen dark overlay (press `Esc` or click outside to close) so circuits, trees, and automata are easy to read on small screens.

---

## 2. SVG vs. JPEG/PNG (Hybrid Strategy)

| Format | Best For | Where It Lives |
| :--- | :--- | :--- |
| **Inline SVG** (`diagramSvg`) | AI-generated GATE diagrams (logic gates, BSTs, graphs, DFAs, RAGs, pipelines) — exact text labels, dark-mode friendly, zero extra image-gen cost, fast (~1–3s). | Pre-built in `csQuestions.ts`, generated via `/api/generate-diagram`, cached in Zustand (and optionally Appwrite DB). |
| **JPEG / PNG / WebP** (`imageUrl`) | Real scanned PYQ figures, complex mechanical/civil drawings, or external assets. | Uploaded to **Appwrite Storage** (`uploadDiagramImage`) and linked by URL on the question. |

---

## 3. Curated Computer Science (CS) GATE Question Bank

Added in `src/app/(data)/csQuestions.ts` (and re-exported from `src/app/(data)/staticData.tsx`).

- **Total questions:** 20 GATE-style CS questions covering **all 14 CS topics** defined in `staticData.tsx`:
  - Data Structures, Algorithms, Database Management, Computer Networks, Operating Systems, Software Engineering, Digital Logic, Computer Architecture, Theory of Computation, Compiler Design, Discrete Mathematics, Linear Algebra, Calculus, Probability & Statistics.
- **7 questions include pre-built dark-theme inline SVGs** (instant render, zero delay):
  1. `cs-dl-1` — Digital Logic (Combinational AND/NOT/OR circuit)
  2. `cs-ds-1` — Data Structures (Binary Search Tree preorder traversal)
  3. `cs-algo-1` — Algorithms (Weighted graph MST with Kruskal's)
  4. `cs-toc-1` — Theory of Computation (2-state DFA over `{0, 1}`)
  5. `cs-os-1` — Operating Systems (Resource Allocation Graph / deadlock cycle)
  6. `cs-cn-1` — Computer Networks (Router + 2 hubs collision/broadcast domains)
  7. `cs-coa-1` — Computer Architecture (5-stage pipeline timing diagram)
- **13 text/math questions** intentionally omit `diagramSvg` and `imageUrl` so students can immediately solve them or test the on-demand **"Generate Diagram (AI)"** button.

On `/practice`, selecting **Computer Science** now shows:
- The original **"Start Practice Session"** button (unchanged — calls `/api/generate` with Gemini).
- A new **"Practice CS Question Bank (Instant)"** button underneath that loads the curated CS questions (filtered by selected topics, prioritizing selected difficulty and diagram questions) directly into `/quiz` with zero loading delay.

---

## 4. Complete Changelog (Every File Added or Modified)

### New Files

| File | Purpose |
| :--- | :--- |
| `src/lib/question-types.ts` | Shared `Difficulty` and `Question` TypeScript types with optional `id`, `stream`, `imageUrl`, `diagramSvg`, and `allowDiagramGen`. |
| `src/lib/sanitize-svg.ts` | Lightweight SVG sanitizer that strips markdown fences, extracts `<svg>...</svg>`, and removes `<script>`, `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, inline `on*` handlers, external `href`/`xlink:href`, and `javascript:` URLs. |
| `src/app/(data)/csQuestions.ts` | Curated 20-question GATE Computer Science bank (7 with pre-built inline SVGs, 13 ready for on-demand AI diagram generation). |
| `src/app/api/generate-diagram/route.ts` | New `POST /api/generate-diagram` endpoint that validates `question` and returns `{ diagramSvg, caption }`. |
| `docs/DIAGRAM_AND_CS_QUESTIONS_GUIDE.md` | This documentation file. |

### Modified Files (All Previous Behavior Preserved)

| File | What Changed | What Stayed Identical |
| :--- | :--- | :--- |
| `src/app/(data)/staticData.tsx` | Imported and re-exported `csGateQuestions`. | `streams`, `topics`, and `sampleQuestions` unchanged. |
| `src/app/utils/AIModel.ts` | Added `generateQuestionDiagram()` using `gemini-2.5-flash` with JSON schema + server-side `sanitizeSvg()`. | `generateAIQuestions()` unchanged. |
| `src/app/store/quizZustandStore.js` | Added `updateQuestionDiagram(index, diagramSvg)` action to cache generated SVGs per question in session state. | `QuizQuestions`, `setQuizQuestions`, `userDetails`, `setUserDetails`, `clearStore` unchanged. |
| `src/app/practice/page.tsx` | Imported `csGateQuestions`, added `startCSQuestionBank()`, and added the **"Practice CS Question Bank (Instant)"** button when stream is `Computer Science`. | Existing stream/topic/difficulty/count selectors and `generateQuestions()` AI flow unchanged. |
| `src/app/quiz/QuizPageInner.tsx` | Switched to shared `Question` type; added next-image prefetching; added `imageUrl` / `diagramSvg` rendering block with **Expand** click-to-zoom modal; added on-demand **"Generate Diagram (AI)"** button calling `/api/generate-diagram` and caching into Zustand. | Timer, progress bar, score tracking, radio options, explanation card, Previous/Next/Finish, and Appwrite stats updates unchanged. |
| `src/conf/config.ts` | Added optional `appwriteCollectionQuestions` and `appwriteBucketDiagrams` (defaulting to `""` so existing `.env.local` continues to work). | All existing Appwrite config keys unchanged. |
| `src/appwrite/config.ts` | Imported `ID` and added `uploadDiagramImage(file)`, `getDiagramImageUrl(fileId)`, and `saveQuestionDiagram(questionId, diagramSvg)`. | Client init, `createUserStats()`, and `getUserStats()` unchanged. |

---

## 5. How to Manage Questions & Images Later (Appwrite Setup)

When you are ready to store questions and PYQ JPEG/PNGs permanently in Appwrite:

1. **Create a Storage Bucket** in Appwrite Console (e.g., `question-diagrams`):
   - Allowed extensions: `jpg, jpeg, png, webp, svg`
   - Permissions: Read for `Any` (or authenticated users).
2. **Create a `questions` Collection** in Appwrite Database with attributes:
   - `question` (string)
   - `options` (string array)
   - `correct` (integer)
   - `explanation` (string)
   - `topic` (string)
   - `difficulty` (string: `Easy` | `Medium` | `Hard`)
   - `stream` (string)
   - `imageUrl` (string, optional)
   - `diagramSvg` (string, large size e.g. `10000+`, optional)
   - `allowDiagramGen` (boolean, optional)
3. **Add optional env vars to `.env.local`:**
   ```env
   NEXT_PUBLIC_APPWRITE_COLLECTION_QUESTIONS=your_questions_collection_id
   NEXT_PUBLIC_APPWRITE_BUCKET_DIAGRAMS=your_diagrams_bucket_id
   ```
4. **Use the ready-made helpers in `src/appwrite/config.ts`:**
   - Upload a PYQ JPEG/PNG: `const { fileId, url } = await appwriteServices.uploadDiagramImage(file)`
   - Persist an AI-generated SVG back to a saved question (so future students never wait):
     `await appwriteServices.saveQuestionDiagram(questionId, diagramSvg)`

---

## 6. How to Add More Branches or Questions

To add another branch (e.g., ECE, EE, ME):
1. Create a file like `src/app/(data)/eceQuestions.ts` exporting `Question[]`.
2. Re-export it from `src/app/(data)/staticData.tsx`.
3. Add a branch condition for the instant button in `src/app/practice/page.tsx` (matching how `Computer Science` works).
4. Attach `diagramSvg` or `imageUrl` only where needed — everything else automatically supports on-demand AI diagram generation.

---

## 7. Expansion to All 7 GATE Branches

The exact same architecture (`Question` type + pre-built dark-theme SVGs + on-demand AI diagram fallback) has now been rolled out across **every engineering branch** defined in `src/app/(data)/staticData.tsx` — **104 curated questions** total (**31 with pre-built inline SVGs**, **73 ready for on-demand AI diagram generation**).

### Branch Coverage Matrix

| Branch (`streams`) | Data File | Total Questions | Pre-Built SVGs | On-Demand AI Diagram | Diagram Topics Included |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Computer Science** | `src/app/(data)/csQuestions.ts` | 20 | 7 | 13 | Logic circuit, BST, MST graph, DFA, Deadlock RAG, Network domains, 5-stage CPU pipeline |
| **Electronics & Communication** | `src/app/(data)/eceQuestions.ts` | 14 | 4 | 10 | Inverting op-amp, unity-feedback control block, series-parallel resistors, NAND gate |
| **Electrical Engineering** | `src/app/(data)/eeQuestions.ts` | 14 | 4 | 10 | DC voltage divider, ideal 1-φ transformer, 2nd-order damping curves, half-wave rectifier |
| **Mechanical Engineering** | `src/app/(data)/meQuestions.ts` | 14 | 4 | 10 | Simply supported beam, Carnot P-V cycle, block friction FBD, converging pipe flow |
| **Civil Engineering** | `src/app/(data)/ceQuestions.ts` | 14 | 4 | 10 | Cantilever beam, soil 3-phase diagram, open rectangular channel, WCB compass bearing |
| **Chemical Engineering** | `src/app/(data)/cheQuestions.ts` | 14 | 4 | 10 | Composite wall conduction, steady-state mixer, feedback control loop, CSTR vs PFR |
| **Instrumentation Engineering** | `src/app/(data)/inQuestions.ts` | 14 | 4 | 10 | Wheatstone bridge, series RC circuit, LVDT null position, non-inverting op-amp |
| **Total** | **7 branch files** | **104** | **31** | **73** | **All topics in `staticData.tsx` covered** |

### Additional Files Added / Updated for Multi-Branch Support

| File | Change | What Stayed Identical |
| :--- | :--- | :--- |
| `src/app/(data)/eceQuestions.ts` | New curated ECE question bank (14 Qs, 4 SVGs). | — |
| `src/app/(data)/eeQuestions.ts` | New curated EE question bank (14 Qs, 4 SVGs). | — |
| `src/app/(data)/meQuestions.ts` | New curated ME question bank (14 Qs, 4 SVGs). | — |
| `src/app/(data)/ceQuestions.ts` | New curated CE question bank (14 Qs, 4 SVGs). | — |
| `src/app/(data)/cheQuestions.ts` | New curated ChE question bank (14 Qs, 4 SVGs). | — |
| `src/app/(data)/inQuestions.ts` | New curated IN question bank (14 Qs, 4 SVGs). | — |
| `src/app/(data)/staticData.tsx` | Imported and re-exported all 7 branch banks plus a `branchQuestionBanks: Record<string, Question[]>` lookup map. | `streams`, `topics`, and `sampleQuestions` unchanged. |
| `src/app/practice/page.tsx` | Generalized `startCSQuestionBank()` into `startBranchQuestionBank()` using `branchQuestionBanks[selectedStream]`; updated button label to **"Practice Question Bank (Instant)"** and dynamically displays the question & diagram counts for the selected branch. | Original AI **"Start Practice Session"** button and `/api/generate` flow unchanged. |

### How Students Use Any Branch
1. Open `/practice`.
2. Choose **any** of the 7 Engineering Streams.
3. Optionally select topics, difficulty, and question count.
4. Click **"Practice Question Bank (Instant)"** to load curated questions (with pre-built SVGs first) in **0 ms**, or click **"Start Practice Session"** for the original Gemini AI question generator.
5. Inside `/quiz`, questions with `imageUrl` or `diagramSvg` render immediately with click-to-zoom; questions without a diagram show the non-blocking **"Generate Diagram (AI)"** button (cached in Zustand across Previous/Next).

---

## 8. Strict GATE Image-Based Question Mode (Latest Update)

Updated the entire codebase so MindGate matches the **real GATE exam** behavior:
- **Image-based questions (`requiresDiagram: true`)** arrive **with their required diagram/image already attached** (no blank slots).
- **Non-image-based questions (`requiresDiagram: false`)** have **NO image generated, NO empty diagram box, and NO unnecessary "Generate Diagram" button**.

### Exact Changes Made

| File | What Changed |
| :--- | :--- |
| `src/lib/question-types.ts` | Added `requiresDiagram?: boolean` to `Question` (kept `allowDiagramGen?: boolean` as an optional override). |
| `src/app/utils/AIModel.ts` | Updated `generateAIQuestions()` prompt and `responseSchema` to return `requiresDiagram` and nullable `diagramSvg`: generates a dark-theme SVG **only** when `requiresDiagram: true` (typically 20%–35% of diagram-friendly topics), forces `diagramSvg: null` and `allowDiagramGen: false` when `requiresDiagram: false`, and runs a targeted server-side fallback via `generateQuestionDiagram()` only if an image-based question's SVG came back missing/invalid. |
| `src/app/(data)/staticData.tsx` | Added `withDiagramFlag()` helper inside `branchQuestionBanks` so all 31 pre-built diagram questions across all 7 branches get `requiresDiagram: true` and all 73 text/math-only questions get `requiresDiagram: false, allowDiagramGen: false`. |
| `src/app/quiz/QuizPageInner.tsx` | Shows an **`Image-Based`** badge on image-based questions; renders `imageUrl` or `diagramSvg` immediately with click-to-zoom; shows the **"Generate Diagram (AI)"** retry button **only** if `requiresDiagram === true` (or `allowDiagramGen === true`) and the diagram is missing; renders **nothing** for non-image-based questions. |
| `src/app/practice/page.tsx` | Updated the summary line under **"Practice Question Bank (Instant)"** to show the exact split of image-based vs. text-only questions for the selected branch. |

---

## 9. End-of-Quiz Explanations, Appwrite Exception Fix & Official GATE Link

### A. Compact Quiz Completed Dashboard, Skip Option & Per-Question Explanations (`src/app/quiz/QuizPageInner.tsx`)
- **During the quiz:** No score, no explanation card, and no green/red answer reveal appear alongside the question. Header shows `Attempted: X/Y` (and `Skipped` count when applicable). Added a **`Skip`** button alongside **Previous** and **Next Question / Submit & Finish Quiz** so students can skip questions cleanly without recording an answer.
- **After final submission (`showResult === true`):**
  - Displays a **LeetCode-style metrics dashboard** with a circular SVG donut ring and progress bars for **Test Score** (strictly calculated on **correct questions**), **Total Submission**, **Attempted** (split into Correct / Incorrect), and **Not Attempted / Skipped**.
  - Keeps **one compact Question Breakdown list** inside the summary card (no duplicate stacked section below). Each row has an **`Explain`** button at its right end; clicking **`Explain`** expands **only that question's** details directly underneath (question text, Your Answer vs. Correct Answer, **`Image Reference`** diagram with click-to-zoom for image-based questions, and the explanation).

### B. Appwrite Exception Fix
Root causes identified:
1. `src/app/dashboard/page.tsx` called `appwriteServices.getUserStats(user.id)` directly from the browser — for any new user without a stats document, Appwrite returned HTTP `404` (`AppwriteException: Document with the requested ID could not be found.`).
2. `src/appwrite/config.ts` used the experimental `databases.upsertDocument(...)` endpoint (flagged experimental in `appwrite@18.2.0`), and initialized the client even when env vars were missing.
3. Because authentication uses **Clerk** (not Appwrite Account sessions), browser-side Appwrite calls execute as guests and fail with `401/403` when collection permissions restrict guest access.
4. `src/conf/config.ts` wrapped unset env vars with `String(...)` (producing `"undefined"`) and did not fall back to `.env.local`'s `NEXT_PUBLIC_APPWRITE_STORAGE_ID`.

Fixes applied:
- **`src/conf/config.ts`:** Safely trims env values, defaults unset vars to `""`, and maps `appwriteBucketDiagrams` to `NEXT_PUBLIC_APPWRITE_BUCKET_DIAGRAMS || NEXT_PUBLIC_APPWRITE_STORAGE_ID || ""`.
- **`src/appwrite/config.ts`:** Safely guards initialization, replaces experimental `upsertDocument` with standard `updateDocument` → `createDocument` on `404`, and makes `getUserStats()` return `null` on `404` instead of throwing.
- **`src/app/api/user-stats/route.ts`:** New authenticated server route (`GET` / `POST`) using Clerk `auth()` + `node-appwrite` (`APPWRITE_API_KEY`) with `Databases` → `TablesDB` compatibility fallback and clean `404` handling.
- **`src/app/dashboard/page.tsx` & `src/app/quiz/QuizPageInner.tsx`:** Switched user stats reads/writes to `/api/user-stats` with a once-only submission guard (`statsSubmittedRef`).

### C. Official GATE 2027 Mock Test Links (`https://gate2027.iitm.ac.in/mock_test_links`)
- All **104 existing curated questions** across all 7 branches (`31` image-based with SVGs, `73` text-only) are preserved unchanged.
- The page `https://gate2027.iitm.ac.in/mock_test_links` hosts links to interactive CBT mock test interfaces (with dummy login and no official answer evaluation/downloadable JSON). Added an **Official GATE 2027 Mock Test Links** button on `/dashboard` under Previous Year Papers. To import exact past-year questions verbatim, download the official PDF(s) + answer key from the IIT Madras portal's Download section and place/share them so they can be parsed accurately.

---

## 10. Security Note on Existing Code

While reviewing `src/app/utils/AIModel.ts`, note that line 13 currently has:
```ts
console.log("KEY:", process.env.GEMINI_API_KEY);
```
It was left untouched to keep existing code minimal, but you should remove that line before deploying to production so your Gemini API key is never written to server logs.
