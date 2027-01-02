/**
 * Lightweight SVG sanitizer & normalizer to strip unsafe elements/attributes
 * and ensure consistent responsive rendering before injecting inline SVG
 * markup with dangerouslySetInnerHTML.
 */
export function sanitizeSvg(rawSvg?: string | null): string | null {
  if (!rawSvg || typeof rawSvg !== "string") return null;

  let svg = rawSvg.trim();

  // Handle doubly-escaped newlines/quotes occasionally returned inside JSON strings
  if (svg.includes("\\n") && !svg.includes("\n")) {
    svg = svg.replace(/\\n/g, "\n");
  }
  if (svg.includes('\\"') && !svg.includes('"')) {
    svg = svg.replace(/\\"/g, '"');
  }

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

  // Normalize the opening <svg ...> tag so it always renders responsively
  const openTagMatch = svg.match(/^<svg\b([^>]*)>/i);
  if (openTagMatch) {
    let attrs = openTagMatch[1] || "";

    if (!/\bxmlns\s*=/i.test(attrs)) {
      attrs += ' xmlns="http://www.w3.org/2000/svg"';
    }

    if (!/\bviewBox\s*=/i.test(attrs)) {
      const widthMatch = attrs.match(/\bwidth\s*=\s*["']\s*(\d+(?:\.\d+)?)(?:px)?\s*["']/i);
      const heightMatch = attrs.match(/\bheight\s*=\s*["']\s*(\d+(?:\.\d+)?)(?:px)?\s*["']/i);
      const w = widthMatch ? Number(widthMatch[1]) : 600;
      const h = heightMatch ? Number(heightMatch[1]) : 260;
      const safeW = Number.isFinite(w) && w > 0 ? w : 600;
      const safeH = Number.isFinite(h) && h > 0 ? h : 260;
      attrs += ` viewBox="0 0 ${safeW} ${safeH}"`;
    }

    if (/\bpreserveAspectRatio\s*=/i.test(attrs)) {
      // Never allow `preserveAspectRatio="none"` because it stretches diagrams
      attrs = attrs.replace(
        /\bpreserveAspectRatio\s*=\s*["']\s*none\s*["']/i,
        'preserveAspectRatio="xMidYMid meet"'
      );
    } else {
      attrs += ' preserveAspectRatio="xMidYMid meet"';
    }

    // Remove rigid inline pixel width/height attributes on the root <svg> so
    // responsive CSS scales strictly from the viewBox proportions.
    attrs = attrs
      .replace(/\swidth\s*=\s*["'][^"']*["']/i, "")
      .replace(/\sheight\s*=\s*["'][^"']*["']/i, "");

    svg = `<svg${attrs}>` + svg.slice(openTagMatch[0].length);
  }

  return svg;
}
