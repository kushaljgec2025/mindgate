import { GoogleGenAI, Type } from "@google/genai";
import { sanitizeSvg } from "@/lib/sanitize-svg";

export const generateAIQuestions = async (config: {
  stream: string;
  topics: string[];
  difficulty: string;
  questionCount: number;
}) => {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });
  console.log("KEY:", process.env.GEMINI_API_KEY);
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `
You are an expert in generating GATE exam preparation content. 

Generate ${
      config.questionCount
    } high-quality multiple-choice questions based on **previous year GATE questions**. 

Focus on the following parameters:

- **Stream:** ${config.stream}
- **Topics:** ${config.topics.join(", ")}
- **Difficulty Level:** ${config.difficulty}
- **Format:** Each question should include:
  1. The question text
  2. Four options (clearly marked)
  3. The correct answer index (0-based)
  4. A clear and concise explanation
  5. Topic and difficulty level

Return the response as a **valid JSON array**.
Make sure the questions are original but inspired by the type and style of previous GATE exam questions.
Ensure the output is strictly in JSON format with no extra commentary.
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
            "options",
            "correct",
            "explanation",
            "topic",
            "difficulty",
          ],
          propertyOrdering: [
            "id",
            "question",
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

  return JSON.parse(response.text);
};

export const generateQuestionDiagram = async (input: {
  question: string;
  options?: string[];
  topic?: string;
  explanation?: string;
}): Promise<{ diagramSvg: string; caption: string }> => {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  const optionsText =
    input.options && input.options.length > 0
      ? input.options.map((opt, i) => `${i + 1}. ${opt}`).join("\n")
      : "N/A";

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `
You are an expert technical illustrator for GATE exam preparation (especially Computer Science & Engineering).

Create a clear, accurate, self-contained **inline SVG diagram** that visually explains the question below.

- **Topic:** ${input.topic || "GATE"}
- **Question:** ${input.question}
- **Options:**
${optionsText}
- **Context / Explanation (do NOT reveal the final answer on the diagram if it would spoil the question):** ${input.explanation || "None"}

Strict SVG rules:
1. Root tag must be \`<svg viewBox="0 0 600 300" xmlns="http://www.w3.org/2000/svg">...</svg>\`.
2. Transparent background (no solid white rectangle covering the canvas) so it fits a dark UI.
3. Use high-contrast colors for dark mode: primary strokes \`#e5e7eb\`, accents \`#f59e0b\` (amber) and \`#60a5fa\` (blue), node fills \`#1f2937\`, text \`#f8fafc\`.
4. Use clean \`font-family="sans-serif"\` labels with readable sizes (12px–16px). Keep elements spaced so labels never overlap.
5. Do NOT include \`<script>\`, \`<foreignObject>\`, external images, or event handlers.
6. Return valid JSON matching the schema with \`diagramSvg\` and a brief 1-sentence \`caption\`.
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

  const parsed = JSON.parse(response.text) as {
    diagramSvg?: string;
    caption?: string;
  };
  const cleanSvg = sanitizeSvg(parsed.diagramSvg);

  if (!cleanSvg) {
    throw new Error("AI did not return a valid SVG diagram");
  }

  return {
    diagramSvg: cleanSvg,
    caption: parsed.caption || "Generated diagram for this question",
  };
};
