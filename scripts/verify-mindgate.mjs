/**
 * Automated virtual test suite for MindGate:
 * - SVG Sanitizer unit tests (XSS stripping, fence stripping, valid SVG preservation)
 * - All 7 GATE branch question banks (schema, options, topics, duplicate IDs, strict image-based flags)
 * - All 31 pre-built SVG diagrams (XML validity check, viewBox, dark-mode & security rules)
 * - Quiz scoring / Skip / Attempted / Not Attempted / Donut ring math verification
 * - Environment variable presence check (prints names & status only, NEVER secret values)
 *
 * Run with: node scripts/verify-mindgate.mjs
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createRequire } from "node:module";
import vm from "node:vm";

const ROOT = process.cwd();
const require = createRequire(import.meta.url);

// ---------------------------------------------------------------------------
// Minimal TypeScript module loader (uses project's installed `typescript`)
// ---------------------------------------------------------------------------
const moduleCache = new Map();

function resolveLocalModule(fromDir, specifier) {
  const basePath = specifier.startsWith("@/")
    ? path.join(ROOT, "src", specifier.slice(2))
    : path.resolve(fromDir, specifier);

  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.js`,
    path.join(basePath, "index.ts"),
    path.join(basePath, "index.tsx"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function loadTsModule(filePath) {
  const normalized = path.resolve(filePath);
  if (moduleCache.has(normalized)) {
    return moduleCache.get(normalized).exports;
  }

  const source = fs.readFileSync(normalized, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: normalized,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      jsx: ts.JsxEmit.React,
    },
  });

  const mod = { exports: {} };
  moduleCache.set(normalized, mod);

  const localRequire = (specifier) => {
    if (specifier.startsWith(".") || specifier.startsWith("@/")) {
      const resolved = resolveLocalModule(path.dirname(normalized), specifier);
      if (!resolved) {
        throw new Error(`Cannot resolve module "${specifier}" from ${normalized}`);
      }
      return loadTsModule(resolved);
    }
    return require(specifier);
  };

  const wrapped = vm.runInThisContext(
    `(function(exports, require, module, __filename, __dirname) { ${outputText}\n})`,
    { filename: normalized }
  );
  wrapped(mod.exports, localRequire, mod, normalized, path.dirname(normalized));
  return mod.exports;
}

// ---------------------------------------------------------------------------
// Simple test runner
// ---------------------------------------------------------------------------
let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err instanceof Error ? err.message : String(err)}`);
  }
}

// ---------------------------------------------------------------------------
// 1. SVG Sanitizer Unit Tests
// ---------------------------------------------------------------------------
console.log("\n[1] SVG Sanitizer Tests (src/lib/sanitize-svg.ts)");
const { sanitizeSvg } = loadTsModule(path.join(ROOT, "src/lib/sanitize-svg.ts"));

runTest("returns null for null, undefined, empty, or non-SVG strings", () => {
  assert.equal(sanitizeSvg(null), null);
  assert.equal(sanitizeSvg(undefined), null);
  assert.equal(sanitizeSvg(""), null);
  assert.equal(sanitizeSvg("   "), null);
  assert.equal(sanitizeSvg("<div>not svg</div>"), null);
  assert.equal(sanitizeSvg("<svg>unclosed"), null);
});

runTest("strips markdown code fences and extracts <svg>...</svg>", () => {
  const input = "Here is diagram:\n```svg\n<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"20\"/></svg>\n```";
  const out = sanitizeSvg(input);
  assert.ok(out);
  assert.ok(out.startsWith("<svg "));
  assert.ok(out.endsWith("</svg>"));
  assert.ok(!out.includes("```"));
});

runTest("strips <script>, <foreignObject>, <iframe>, <object>, <embed>", () => {
  const malicious = `<svg viewBox="0 0 10 10">
    <script>alert(1)</script>
    <foreignObject><div>xss</div></foreignObject>
    <iframe src="https://evil.test"></iframe>
    <object data="evil.swf"></object>
    <embed src="evil.swf"/>
    <circle cx="5" cy="5" r="3"/>
  </svg>`;
  const out = sanitizeSvg(malicious);
  assert.ok(out);
  assert.ok(!/<script/i.test(out));
  assert.ok(!/<foreignObject/i.test(out));
  assert.ok(!/<iframe/i.test(out));
  assert.ok(!/<object/i.test(out));
  assert.ok(!/<embed/i.test(out));
  assert.ok(out.includes("<circle"));
});

runTest("strips inline on* event handlers, external hrefs, and javascript: URIs", () => {
  const malicious = `<svg viewBox="0 0 10 10" onload="alert(1)" onclick='alert(2)' onmouseover=alert(3)>
    <a href="https://evil.test"><text>link</text></a>
    <use xlink:href="https://evil.test/x.svg#a"/>
    <use href="#local-marker"/>
    <path d="M0 0 L10 10" fill="javascript:alert(4)"/>
  </svg>`;
  const out = sanitizeSvg(malicious);
  assert.ok(out);
  assert.ok(!/\sonload\s*=/i.test(out));
  assert.ok(!/\sonclick\s*=/i.test(out));
  assert.ok(!/\sonmouseover\s*=/i.test(out));
  assert.ok(!/https:\/\/evil\.test/i.test(out));
  assert.ok(!/javascript:/i.test(out));
  assert.ok(out.includes('href="#local-marker"'));
});

// ---------------------------------------------------------------------------
// 2. All 7 Branch Question Banks & Pre-built SVG Validation
// ---------------------------------------------------------------------------
console.log("\n[2] Question Banks & SVG Diagram Tests (all 7 GATE branches)");
const { streams, topics, branchQuestionBanks } = loadTsModule(
  path.join(ROOT, "src/app/(data)/staticData.tsx")
);

runTest("all 7 streams in staticData.tsx have a question bank", () => {
  assert.equal(streams.length, 7);
  for (const stream of streams) {
    assert.ok(
      Array.isArray(branchQuestionBanks[stream]) &&
      branchQuestionBanks[stream].length > 0,
      `Missing or empty bank for stream: ${stream}`
    );
  }
});

let totalQuestions = 0;
let totalImageBased = 0;
let totalTextOnly = 0;
const seenIds = new Set();

function assertBalancedSvgTags(svg, id) {
  // Check basic well-formedness for SVG tag pairs
  const openCloseRegex = /<\/?([a-zA-Z][a-zA-Z0-9:-]*)\b[^>]*?(\/?)>/g;
  const stack = [];
  let match;
  while ((match = openCloseRegex.exec(svg)) !== null) {
    const [full, tag, selfClose] = match;
    if (full.startsWith("</")) {
      const top = stack.pop();
      assert.equal(
        top,
        tag,
        `Mismatched closing tag </${tag}> (expected </${top}>) in SVG for ${id}`
      );
    } else if (selfClose !== "/") {
      stack.push(tag);
    }
  }
  assert.equal(
    stack.length,
    0,
    `Unclosed SVG tag(s) [${stack.join(", ")}] in ${id}`
  );
}

for (const stream of streams) {
  const bank = branchQuestionBanks[stream] || [];
  const validTopics = new Set(topics[stream] || []);
  const imageCount = bank.filter((q) => q.requiresDiagram).length;
  const textCount = bank.length - imageCount;

  totalQuestions += bank.length;
  totalImageBased += imageCount;
  totalTextOnly += textCount;

  runTest(
    `${stream}: ${bank.length} Qs (${imageCount} image-based, ${textCount} text-only) valid schema & unique IDs`,
    () => {
      for (const q of bank) {
        assert.ok(q.id, `Missing id in ${stream}`);
        assert.ok(!seenIds.has(q.id), `Duplicate question ID: ${q.id}`);
        seenIds.add(q.id);

        assert.equal(typeof q.question, "string");
        assert.ok(q.question.trim().length > 10, `Question too short: ${q.id}`);
        assert.ok(
          Array.isArray(q.options) && q.options.length === 4,
          `Must have 4 options: ${q.id}`
        );
        assert.ok(
          Number.isInteger(q.correct) && q.correct >= 0 && q.correct <= 3,
          `Invalid correct index (${q.correct}) in ${q.id}`
        );
        assert.ok(
          typeof q.explanation === "string" && q.explanation.trim().length > 10,
          `Explanation too short: ${q.id}`
        );
        assert.ok(
          ["Easy", "Medium", "Hard"].includes(q.difficulty),
          `Invalid difficulty "${q.difficulty}" in ${q.id}`
        );
        assert.ok(
          validTopics.has(q.topic),
          `Topic "${q.topic}" not found in staticData.topics["${stream}"] for ${q.id}`
        );

        // Strict GATE image-based rule check
        if (q.diagramSvg || q.imageUrl) {
          assert.equal(
            q.requiresDiagram,
            true,
            `Visual question ${q.id} must have requiresDiagram: true`
          );
        } else {
          assert.equal(
            q.requiresDiagram,
            false,
            `Text-only question ${q.id} must have requiresDiagram: false`
          );
          assert.equal(
            q.allowDiagramGen,
            false,
            `Text-only question ${q.id} must have allowDiagramGen: false`
          );
        }
      }
    }
  );

  runTest(`${stream}: all pre-built SVGs are well-formed, safe, and have viewBox`, () => {
    for (const q of bank) {
      if (!q.diagramSvg) continue;
      const clean = sanitizeSvg(q.diagramSvg);
      assert.ok(clean, `sanitizeSvg returned null for ${q.id}`);
      assert.ok(
        /viewBox\s*=\s*"\d+\s+\d+\s+\d+\s+\d+"/.test(clean),
        `Missing valid viewBox in ${q.id}`
      );
      assert.ok(
        clean.includes('xmlns="http://www.w3.org/2000/svg"'),
        `Missing xmlns in ${q.id}`
      );
      assert.ok(!/<script/i.test(clean), `Forbidden <script> in ${q.id}`);
      assert.ok(!/<foreignObject/i.test(clean), `Forbidden <foreignObject> in ${q.id}`);
      assertBalancedSvgTags(clean, q.id);
    }
  });
}

console.log(
  `  INFO  Verified ${totalQuestions} total questions (${totalImageBased} image-based SVGs, ${totalTextOnly} text-only)`
);

// ---------------------------------------------------------------------------
// 3. Quiz State, Skip, Score &  Donut Ring Math Tests
// ---------------------------------------------------------------------------
console.log("\n[3] Quiz Scoring, Skip & Donut Metrics Math Tests");

function computeMetrics(questions, answers, skippedMap) {
  const totalQuestions = questions.length;
  const attemptedCount = Object.keys(answers).length;
  const notAttemptedCount = totalQuestions - attemptedCount;
  const skippedCount = Object.keys(skippedMap).filter(
    (k) => answers[Number(k)] === undefined
  ).length;
  const correctCount = questions.reduce(
    (acc, q, idx) => (answers[idx] === q.correct ? acc + 1 : acc),
    0
  );
  const incorrectCount = Math.max(0, attemptedCount - correctCount);
  const overallAccuracy =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const attemptedAccuracy =
    attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const correctLen =
    totalQuestions > 0 ? (correctCount / totalQuestions) * circumference : 0;
  const incorrectLen =
    totalQuestions > 0 ? (incorrectCount / totalQuestions) * circumference : 0;
  const notAttemptedLen = Math.max(
    0,
    circumference - correctLen - incorrectLen
  );

  return {
    totalQuestions,
    attemptedCount,
    notAttemptedCount,
    skippedCount,
    correctCount,
    incorrectCount,
    overallAccuracy,
    attemptedAccuracy,
    circumference,
    correctLen,
    incorrectLen,
    notAttemptedLen,
  };
}

runTest("mixed quiz: correct, incorrect, skipped, and unvisited", () => {
  const qs = branchQuestionBanks["Computer Science"].slice(0, 5);
  const answers = {
    0: qs[0].correct, // correct
    1: (qs[1].correct + 1) % 4, // incorrect
    3: qs[3].correct, // correct
  };
  const skipped = { 2: true, 3: true }; // Q3 was later answered so must NOT count as skipped
  const m = computeMetrics(qs, answers, skipped);

  assert.equal(m.totalQuestions, 5);
  assert.equal(m.attemptedCount, 3);
  assert.equal(m.notAttemptedCount, 2);
  assert.equal(m.skippedCount, 1);
  assert.equal(m.correctCount, 2);
  assert.equal(m.incorrectCount, 1);
  assert.equal(m.overallAccuracy, 40);
  assert.equal(m.attemptedAccuracy, 67);
  assert.equal(m.attemptedCount + m.notAttemptedCount, m.totalQuestions);
  assert.equal(m.correctCount + m.incorrectCount, m.attemptedCount);
  assert.ok(
    Math.abs(m.correctLen + m.incorrectLen + m.notAttemptedLen - m.circumference) <
    1e-9
  );
});

runTest("all skipped quiz has zero NaN and 0 score", () => {
  const qs = branchQuestionBanks["Electrical Engineering"].slice(0, 4);
  const m = computeMetrics(qs, {}, { 0: true, 1: true, 2: true, 3: true });
  assert.equal(m.correctCount, 0);
  assert.equal(m.attemptedCount, 0);
  assert.equal(m.notAttemptedCount, 4);
  assert.equal(m.skippedCount, 4);
  assert.equal(m.overallAccuracy, 0);
  assert.equal(m.attemptedAccuracy, 0);
  assert.ok(Number.isFinite(m.correctLen));
});

runTest("perfect quiz gives 100% score and full green ring", () => {
  const qs = branchQuestionBanks["Mechanical Engineering"].slice(0, 3);
  const answers = {
    0: qs[0].correct,
    1: qs[1].correct,
    2: qs[2].correct,
  };
  const m = computeMetrics(qs, answers, {});
  assert.equal(m.correctCount, 3);
  assert.equal(m.incorrectCount, 0);
  assert.equal(m.notAttemptedCount, 0);
  assert.equal(m.overallAccuracy, 100);
  assert.ok(Math.abs(m.correctLen - m.circumference) < 1e-9);
});

// ---------------------------------------------------------------------------
// 4. Environment Config & Required Keys Check (no secret values printed)
// ---------------------------------------------------------------------------
console.log("\n[4] Environment & Appwrite Config Tests (src/conf/config.ts)");

runTest(".env.local contains required Clerk, Gemini & Appwrite keys", () => {
  const envPath = path.join(ROOT, ".env.local");
  assert.ok(fs.existsSync(envPath), ".env.local file is missing");
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  const keys = new Set();
  for (const line of lines) {
    const match = line.match(/^\s*([^#=\s]+)\s*=\s*(.+)\s*$/);
    if (match) keys.add(match[1]);
  }
  const required = [
    "GEMINI_API_KEY",
    "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
    "CLERK_SECRET_KEY",
    "NEXT_PUBLIC_APPWRITE_URL",
    "NEXT_PUBLIC_APPWRITE_PROJECT_ID",
    "NEXT_PUBLIC_APPWRITE_DATABASE_ID",
    "NEXT_PUBLIC_APPWRITE_COLLECTION_USER_STATS",
    "APPWRITE_API_KEY",
  ];
  for (const key of required) {
    assert.ok(keys.has(key), `Missing or empty env var: ${key}`);
  }
});

runTest("src/conf/config.ts falls back to NEXT_PUBLIC_APPWRITE_STORAGE_ID", () => {
  const prevDiag = process.env.NEXT_PUBLIC_APPWRITE_BUCKET_DIAGRAMS;
  const prevStor = process.env.NEXT_PUBLIC_APPWRITE_STORAGE_ID;
  delete process.env.NEXT_PUBLIC_APPWRITE_BUCKET_DIAGRAMS;
  process.env.NEXT_PUBLIC_APPWRITE_STORAGE_ID = "test-bucket-id";

  const confPath = path.join(ROOT, "src/conf/config.ts");
  moduleCache.delete(path.resolve(confPath));
  const conf = loadTsModule(confPath).default;
  assert.equal(conf.appwriteBucketDiagrams, "test-bucket-id");

  if (prevDiag === undefined) delete process.env.NEXT_PUBLIC_APPWRITE_BUCKET_DIAGRAMS;
  else process.env.NEXT_PUBLIC_APPWRITE_BUCKET_DIAGRAMS = prevDiag;
  if (prevStor === undefined) delete process.env.NEXT_PUBLIC_APPWRITE_STORAGE_ID;
  else process.env.NEXT_PUBLIC_APPWRITE_STORAGE_ID = prevStor;
});

runTest("Appwrite client wrapper does not use experimental upsertDocument", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/appwrite/config.ts"), "utf8");
  assert.ok(!src.includes("upsertDocument("), "Found experimental upsertDocument call");
  assert.ok(src.includes("updateDocument("), "Expected updateDocument call");
  assert.ok(src.includes("createDocument("), "Expected createDocument fallback");
});

runTest("API routes exist for generate, generate-diagram, user-stats, and paused-test", () => {
  const routes = [
    ["src/app/api/generate/route.ts", ["export async function POST"]],
    ["src/app/api/generate-diagram/route.ts", ["export async function POST"]],
    ["src/app/api/user-stats/route.ts", ["export async function GET", "export async function POST"]],
    ["src/app/api/paused-test/route.ts", ["export async function GET", "export async function POST", "export async function DELETE"]],
  ];
  for (const [rel, handlers] of routes) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing route: ${rel}`);
    const content = fs.readFileSync(full, "utf8");
    for (const h of handlers) {
      assert.ok(content.includes(h), `Missing handler "${h}" in ${rel}`);
    }
  }
});

runTest("src/conf/config.ts supports optional NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS", () => {
  const prev = process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS;
  process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS = "test-details-id";
  const confPath = path.join(ROOT, "src/conf/config.ts");
  moduleCache.delete(path.resolve(confPath));
  const conf = loadTsModule(confPath).default;
  assert.equal(conf.appwriteCollectionTestDetails, "test-details-id");
  if (prev === undefined) delete process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS;
  else process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_TEST_DETAILS = prev;
});

// ---------------------------------------------------------------------------
// 5. Two-Phase AI Generation & Security Checks
// ---------------------------------------------------------------------------
console.log("\n[5] AI Generation Reliability & Security Tests (src/app/utils/AIModel.ts)");

const aiModelSrc = fs.readFileSync(
  path.join(ROOT, "src/app/utils/AIModel.ts"),
  "utf8"
);

runTest("AIModel.ts does NOT log GEMINI_API_KEY", () => {
  assert.ok(
    !/console\.log\s*\([^)]*GEMINI_API_KEY/.test(aiModelSrc),
    "Found console.log leaking GEMINI_API_KEY"
  );
});

runTest("AIModel.ts implements retry, safe JSON parsing, and two-phase SVG generation", () => {
  assert.ok(aiModelSrc.includes("withRetry("), "Missing withRetry helper");
  assert.ok(aiModelSrc.includes("safeParseJson"), "Missing safeParseJson helper");
  assert.ok(aiModelSrc.includes("requiresDiagram"), "Missing requiresDiagram flag");
  assert.ok(aiModelSrc.includes("generateQuestionDiagram("), "Missing Phase 2 diagram generation call");
  assert.ok(aiModelSrc.includes("batch"), "Missing batched Phase 2 diagram generation");
  assert.ok(aiModelSrc.includes("sanitizeSvg("), "Missing sanitizeSvg call");
});

runTest("/api/generate validates stream and clamps questionCount", () => {
  const genRouteSrc = fs.readFileSync(
    path.join(ROOT, "src/app/api/generate/route.ts"),
    "utf8"
  );
  assert.ok(genRouteSrc.includes("status: 400"), "Missing 400 validation response");
  assert.ok(genRouteSrc.includes("429"), "Missing 429 rate-limit status mapping");
});

// ---------------------------------------------------------------------------
// 6. Instant Question Bank Exact-Count Top-Up Tests (all 7 branches)
// ---------------------------------------------------------------------------
console.log("\n[6] Instant Question Bank Exact-Count Top-Up Tests");

function selectInstantQuestions(bank, selectedTopics, targetDifficulty, targetCount) {
  const sortPool = (list) =>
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
      ? sortPool(bank.filter((q) => selectedTopics.includes(q.topic)))
      : sortPool(bank);

  const selected = [...matchingTopics.slice(0, targetCount)];
  if (selected.length < targetCount) {
    const usedIds = new Set(selected.map((q) => q.id));
    const extras = sortPool(bank.filter((q) => !usedIds.has(q.id)));
    selected.push(...extras.slice(0, targetCount - selected.length));
  }
  return selected;
}

for (const stream of streams) {
  const bank = branchQuestionBanks[stream];
  runTest(`${stream}: every slider count (5, 10, 15, 20) returns exact unique count even with 1 topic`, () => {
    const singleTopic = [topics[stream][0]];
    for (const count of [5, 10, 15, 20]) {
      const picked = selectInstantQuestions(bank, singleTopic, "Medium", count);
      assert.equal(picked.length, count, `${stream} returned ${picked.length} instead of ${count}`);
      const ids = new Set(picked.map((q) => q.id));
      assert.equal(ids.size, count, `${stream} had duplicate IDs for count=${count}`);
      assert.equal(
        picked[0].topic,
        singleTopic[0],
        `${stream} did not prioritize selected topic "${singleTopic[0]}" first`
      );
    }
  });
}

// ---------------------------------------------------------------------------
// 7. Zustand Store: Pause Draft, Persist & Completed History Tests
// ---------------------------------------------------------------------------
console.log("\n[7] Zustand Store Pause / Resume & History Tests");

const memoryStorage = new Map();
const prevLocalStorage = globalThis.localStorage;
globalThis.localStorage = {
  getItem: (k) => (memoryStorage.has(k) ? memoryStorage.get(k) : null),
  setItem: (k, v) => memoryStorage.set(k, String(v)),
  removeItem: (k) => memoryStorage.delete(k),
  clear: () => memoryStorage.clear(),
};

try {
  const storePath = path.join(ROOT, "src/app/store/quizZustandStore.js");
  moduleCache.delete(path.resolve(storePath));
  const useZustandStore = loadTsModule(storePath).default;

  runTest("store persists pausedTest & QuizQuestions, excludes userDetails and resumeRequested", () => {
    const sampleQs = branchQuestionBanks["Computer Science"].slice(0, 3);
    useZustandStore.getState().setUserDetails({ id: "user_secret_123", name: "Test" });
    useZustandStore.getState().setQuizQuestions(sampleQs);
    useZustandStore.getState().setPausedTest({
      questions: sampleQs,
      currentQuestion: 1,
      answers: { 0: sampleQs[0].correct },
      skippedQuestions: {},
      score: 1,
      timeLeft: 185,
      status: "paused",
      savedAt: "2026-12-26T00:00:00.000Z",
    });
    useZustandStore.getState().setResumeRequested(true);

    const raw = memoryStorage.get("mindgate-quiz-store");
    assert.ok(raw, "Expected persisted key 'mindgate-quiz-store' in localStorage");
    const parsed = JSON.parse(raw);
    assert.equal(parsed.state.pausedTest.currentQuestion, 1);
    assert.equal(parsed.state.pausedTest.timeLeft, 185);
    assert.equal(parsed.state.QuizQuestions.length, 3);
    assert.equal(parsed.state.userDetails, undefined, "userDetails must NOT be persisted");
    assert.equal(parsed.state.resumeRequested, undefined, "resumeRequested must NOT be persisted");
  });

  runTest("updateQuestionDiagram caches generated SVG on exact question index", () => {
    const testSvg = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="10"/></svg>';
    useZustandStore.getState().updateQuestionDiagram(2, testSvg);
    const updated = useZustandStore.getState().QuizQuestions[2];
    assert.equal(updated.diagramSvg, testSvg);
  });

  runTest("clearPausedTest wipes paused draft and resets resumeRequested", () => {
    useZustandStore.getState().clearPausedTest();
    assert.equal(useZustandStore.getState().pausedTest, null);
    assert.equal(useZustandStore.getState().resumeRequested, false);
  });

  runTest("addCompletedTest prepends newest entries and caps history at 20", () => {
    useZustandStore.getState().clearStore();
    for (let i = 1; i <= 25; i++) {
      useZustandStore.getState().addCompletedTest({
        id: `quiz-${i}`,
        title: `Topic ${i}`,
        stream: "Computer Science",
        totalQuestions: 5,
        attemptedCount: 5,
        correctCount: 4,
        accuracy: 80,
        completedAt: `2026-12-26T00:00:${String(i).padStart(2, "0")}Z`,
      });
    }
    const history = useZustandStore.getState().completedTests;
    assert.equal(history.length, 20, "History must be capped at 20 items");
    assert.equal(history[0].id, "quiz-25", "Newest quiz must be first");
    assert.equal(history[19].id, "quiz-6", "Oldest 5 quizzes must be dropped");
  });
} finally {
  if (prevLocalStorage === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = prevLocalStorage;
}

// ---------------------------------------------------------------------------
// 8. UI Component Contract Checks
// ---------------------------------------------------------------------------
console.log("\n[8] UI Component Wiring & Contract Tests");

runTest("Stopwatch.tsx calls onTick outside setTimeLeft updater", () => {
  const src = fs.readFileSync(
    path.join(ROOT, "src/app/_components/Stopwatch.tsx"),
    "utf8"
  );
  assert.ok(src.includes("onTick"), "Missing onTick prop");
  assert.ok(src.includes("onTimeUp"), "Missing onTimeUp prop");
  assert.ok(src.includes("setTimeLeft(newTime);"), "Expected direct setTimeLeft(newTime)");
  assert.ok(!src.includes("setTimeLeft((prev) => {"), "Found old updater calling onTick inside setTimeLeft");
});

runTest("QuizPageInner.tsx wires Pause, Blur Overlay, Skip, Explain, History & Draft Clear", () => {
  const src = fs.readFileSync(
    path.join(ROOT, "src/app/quiz/QuizPageInner.tsx"),
    "utf8"
  );
  const checks = [
    ["isRunning={!showResult && !isPaused}", "Stopwatch pause wiring"],
    ["Test Paused — Resume when ready", "Pause overlay heading"],
    ["blur-md", "Blurred question overlay"],
    ["handleSaveAndExit", "Pause & Exit handler"],
    ["handleSkip", "Skip handler"],
    ["toggleExplanation", "Inline Explain toggle"],
    ["Image Reference (used in this explanation):", "Image-based explanation reference"],
    ["addCompletedTest(", "Completed quiz history save"],
    ["clearPausedTest()", "Draft clear on submit"],
    ["/api/quiz/submit", "Authoritative server-side quiz submission endpoint"],
    ["/api/paused-test", "Appwrite paused-test endpoint"],
    ["markedForReview", "Mark for Later state & persistence"],
    ["Check Overview", "Last-question Check Overview button"],
    ["Test Overview (Before Submit)", "Pre-submit Test Overview modal"],
    ["attemptedDiagramsRef", "One-shot auto SVG diagram guard"],
    ["updateQuestionDiagram(targetIndex, cleanSvg)", "Race-safe targetIndex diagram write"],
  ];
  for (const [needle, label] of checks) {
    assert.ok(src.includes(needle), `Missing ${label} (${needle}) in QuizPageInner.tsx`);
  }
});

runTest("dashboard/page.tsx wires Resume Paused Test banner and Past Tests & Solutions", () => {
  const src = fs.readFileSync(
    path.join(ROOT, "src/app/dashboard/page.tsx"),
    "utf8"
  );
  assert.ok(src.includes("Resume Paused Test"), "Missing Resume Paused Test banner");
  assert.ok(src.includes("/api/paused-test"), "Missing cross-device paused-test fetch");
  assert.ok(src.includes("Past Tests & Solutions"), "Expected Past Tests & Solutions section");
  assert.ok(src.includes("/api/test-attempts"), "Expected /api/test-attempts integration");
  assert.ok(src.includes("gate2027.iitm.ac.in/mock_test_links"), "Missing GATE 2027 mock test link");
});

runTest("practice/page.tsx wires Paused-Draft Warning & exact-count top-up", () => {
  const src = fs.readFileSync(
    path.join(ROOT, "src/app/practice/page.tsx"),
    "utf8"
  );
  assert.ok(src.includes("Paused Test In Progress"), "Missing paused test warning card");
  assert.ok(src.includes("confirmReplacePausedDraft"), "Missing replace-draft confirmation");
  assert.ok(src.includes("window.confirm("), "Missing confirmation dialog");
  assert.ok(src.includes("topped up from related topics"), "Missing exact-count top-up logic");
});

// ---------------------------------------------------------------------------
// 9. LaTeX / KaTeX Math Rendering Tests
// ---------------------------------------------------------------------------
console.log("\n[9] LaTeX / KaTeX Math Rendering Tests (src/lib/format-math.ts)");

const { splitMathSegments, hasLatexMath } = loadTsModule(
  path.join(ROOT, "src/lib/format-math.ts")
);
const katex = require("katex");

runTest("splits inline ($...$), display ($$...$$), \\(...\\), and \\[...\\] correctly", () => {
  const input =
    "Find $\\frac{x^2}{2}$ and \\(\\alpha + \\beta\\) given $$\\int_0^\\pi \\sin x\\,dx = 2$$ and \\[R_{th}\\]";
  const segs = splitMathSegments(input);
  const mathSegs = segs.filter((s) => s.type === "math");
  assert.equal(mathSegs.length, 4);
  assert.equal(mathSegs[0].display, false);
  assert.equal(mathSegs[0].value, "\\frac{x^2}{2}");
  assert.equal(mathSegs[1].display, false);
  assert.equal(mathSegs[1].value, "\\alpha + \\beta");
  assert.equal(mathSegs[2].display, true);
  assert.equal(mathSegs[2].value, "\\int_0^\\pi \\sin x\\,dx = 2");
  assert.equal(mathSegs[3].display, true);
  assert.equal(mathSegs[3].value, "R_{th}");
});

runTest("ignores escaped dollars (\\$) and spaced currency values ($ 100)", () => {
  assert.equal(hasLatexMath("Cost is \\$100 and budget is $ 500"), false);
  const segs = splitMathSegments("Price: \\$50");
  assert.equal(segs.length, 1);
  assert.equal(segs[0].type, "text");
  assert.equal(segs[0].value, "Price: $50");
});

runTest("auto-wraps bare LaTeX commands accidentally emitted without $...$", () => {
  const segs = splitMathSegments("Compute \\frac{a}{b} + \\sqrt{x} as \\theta \\to 0");
  const mathSegs = segs.filter((s) => s.type === "math");
  assert.equal(mathSegs.length, 4);
  assert.equal(mathSegs[0].value, "\\frac{a}{b}");
  assert.equal(mathSegs[1].value, "\\sqrt{x}");
  assert.equal(mathSegs[2].value, "\\theta");
  assert.equal(mathSegs[3].value, "\\to");
});

runTest("parses inline math with accidental inner spaces while still ignoring currency", () => {
  const segs = splitMathSegments("Solve $ x^2 + 1 = 0 $ and $ \\frac{a}{b} $ for $x$.");
  const mathSegs = segs.filter((s) => s.type === "math");
  assert.equal(mathSegs.length, 3);
  assert.equal(mathSegs[0].value, "x^2 + 1 = 0");
  assert.equal(mathSegs[1].value, "\\frac{a}{b}");
  assert.equal(mathSegs[2].value, "x");
  assert.equal(hasLatexMath("Price is $50 and budget is $100 per unit"), false);
});

runTest("cleans stray bare \\text{...} and \\% outside math delimiters", () => {
  const segs = splitMathSegments("Incurred for 20\\text{ %} of instructions (50\\%)");
  const combined = segs.map((s) => s.value).join("");
  assert.ok(!combined.includes("\\text"), "Raw \\text{} must not leak");
  assert.ok(!combined.includes("\\%"), "Raw \\% must not leak");
  assert.ok(combined.includes("20 %"));
  assert.ok(combined.includes("50%"));
});

runTest("repairs JSON-corrupted LaTeX control characters (\\f, \\t, \\b, \\r)", () => {
  const corrupted = "Compute $\u000crac{1}{2} + \u0008eta$ in $5\u0009ext{ ns}$";
  const segs = splitMathSegments(corrupted);
  const mathSegs = segs.filter((s) => s.type === "math");
  assert.equal(mathSegs.length, 2);
  assert.equal(mathSegs[0].value, "\\frac{1}{2} + \\beta");
  assert.equal(mathSegs[1].value, "5\\text{ ns}");
});

runTest("rewrites invalid \\begin{sum}/\\begin{prod} to valid \\sum/\\prod", () => {
  const segsInline = splitMathSegments("$f(X, Y, Z) = \\begin{sum}(1, 2, 4, 7)$");
  assert.equal(segsInline.filter((s) => s.type === "math")[0].value, "f(X, Y, Z) = \\sum(1, 2, 4, 7)");

  const segsBare = splitMathSegments("f(X, Y, Z) = \\begin{sum}(1, 2, 4, 7).");
  const mathSeg = segsBare.find((s) => s.type === "math");
  assert.ok(mathSeg, "Expected bare \\sum to be wrapped as math");
  assert.equal(mathSeg.value, "\\sum");
});

runTest("KaTeX renders valid HTML for inline & display formulas with no error thrown", () => {
  const htmlInline = katex.renderToString("\\Theta(n \\log^2 n)", {
    displayMode: false,
    throwOnError: false,
    strict: false,
    trust: false,
  });
  const htmlDisplay = katex.renderToString(
    "\\frac{V_2}{V_1} = \\frac{N_2}{N_1}",
    {
      displayMode: true,
      throwOnError: false,
      strict: false,
      trust: false,
    }
  );
  assert.ok(htmlInline.includes("katex"), "Expected KaTeX inline HTML");
  assert.ok(htmlDisplay.includes("katex-display"), "Expected KaTeX display HTML");
});

runTest("QuizPageInner.tsx uses MathText, layout.tsx imports katex CSS, AIModel requests LaTeX", () => {
  const quizSrc = fs.readFileSync(
    path.join(ROOT, "src/app/quiz/QuizPageInner.tsx"),
    "utf8"
  );
  const layoutSrc = fs.readFileSync(
    path.join(ROOT, "src/app/layout.tsx"),
    "utf8"
  );
  const mathCompSrc = fs.readFileSync(
    path.join(ROOT, "src/components/MathText.tsx"),
    "utf8"
  );
  const pastTestsSrc = fs.readFileSync(
    path.join(ROOT, "src/app/past-tests/page.tsx"),
    "utf8"
  );
  assert.ok(quizSrc.includes("<MathText "), "Missing <MathText /> in QuizPageInner.tsx");
  assert.ok(pastTestsSrc.includes("<MathText "), "Missing <MathText /> in past-tests/page.tsx");
  assert.ok(layoutSrc.includes("katex/dist/katex.min.css"), "Missing KaTeX CSS import in layout.tsx");
  assert.ok(mathCompSrc.includes("katex.renderToString"), "Missing katex.renderToString in MathText.tsx");
  assert.ok(aiModelSrc.includes("LaTeX Math Formatting"), "Missing LaTeX prompt instructions in AIModel.ts");
});

// ---------------------------------------------------------------------------
// 10. Security Audit Verification Tests (Zero Client-Side Answer Leakage)
// ---------------------------------------------------------------------------
console.log("\n[10] Security Audit Tests (src/lib/secure-quiz-cookie.ts)");

const {
  stripSensitiveQuestionFields,
  sealSolutionKey,
  unsealSolutionKey,
  splitIntoChunks,
} = loadTsModule(path.join(ROOT, "src/lib/secure-quiz-cookie.ts"));

runTest("stripSensitiveQuestionFields removes correct and explanation completely", () => {
  const sample = branchQuestionBanks["Computer Science"].slice(0, 3);
  const sanitized = stripSensitiveQuestionFields(sample);
  assert.equal(sanitized.length, 3);
  for (const q of sanitized) {
    assert.equal("correct" in q, false, "correct must be stripped");
    assert.equal("explanation" in q, false, "explanation must be stripped");
    assert.ok(q.question, "question text must remain");
    assert.equal(q.options.length, 4, "options must remain");
  }
});

runTest("sealSolutionKey / unsealSolutionKey round-trips and rejects tampering or wrong user", () => {
  const secret = "test-quiz-encryption-secret-32-chars!!";
  const solutions = [
    { questionId: "q_1", correct: 2, explanation: "Because $\\frac{1}{2}$." },
    { questionId: "q_2", correct: 0, explanation: "By Master Theorem." },
  ];
  const token = sealSolutionKey("user_A", "sess_1", solutions, { secret });
  assert.ok(!token.includes("Master Theorem"), "Ciphertext must be opaque");
  assert.ok(!token.includes("questionId"), "Ciphertext must be opaque");

  const valid = unsealSolutionKey(token, "user_A", { secret });
  assert.ok(valid);
  assert.equal(valid.solutions.length, 2);
  assert.equal(valid.solutions[0].correct, 2);
  assert.equal(typeof valid.startedAt, "number", "Expected server startedAt timestamp");
  assert.equal(typeof valid.allowedDurationSec, "number", "Expected server allowedDurationSec");

  // Wrong user rejected
  assert.equal(unsealSolutionKey(token, "user_B", { secret }), null);

  // Tampered ciphertext rejected
  const tampered = token.slice(0, -2) + (token.endsWith("A") ? "B" : "A") + token.slice(-1);
  assert.equal(unsealSolutionKey(tampered, "user_A", { secret }), null);
});

runTest("splitIntoChunks handles large encrypted payloads safely", () => {
  const big = "a".repeat(8000);
  const chunks = splitIntoChunks(big, 3400);
  assert.equal(chunks.length, 3);
  assert.equal(chunks.join(""), big);
});

runTest("Zustand store strips correct, explanation, score & sessionToken before localStorage persist", () => {
  const storeSrc = fs.readFileSync(
    path.join(ROOT, "src/app/store/quizZustandStore.js"),
    "utf8"
  );
  assert.ok(storeSrc.includes("sanitizeQuestions"), "Missing sanitizeQuestions in store");
  assert.ok(storeSrc.includes("sanitizePausedDraft"), "Missing sanitizePausedDraft in store");
  assert.ok(storeSrc.includes("version: 2"), "Expected persist version: 2");
  assert.ok(storeSrc.includes("migrate:"), "Expected migrate function for older snapshots");
});

runTest("API security routes exist with HttpOnly cookies and no answer key leaks", () => {
  const genSrc = fs.readFileSync(path.join(ROOT, "src/app/api/generate/route.ts"), "utf8");
  const startSrc = fs.readFileSync(path.join(ROOT, "src/app/api/quiz/start/route.ts"), "utf8");
  const verifySrc = fs.readFileSync(path.join(ROOT, "src/app/api/quiz/verify/route.ts"), "utf8");
  const submitSrc = fs.readFileSync(path.join(ROOT, "src/app/api/quiz/submit/route.ts"), "utf8");
  const cookieSrc = fs.readFileSync(path.join(ROOT, "src/lib/secure-quiz-cookie.ts"), "utf8");

  assert.ok(cookieSrc.includes("httpOnly: true"), "Cookies must be HttpOnly");
  assert.ok(cookieSrc.includes("aes-256-gcm"), "Must use AES-256-GCM encryption");
  assert.ok(genSrc.includes("stripSensitiveQuestionFields"), "/api/generate must strip answers");
  assert.ok(genSrc.includes("setQuizSecurityCookies"), "/api/generate must set HttpOnly cookies");
  assert.ok(startSrc.includes("stripSensitiveQuestionFields"), "/api/quiz/start must strip answers");
  assert.ok(verifySrc.includes("isCorrect:"), "/api/quiz/verify must return isCorrect boolean");
  assert.ok(!verifySrc.includes("explanation:"), "/api/quiz/verify must NOT leak explanation");
  assert.ok(submitSrc.includes("clearQuizSecurityCookies"), "/api/quiz/submit must clear cookies");
});

runTest("attachQuestionIds generates random opaque IDs while preserving server-side fingerprint", () => {
  const { attachQuestionIds } = loadTsModule(
    path.join(ROOT, "src/lib/quiz-sessions.ts")
  );
  const sample = branchQuestionBanks["Computer Science"].slice(0, 2);
  const run1 = attachQuestionIds(sample);
  const run2 = attachQuestionIds(sample);

  assert.notEqual(
    run1.questions[0].questionId,
    run2.questions[0].questionId,
    "questionId must be randomized per session, not static/predictable"
  );
  assert.ok(
    /^q_[0-9a-f]{16}$/.test(run1.questions[0].questionId),
    "questionId must be an opaque hex token"
  );
  assert.equal(
    run1.verifiableQuestions[0].fingerprint,
    run2.verifiableQuestions[0].fingerprint,
    "Server-side fingerprint must stay deterministic for duplicate detection"
  );
  assert.equal(
    "fingerprint" in run1.questions[0],
    false,
    "Server-side fingerprint must not be exposed on client question objects"
  );
});

runTest("local-test-attempts strips questions/answers on synced entries while preserving unsynced offline entries", () => {
  const localMem = new Map();
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (k) => (localMem.has(k) ? localMem.get(k) : null),
      setItem: (k, v) => localMem.set(k, String(v)),
      removeItem: (k) => localMem.delete(k),
      clear: () => localMem.clear(),
    },
  };

  try {
    const localMod = loadTsModule(
      path.join(ROOT, "src/lib/local-test-attempts.ts")
    );
    const uid = "user_sec_test";
    const sampleQuestion = {
      question: "What is 2 + 2?",
      options: ["1", "2", "3", "4"],
      correct: 3,
      selectedAnswer: 3,
      isCorrect: true,
      explanation: "Basic addition.",
      topic: "Arithmetic",
      difficulty: "Easy",
    };

    // 1. Seed a legacy synced entry that still has `correct` and `explanation`
    const legacyKey = `mindgate_test_attempts_${uid}`;
    localMem.set(
      legacyKey,
      JSON.stringify([
        {
          synced: true,
          record: {
            id: "remote_old_1",
            userId: uid,
            createdAt: "2026-12-20T00:00:00.000Z",
            stream: "Computer Science",
            difficulty: "Easy",
            topics: ["Arithmetic"],
            totalQuestions: 1,
            attemptedCount: 1,
            correctCount: 1,
            accuracy: 100,
            questions: [sampleQuestion],
          },
        },
        {
          synced: false,
          record: {
            id: "local_offline_1",
            userId: uid,
            createdAt: "2026-12-21T00:00:00.000Z",
            stream: "Computer Science",
            difficulty: "Easy",
            topics: ["Arithmetic"],
            totalQuestions: 1,
            attemptedCount: 1,
            correctCount: 1,
            accuracy: 100,
            questions: [sampleQuestion],
          },
        },
      ])
    );

    const readEntries = localMod.readLocalTestEntries(uid);
    const legacySynced = readEntries.find((e) => e.record.id === "remote_old_1");
    const offlineEntry = readEntries.find((e) => e.record.id === "local_offline_1");

    assert.equal(legacySynced.record.questions.length, 0, "Legacy synced entry must be scrubbed");
    assert.equal(legacySynced.record.correctCount, 1, "Summary metadata must be preserved");
    assert.equal(offlineEntry.record.questions.length, 1, "Unsynced offline entry must remain intact");

    // Confirm raw localStorage itself was scrubbed
    const rawAfterRead = localMem.get(legacyKey);
    const parsedAfterRead = JSON.parse(rawAfterRead);
    assert.equal(
      parsedAfterRead.find((e) => e.record.id === "remote_old_1").record.questions.length,
      0,
      "Persisted localStorage must not retain synced answer keys"
    );

    // 2. markLocalTestAttemptSynced strips questions/answers from the newly synced remote record
    localMod.markLocalTestAttemptSynced(uid, "local_offline_1", {
      id: "remote_new_2",
      userId: uid,
      createdAt: "2026-12-21T00:00:00.000Z",
      stream: "Computer Science",
      difficulty: "Easy",
      topics: ["Arithmetic"],
      totalQuestions: 1,
      attemptedCount: 1,
      correctCount: 1,
      accuracy: 100,
      questions: [sampleQuestion],
    });

    const rawAfterSync = localMem.get(legacyKey);
    const parsedAfterSync = JSON.parse(rawAfterSync);
    const syncedNew = parsedAfterSync.find((e) => e.record.id === "remote_new_2");
    assert.ok(syncedNew, "Synced record should be saved under remote id");
    assert.equal(syncedNew.synced, true);
    assert.equal(syncedNew.record.questions.length, 0, "Newly synced entry must strip questions/answers");
    assert.equal(syncedNew.record.accuracy, 100, "Summary accuracy must remain");
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\n========================================`);
console.log(`Total Passed: ${passed} | Total Failed: ${failed}`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
}
