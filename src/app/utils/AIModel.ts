import { GoogleGenAI, Type } from "@google/genai";
import { sanitizeSvg } from "@/lib/sanitize-svg";

type RawGeneratedQuestion = {
  id?: number;
  question?: string;
  requiresDiagram?: boolean;
  options?: string[];
  correct?: number;
  explanation?: string;
  topic?: string;
  difficulty?: string;
};

const MODEL_FALLBACKS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
];

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in .env.local");
  }
  return new GoogleGenAI({ apiKey });
}

function isRetryableError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /429|500|502|503|504|UNAVAILABLE|high demand|rate|quota|overloaded|timeout|temporarily|ECONNRESET|fetch failed|Unexpected end|JSON/i.test(
    msg,
  );
}

function isModelUnavailableError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /404|429|503|UNAVAILABLE|high demand|overloaded|NOT_FOUND|quota|rate/i.test(
    msg,
  );
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<typeof ai.models.generateContent>[0], "model">,
) {
  let lastError: unknown;
  for (let i = 0; i < MODEL_FALLBACKS.length; i++) {
    const model = MODEL_FALLBACKS[i];
    try {
      return await withRetry(
        () => ai.models.generateContent({ ...params, model }),
        i === 0 ? 2 : 1,
        700,
      );
    } catch (error) {
      lastError = error;
      if (i < MODEL_FALLBACKS.length - 1 && isModelUnavailableError(error)) {
        console.warn(
          `Gemini model ${model} unavailable, falling back to ${MODEL_FALLBACKS[i + 1]}`,
        );
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry<T>(
  operation: () => Promise<T>,
  attempts = 3,
  baseDelayMs = 800,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === attempts || !isRetryableError(error)) {
        break;
      }
      await sleep(baseDelayMs * attempt);
    }
  }
  throw lastError;
}

function safeParseJson<T>(rawText: string, expected: "array" | "object"): T {
  let cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const startChar = expected === "array" ? "[" : "{";
    const endChar = expected === "array" ? "]" : "}";
    const start = cleaned.indexOf(startChar);
    const end = cleaned.lastIndexOf(endChar);
    if (start !== -1 && end !== -1 && end > start) {
      cleaned = cleaned.slice(start, end + 1);
      return JSON.parse(cleaned) as T;
    }
    throw new Error(`Invalid JSON ${expected} returned by Gemini`);
  }
}

function normalizeDifficulty(value?: string): "Easy" | "Medium" | "Hard" {
  if (value === "Easy" || value === "Medium" || value === "Hard") return value;
  return "Medium";
}

/**
 * Reliable two-phase GATE question generator:
 *   Phase 1: Generate compact structured JSON questions (no giant SVGs inside
 *            the batch response -> avoids JSON truncation & parse errors).
 *   Phase 2: Generate inline SVG diagrams ONLY for questions flagged with
 *            `requiresDiagram: true`, in small batches with retry isolation so
 *            one failed diagram never breaks the whole quiz.
 */
