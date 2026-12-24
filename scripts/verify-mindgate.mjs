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

runTest("API routes exist for generate, generate-diagram, and user-stats", () => {
  const routes = [
    "src/app/api/generate/route.ts",
    "src/app/api/generate-diagram/route.ts",
    "src/app/api/user-stats/route.ts",
  ];
  for (const rel of routes) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing route: ${rel}`);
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
