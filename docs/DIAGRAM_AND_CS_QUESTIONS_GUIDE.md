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

## 7. Security Note on Existing Code

While reviewing `src/app/utils/AIModel.ts`, note that line 12 currently has:
```ts
console.log("KEY:", process.env.GEMINI_API_KEY);
```
It was left untouched to keep existing code minimal, but you should remove that line before deploying to production so your Gemini API key is never written to server logs.