export const generateAIQuestions = async (config: {
  stream: string;
  topics: string[];
  difficulty: string;
  questionCount: number;
}) => {
  const ai = getAIClient();
  const count = Math.min(Math.max(Math.trunc(config.questionCount || 5), 1), 25);
  const topicList =
    config.topics && config.topics.length > 0
      ? config.topics.join(", ")
      : config.stream;

  const rawQuestions = await withRetry(async () => {
    const response = await generateWithFallback(ai, {
      contents: `
You are an expert in generating GATE exam preparation content.

Generate EXACTLY ${count} high-quality multiple-choice questions inspired by **previous year GATE questions**.

Parameters:
- **Stream:** ${config.stream}
- **Topics:** ${topicList}
- **Difficulty Level:** ${config.difficulty}

Format rules:
      1. Each question must have exactly 4 distinct options.
2. \`correct\` is the 0-based index (0, 1, 2, or 3).
3. \`explanation\` must be clear, concise, and mathematically accurate.
4. **LaTeX Math Formatting (IMPORTANT):**
   - Write ALL mathematical expressions, equations, fractions, exponents, subscripts, integrals, summations, limits, matrices, sets, Big-O/Theta/Omega complexities, and Greek symbols using standard **LaTeX syntax** instead of plain English words.
   - Use inline math delimiters \`$...$\` (e.g., \`$O(n \\log n)$\`, \`$T(n) = 2T(n/2) + n \\log n$\`, \`$\\frac{V_2}{V_1} = \\frac{N_2}{N_1}$\`, \`$\\nabla \\cdot B = 0$\`, \`$\\int_0^{\\pi} \\sin(x)\\,dx$\`, \`$R_{th}$\`, \`$\\Theta(n \\log^2 n)$\`).
   - Use display math delimiters \`$$...$$\` for standalone multi-line or large equations when helpful.
   - NEVER write math as plain English like "integral of sin x from 0 to pi" or "x squared over 2" — ALWAYS use LaTeX (\`$\\int_0^\\pi \\sin x\\,dx$\`, \`$\\frac{x^2}{2}$\`).
   - Do NOT put spaces right inside \`$...$\` (write \`$x^2 + 1$\`, NOT \`$ x^2 + 1 $\`) and NEVER wrap plain English prose inside \`$...$\`.
   - Inside JSON strings, remember to properly escape backslashes (e.g., \`"\\\\frac{a}{b}"\`, \`"\\\\sqrt{x}"\`).
5. \`requiresDiagram\`: set to \`true\` **ONLY** when the question genuinely needs a visual diagram/image to be solved (like GATE image-based questions: logic circuits, BST/heaps, graphs, DFA/NFA automata, ER diagrams, deadlock RAG, CPU pipeline timing, op-amp/RLC/transformer circuits, beams/FBDs, P-V/T-S cycles, control block diagrams, bridges, etc.). Set to \`false\` for pure theory, formulas, definitions, or text/math-only questions.
6. Do NOT force diagrams onto every question — mark \`requiresDiagram: true\` only for ~20%–35% of questions in diagram-friendly topics (and 0 for pure theory/math topics).
7. For any question with \`requiresDiagram: true\`, write the question so it naturally references a diagram (e.g., "shown below").

Return strictly a valid JSON array with no extra commentary.
`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              question: { type: Type.STRING },
              requiresDiagram: { type: Type.BOOLEAN },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correct: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
              topic: { type: Type.STRING },
              difficulty: {
                type: Type.STRING,
                enum: ["Easy", "Medium", "Hard"],
              },
            },
            required: [
              "id",
              "question",
              "requiresDiagram",
              "options",
              "correct",
              "explanation",
              "topic",
              "difficulty",
            ],
            propertyOrdering: [
              "id",
              "question",
              "requiresDiagram",
              "options",
              "correct",
              "explanation",
              "topic",
              "difficulty",
            ],
          },
        },
      },
    });

    if (!response.text) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = safeParseJson<RawGeneratedQuestion[]>(
      response.text,
      "array",
    );
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error("Gemini returned an empty questions array");
    }
    return parsed;
  }, 3, 700);

  // Normalize & validate every question before attaching diagrams
  const cleanedQuestions = rawQuestions
    .map((q, index) => {
      const options = Array.isArray(q.options)
        ? q.options.map((o) => String(o).trim()).filter(Boolean).slice(0, 4)
        : [];
      const questionText =
        typeof q.question === "string" ? q.question.trim() : "";

      if (!questionText || options.length < 4) return null;

      const rawCorrect = Number(q.correct);
      const correct =
        Number.isInteger(rawCorrect) && rawCorrect >= 0 && rawCorrect <= 3
          ? rawCorrect
          : 0;

      const requiresDiagram = Boolean(q.requiresDiagram);

      return {
        id: Number.isInteger(q.id) ? Number(q.id) : index + 1,
        question: questionText,
        requiresDiagram,
        diagramSvg: null as string | null,
        allowDiagramGen: false,
        options,
        correct,
        explanation:
          typeof q.explanation === "string" && q.explanation.trim()
            ? q.explanation.trim()
            : "Review the core concept and formula for this topic.",
        topic:
          typeof q.topic === "string" && q.topic.trim()
            ? q.topic.trim()
            : config.topics[0] || config.stream,
        difficulty: normalizeDifficulty(q.difficulty),
        stream: config.stream,
      };
    })
    .filter((q): q is NonNullable<typeof q> => q !== null);

  if (cleanedQuestions.length === 0) {
    throw new Error("No valid questions could be parsed from Gemini response");
  }

  // Phase 2: Generate inline SVG diagrams ONLY for image-based questions
  // Process in small sequential batches of 2 to avoid Gemini 429 rate limits
  const diagramTargets = cleanedQuestions.filter((q) => q.requiresDiagram);
  for (let i = 0; i < diagramTargets.length; i += 2) {
    const batch = diagramTargets.slice(i, i + 2);
    await Promise.all(
      batch.map(async (q) => {
        try {
          const result = await generateQuestionDiagram({
            question: q.question,
            options: q.options,
            topic: q.topic,
          });
          q.diagramSvg = result.diagramSvg;
          q.allowDiagramGen = false;
        } catch (err) {
          console.warn(
            `Diagram generation skipped for question ${q.id}:`,
            err instanceof Error ? err.message : err,
          );
          q.diagramSvg = null;
          // Allow user to retry generating the diagram for this image-based question
          q.allowDiagramGen = true;
        }
      }),
    );
  }

  return cleanedQuestions;
};

