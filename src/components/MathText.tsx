"use client";

import React, { useMemo } from "react";
import katex from "katex";
import { splitMathSegments } from "@/lib/format-math";

interface MathTextProps {
  text?: string | null;
  className?: string;
}

/**
 * Renders text containing inline (`$...$`, `\(...\)`) and block/display
 * (`$$...$$`, `\[...\]`) LaTeX expressions using KaTeX.
 *
 * Plain text outside math delimiters is rendered safely as normal React text
 * nodes. KaTeX runs with `throwOnError: false` and `trust: false` so malformed
 * formulas degrade gracefully without crashing or introducing XSS risk.
 */
export default function MathText({ text, className = "" }: MathTextProps) {
  const segments = useMemo(() => splitMathSegments(text), [text]);

  if (segments.length === 0) {
    return null;
  }

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === "text") {
          return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
        }

        const html = katex.renderToString(seg.value, {
          displayMode: seg.display,
          throwOnError: false,
          strict: false,
          trust: false,
        });

        if (seg.display) {
          return (
            <span
              key={idx}
              className="block my-2 overflow-x-auto text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        return (
          <span
            key={idx}
            className="inline-block align-middle mx-0.5"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
