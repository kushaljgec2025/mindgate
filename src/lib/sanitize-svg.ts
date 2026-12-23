/**
 * Lightweight SVG sanitizer to strip unsafe elements/attributes before
 * rendering inline SVG markup with dangerouslySetInnerHTML.
 */
export function sanitizeSvg(rawSvg?: string | null): string | null {
  if (!rawSvg || typeof rawSvg !== "string") return null;

  let svg = rawSvg.trim();

  // Strip optional markdown code fences if an LLM includes them
  svg = svg.replace(/^```(?:svg|xml|html)?\s*/i, "").replace(/\s*```$/i, "").trim();

  // Extract only the <svg ...>...</svg> block
  const start = svg.search(/<svg[\s>]/i);
  const end = svg.toLowerCase().lastIndexOf("</svg>");
  if (start === -1 || end === -1 || end < start) return null;
  svg = svg.slice(start, end + 6);

  // Remove dangerous tags and attributes
  svg = svg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[\s\S]*?\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "")
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, "")
    .replace(/(href|xlink:href)\s*=\s*(['"])\s*(?!#)[^'"]*\2/gi, "")
    .replace(/javascript:/gi, "");

  return svg;
}