export const generateQuestionDiagram = async (input: {
  question: string;
  options?: string[];
  topic?: string;
  explanation?: string;
}): Promise<{ diagramSvg: string; caption: string }> => {
  const ai = getAIClient();

  const optionsText =
    input.options && input.options.length > 0
      ? input.options.map((opt, i) => `${i + 1}. ${opt}`).join("\n")
      : "N/A";

  return await withRetry(async () => {
    const response = await generateWithFallback(ai, {
      contents: `
You are an expert technical illustrator for GATE exam preparation.

Create a clear, accurate, self-contained **inline SVG diagram** that visually depicts the question below.

- **Topic:** ${input.topic || "GATE"}
- **Question:** ${input.question}
- **Options:**
${optionsText}
- **Context / Explanation (do NOT reveal the final answer on the diagram if it would spoil the question):** ${input.explanation || "None"}

Strict SVG rules:
1. Root tag must be \`<svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">...</svg>\` (do NOT put tiny fixed pixel width/height that clips content).
2. Transparent background (no solid white rectangle covering the canvas) so it fits a dark UI.
3. High-contrast dark-mode colors: primary strokes \`#e5e7eb\` (\`stroke-width="2"\`), accents \`#f59e0b\` (amber) and \`#60a5fa\` (blue), node fills \`#1f2937\`, text \`#f8fafc\`.
4. Keep ALL coordinates strictly inside \`x: 20..580\` and \`y: 20..240\` so nothing is ever cut off.
5. Clean \`font-family="sans-serif"\` labels (12px–15px) using \`text-anchor="middle"\` and \`dominant-baseline="middle"\`. Keep elements generously spaced so labels never overlap.
6. Every XML tag must be properly closed (self-closing \`/>\` for \`<line/>\`, \`<circle/>\`, \`<rect/>\`, \`<path/>\`). Escape \`&\` as \`&amp;\`, \`<\` as \`&lt;\`, \`>\` as \`&gt;\` inside \`<text>\` nodes.
7. No \`<script>\`, \`<foreignObject>\`, external images, or event handlers.
8. Return valid JSON matching the schema with \`diagramSvg\` and a brief 1-sentence \`caption\`.
`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            diagramSvg: { type: Type.STRING },
            caption: { type: Type.STRING },
          },
          required: ["diagramSvg", "caption"],
          propertyOrdering: ["diagramSvg", "caption"],
        },
      },
    });

    if (!response.text) {
      throw new Error("Empty diagram response from Gemini");
    }

    const parsed = safeParseJson<{
      diagramSvg?: string;
      caption?: string;
    }>(response.text, "object");
    const cleanSvg = sanitizeSvg(parsed.diagramSvg);

    if (!cleanSvg) {
      throw new Error("AI did not return a valid SVG diagram");
    }

    return {
      diagramSvg: cleanSvg,
      caption: parsed.caption || "Generated diagram for this question",
    };
  }, 2, 700);
};
