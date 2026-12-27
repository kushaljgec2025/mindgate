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
 * Clean up common LaTeX formatting quirks produced by LLMs inside JSON:
 *  - Double-escaped commands like `\\frac` -> `\frac`
 *  - Trims outer whitespace inside math delimiters
 */
export function normalizeLatex(raw: string): string {
  return raw
    .replace(/\\\\(?=[a-zA-Z])/g, "\\")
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
  const bareLatexRegex =
    /(\\(?:d?frac|tfrac)\s*\{[^{}]*\}\s*\{[^{}]*\}|\\sqrt\s*\{[^{}]*\}|\\(?:lim|int|sum|prod)(?:_\{[^{}]*\}|_[a-zA-Z0-9])?(?:\^\{[^{}]*\}|\^[a-zA-Z0-9])?|\\(?:Theta|Omega|alpha|beta|gamma|delta|epsilon|zeta|eta|theta|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|psi|omega|Delta|Sigma|Lambda|Phi|Omega|infty|nabla|partial|approx|equiv|leq|geq|neq|times|cdot|pm|oplus|rightarrow|leftarrow|Rightarrow|to)\b)/g;

  const segments: MathSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = bareLatexRegex.exec(chunk)) !== null) {
    if (match.index > lastIndex) {
      const textBefore = chunk.slice(lastIndex, match.index).replace(/\\\$/g, "$");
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

  if (lastIndex < chunk.length) {
    const tail = chunk.slice(lastIndex).replace(/\\\$/g, "$");
    if (tail) {
      segments.push({ type: "text", value: tail });
    }
  }

  return segments;
}

/**
 * Splits a text string into alternating plain-text and LaTeX math segments
 * (`display: true` for `$$...$$`, `display: false` for `$...$`).
 *
 * Safely handles:
 *  - Escaped dollar signs (`\$`)
 *  - Currency/whitespace patterns like `$ 100`
 *  - Unclosed single `$` characters
 *  - Bare LaTeX commands accidentally emitted without `$...$` delimiters
 */
export function splitMathSegments(input?: string | null): MathSegment[] {
  if (!input || typeof input !== "string") return [];

  const normalized = normalizeMathDelimiters(input);
  const segments: MathSegment[] = [];

  // Match $$...$$ (display) or $...$ (inline, no leading/trailing space)
  const tokenRegex =
    /(\$\$[\s\S]+?\$\$|(?<!\\)\$(?!\s)(?:\\\$|[^$\n])+?(?<!\s)(?<!\\)\$)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      const textChunk = normalized.slice(lastIndex, match.index);
      segments.push(...parsePlainWithBareLatex(textChunk));
    }

    const raw = match[0];
    if (raw.startsWith("$$") && raw.endsWith("$$")) {
      const expr = normalizeLatex(raw.slice(2, -2));
      if (expr) {
        segments.push({ type: "math", value: expr, display: true });
      }
    } else if (raw.startsWith("$") && raw.endsWith("$")) {
      const expr = normalizeLatex(raw.slice(1, -1));
      if (expr) {
        segments.push({ type: "math", value: expr, display: false });
      }
    }

    lastIndex = tokenRegex.lastIndex;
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
