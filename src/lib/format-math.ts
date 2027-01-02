/**
 * LaTeX segment parser & normalizer for MindGate questions, options,
 * and explanations.
 *
 * Designed to pair with KaTeX (`src/components/MathText.tsx`):
 *   - Inline math:  $...$   and  \(...\)
 *   - Display math: $$...$$ and  \[...\]
 *
 * Pure TypeScript with zero browser dependencies so it can be unit-tested
 * directly in Node.js (scripts/verify-mindgate.mjs).
 */

export type MathSegment =
  | { type: "text"; value: string }
  | { type: "math"; value: string; display: boolean };

/**
 * Repairs LaTeX commands corrupted by JSON.parse when an LLM emits a single
 * backslash inside a JSON string:
 *   \f + rac  -> \u000c + rac  => \frac
 *   \t + ext  -> \u0009 + ext  => \text
 *   \b + eta  -> \u0008 + eta  => \beta
 *   \r + ight -> \u000d + ight => \right
 */
export function repairJsonEscapedLatex(input: string): string {
  return input
    .replace(/\u000c(?=[a-zA-Z])/g, "\\f")
    .replace(/\u0008(?=[a-zA-Z])/g, "\\b")
    .replace(
      /\u0009(?=(?:text|times|theta|tau|tan|to|tfrac|tilde|triangle|top|therefore|times)\b)/g,
      "\\t"
    )
    .replace(
      /\u000d(?=(?:right|rho|Rightarrow|rightarrow|rangle|rfloor|rceil|mathrm|real)\b)/g,
      "\\r"
    )
    .replace(/\u0009(?=ext\s*\{)/g, "\\t")
    .replace(/\u0009(?=frac\s*\{)/g, "\\t");
}

/**
 * Clean up common LaTeX formatting quirks produced by LLMs inside JSON:
 *  - Repairs JSON-corrupted control characters (\f, \t, \b, \r)
 *  - Double-escaped commands like `\\frac` -> `\frac`
 *  - Trims outer whitespace inside math delimiters
 */
export function normalizeLatex(raw: string): string {
  return repairJsonEscapedLatex(raw)
    .replace(/\\\\(?=[a-zA-Z])/g, "\\")
    // Fix invalid LLM environments like `\begin{sum}(1,2,4)` -> `\sum(1,2,4)`
    .replace(/\\begin\s*\{\s*sum\s*\}/gi, "\\sum")
    .replace(/\\end\s*\{\s*sum\s*\}/gi, "")
    .replace(/\\begin\s*\{\s*prod\s*\}/gi, "\\prod")
    .replace(/\\end\s*\{\s*prod\s*\}/gi, "")
    .trim();
}

/**
 * Converts `\[...\]` and `\(...\)` delimiters to `$$...$$` and `$...$`,
 * preserving escaped literal dollar signs (`\$`).
 */
export function normalizeMathDelimiters(input: string): string {
  return input
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, expr: string) => `$$${normalizeLatex(expr)}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, expr: string) => `$${normalizeLatex(expr)}$`);
}

/**
 * Auto-wraps bare LaTeX commands that appear in plain text without `$...$`
 * delimiters (a common LLM quirk). Prevents raw `\frac{a}{b}` or `\sqrt{x}`
 * from leaking to the user during a live showcase.
 */
function parsePlainWithBareLatex(chunk: string): MathSegment[] {
  // Clean up stray bare \text{...} commands emitted outside $...$ (e.g. `20\text{ %}` -> `20 %`)
  // and invalid environments like `\begin{sum}` / `\begin{prod}`
  const cleanedChunk = chunk
    .replace(/\\text\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\%/g, "%")
    .replace(/\\begin\s*\{\s*sum\s*\}/gi, "\\sum")
    .replace(/\\end\s*\{\s*sum\s*\}/gi, "")
    .replace(/\\begin\s*\{\s*prod\s*\}/gi, "\\prod")
    .replace(/\\end\s*\{\s*prod\s*\}/gi, "");

  const bareLatexRegex =
    /(\\(?:d?frac|tfrac)\s*\{[^{}]*\}\s*\{[^{}]*\}|\\sqrt\s*\{[^{}]*\}|\\(?:vec|hat|bar|mathbf|mathrm|mathbb)\s*\{[^{}]*\}|\\(?:lim|int|sum|prod)(?:_\{[^{}]*\}|_[a-zA-Z0-9])?(?:\^\{[^{}]*\}|\^[a-zA-Z0-9])?|\\(?:Theta|Omega|alpha|beta|gamma|delta|epsilon|zeta|eta|theta|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|psi|omega|Delta|Sigma|Lambda|Phi|infty|nabla|partial|approx|equiv|leq|geq|neq|le|ge|ne|times|cdot|div|pm|mp|oplus|propto|sim|in|notin|subset|subseteq|cup|cap|forall|exists|implies|iff|rightarrow|leftarrow|Rightarrow|to|log|ln|sin|cos|tan|exp|min|max|det)\b)/g;

  const segments: MathSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = bareLatexRegex.exec(cleanedChunk)) !== null) {
    if (match.index > lastIndex) {
      const textBefore = cleanedChunk
        .slice(lastIndex, match.index)
        .replace(/\\\$/g, "$");
      if (textBefore) {
        segments.push({ type: "text", value: textBefore });
      }
    }

    segments.push({
      type: "math",
      value: normalizeLatex(match[0]),
      display: false,
    });
    lastIndex = bareLatexRegex.lastIndex;
  }

  if (lastIndex < cleanedChunk.length) {
    const tail = cleanedChunk.slice(lastIndex).replace(/\\\$/g, "$");
    if (tail) {
      segments.push({ type: "text", value: tail });
    }
  }

  return segments;
}

/**
 * Returns true if the content inside `$...$` looks like a genuine currency
 * sentence fragment (e.g., `$ 100 and $ 50`) rather than math.
 */
function isLikelyCurrencyRange(inner: string): boolean {
  const trimmed = inner.trim();
  if (!trimmed) return true;
  // e.g. "100 and budget is" or "50 per unit"
  if (/^\d+(?:[.,]\d+)?\s+[a-zA-Z]{2,}\s+[a-zA-Z]{2,}/.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Splits a text string into alternating plain-text and LaTeX math segments
 * (`display: true` for `$$...$$`, `display: false` for `$...$`).
 *
 * Safely handles:
 *  - Escaped dollar signs (`\$`)
 *  - Currency/whitespace patterns like `$ 100`
 *  - Inline math with accidental inner spaces like `$ x^2 + 1 $`
 *  - Unclosed single `$` characters
 *  - Bare LaTeX commands accidentally emitted without `$...$` delimiters
 */
export function splitMathSegments(input?: string | null): MathSegment[] {
  if (!input || typeof input !== "string") return [];

  const normalized = normalizeMathDelimiters(repairJsonEscapedLatex(input));
  const segments: MathSegment[] = [];

  // Match $$...$$ (display) or $...$ (inline, allowing optional inner spaces
  // when the inner expression actually looks like math rather than currency).
  const tokenRegex =
    /(\$\$[\s\S]+?\$\$|(?<!\\)\$(?:\\\$|[^$\n])+?(?<!\\)\$)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    const raw = match[0];

    if (raw.startsWith("$$") && raw.endsWith("$$")) {
      if (match.index > lastIndex) {
        const textChunk = normalized.slice(lastIndex, match.index);
        segments.push(...parsePlainWithBareLatex(textChunk));
      }
      const expr = normalizeLatex(raw.slice(2, -2));
      if (expr) {
        segments.push({ type: "math", value: expr, display: true });
      }
      lastIndex = tokenRegex.lastIndex;
      continue;
    }

    if (raw.startsWith("$") && raw.endsWith("$")) {
      const innerRaw = raw.slice(1, -1);
      const hasOuterSpace = /^\s|\s$/.test(innerRaw);
      const expr = normalizeLatex(innerRaw);

      // Ignore obvious currency like `$ 500` or `$50 and $60`
      if (
        !expr ||
        isLikelyCurrencyRange(expr) ||
        (hasOuterSpace && !/[\\^_=+\-*/<>()[\]{}|]/.test(expr))
      ) {
        continue;
      }

      if (match.index > lastIndex) {
        const textChunk = normalized.slice(lastIndex, match.index);
        segments.push(...parsePlainWithBareLatex(textChunk));
      }

      segments.push({ type: "math", value: expr, display: false });
      lastIndex = tokenRegex.lastIndex;
    }
  }

  if (lastIndex < normalized.length) {
    const tail = normalized.slice(lastIndex);
    segments.push(...parsePlainWithBareLatex(tail));
  }

  return segments;
}

/**
 * Returns true if the input string contains at least one LaTeX math segment.
 */
export function hasLatexMath(input?: string | null): boolean {
  return splitMathSegments(input).some((seg) => seg.type === "math");
}
