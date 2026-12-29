export type Difficulty = "Easy" | "Medium" | "Hard";

export type Question = {
  id?: number | string;
  questionId?: string;
  question: string;
  options: string[];
  correct: number;
  topic: string;
  explanation: string;
  difficulty: Difficulty;
  stream?: string;
  /** Pre-uploaded raster image URL (JPEG/PNG/WebP in Appwrite Storage or CDN) */
  imageUrl?: string | null;
  /** Inline SVG diagram markup (pre-built or generated on demand by AI) */
  diagramSvg?: string | null;
  /** True only when the question genuinely requires a diagram/image (like GATE image-based questions) */
  requiresDiagram?: boolean;
  /** Optional override: explicitly allow/hide the on-demand "Generate Diagram" button */
  allowDiagramGen?: boolean;
};
