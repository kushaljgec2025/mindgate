import type { Question } from "@/lib/question-types";

/**
 * Curated GATE Computer Science (CS) question bank.
 *
 * Strategy:
 * - Visual questions (BST, DFA, Logic Gates, Graph, Subnetting, Deadlock RAG,
 *   CPU Pipeline) include pre-built dark-theme inline SVGs (`diagramSvg`) so
 *   they render instantaneously with zero AI delay.
 * - Text/math questions omit `diagramSvg` and `imageUrl` so students can either
 *   solve immediately or click "Generate Diagram (AI)" on demand.
 */
export const csGateQuestions: Question[] = [
  {
    id: "cs-dl-1",
    stream: "Computer Science",
    topic: "Digital Logic",
    difficulty: "Medium",
    question:
      "Refer to the combinational logic circuit shown below. What is the simplified Boolean expression for the output F?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Logic circuit with AND, NOT, and OR gates">
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- Inputs -->
    <text x="28" y="65" fill="#f8fafc" stroke="none" font-size="16" font-family="sans-serif" font-weight="600">A</text>
    <text x="28" y="105" fill="#f8fafc" stroke="none" font-size="16" font-family="sans-serif" font-weight="600">B</text>
    <text x="28" y="165" fill="#f8fafc" stroke="none" font-size="16" font-family="sans-serif" font-weight="600">A</text>
    <line x1="50" y1="60" x2="180" y2="60"/>
    <line x1="50" y1="100" x2="180" y2="100"/>
    <!-- AND gate -->
    <path d="M180,45 L215,45 A35,35 0 0,1 215,115 L180,115 Z" fill="#1f2937"/>
    <text x="193" y="85" fill="#f59e0b" stroke="none" font-size="13" font-family="sans-serif" font-weight="700">AND</text>
    <!-- Branch B to NOT gate -->
    <circle cx="115" cy="100" r="3.5" fill="#f59e0b" stroke="#f59e0b"/>
    <line x1="115" y1="100" x2="115" y2="145"/>
    <line x1="115" y1="145" x2="165" y2="145"/>
    <!-- NOT gate -->
    <polygon points="165,130 165,160 198,145" fill="#1f2937"/>
    <circle cx="204" cy="145" r="5" fill="#111827"/>
    <text x="216" y="138" fill="#93c5fd" stroke="none" font-size="12" font-family="sans-serif">B'</text>
    <!-- Second AND gate for A.B' -->
    <line x1="209" y1="145" x2="270" y2="145"/>
    <line x1="50" y1="160" x2="135" y2="160"/>
    <line x1="135" y1="160" x2="135" y2="175"/>
    <line x1="135" y1="175" x2="270" y2="175"/>
    <path d="M270,130 L300,130 A30,30 0 0,1 300,190 L270,190 Z" fill="#1f2937"/>
    <text x="279" y="165" fill="#f59e0b" stroke="none" font-size="12" font-family="sans-serif" font-weight="700">AND</text>
    <!-- Wires to OR gate -->
    <line x1="250" y1="80" x2="365" y2="80"/>
    <line x1="365" y1="80" x2="365" y2="105"/>
    <line x1="365" y1="105" x2="405" y2="105"/>
    <text x="275" y="72" fill="#93c5fd" stroke="none" font-size="13" font-family="sans-serif">A·B</text>
    <line x1="330" y1="160" x2="365" y2="160"/>
    <line x1="365" y1="160" x2="365" y2="135"/>
    <line x1="365" y1="135" x2="405" y2="135"/>
    <text x="333" y="177" fill="#93c5fd" stroke="none" font-size="13" font-family="sans-serif">A·B'</text>
    <!-- OR gate -->
    <path d="M398,85 Q420,120 398,155 Q450,155 480,120 Q450,85 398,85 Z" fill="#1f2937"/>
    <text x="424" y="125" fill="#f59e0b" stroke="none" font-size="13" font-family="sans-serif" font-weight="700">OR</text>
    <!-- Output F -->
    <line x1="480" y1="120" x2="545" y2="120"/>
    <text x="556" y="125" fill="#f59e0b" stroke="none" font-size="18" font-family="sans-serif" font-weight="700">F</text>
  </g>
</svg>`,
    options: ["A", "B", "A + B", "A ⊕ B"],
    correct: 0,
    explanation:
      "The top AND gate produces A·B and the bottom AND gate produces A·B'. Combining them with the OR gate gives F = A·B + A·B' = A(B + B') = A·1 = A.",
  },
  {
    id: "cs-ds-1",
    stream: "Computer Science",
    topic: "Data Structures",
    difficulty: "Easy",
    question:
      "Consider the Binary Search Tree (BST) shown below. What is its preorder traversal sequence?",
    diagramSvg: `<svg viewBox="0 0 600 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Binary Search Tree with root 50">
  <g stroke="#9ca3af" stroke-width="2.2">
    <line x1="300" y1="48" x2="180" y2="122"/>
    <line x1="300" y1="48" x2="420" y2="122"/>
    <line x1="180" y1="122" x2="110" y2="208"/>
    <line x1="180" y1="122" x2="245" y2="208"/>
    <line x1="420" y1="122" x2="355" y2="208"/>
    <line x1="420" y1="122" x2="490" y2="208"/>
  </g>
  <g font-family="sans-serif" font-size="15" font-weight="700" text-anchor="middle" dominant-baseline="central">
    <circle cx="300" cy="48" r="24" fill="#1f2937" stroke="#f59e0b" stroke-width="2.6"/>
    <text x="300" y="48" fill="#f8fafc">50</text>
    <circle cx="180" cy="122" r="24" fill="#1f2937" stroke="#60a5fa" stroke-width="2.2"/>
    <text x="180" y="122" fill="#f8fafc">30</text>
    <circle cx="420" cy="122" r="24" fill="#1f2937" stroke="#60a5fa" stroke-width="2.2"/>
    <text x="420" y="122" fill="#f8fafc">70</text>
    <circle cx="110" cy="208" r="22" fill="#1f2937" stroke="#e5e7eb" stroke-width="2"/>
    <text x="110" y="208" fill="#f8fafc">20</text>
    <circle cx="245" cy="208" r="22" fill="#1f2937" stroke="#e5e7eb" stroke-width="2"/>
    <text x="245" y="208" fill="#f8fafc">40</text>
    <circle cx="355" cy="208" r="22" fill="#1f2937" stroke="#e5e7eb" stroke-width="2"/>
    <text x="355" y="208" fill="#f8fafc">60</text>
    <circle cx="490" cy="208" r="22" fill="#1f2937" stroke="#e5e7eb" stroke-width="2"/>
    <text x="490" y="208" fill="#f8fafc">80</text>
  </g>
</svg>`,
    options: [
      "20, 30, 40, 50, 60, 70, 80",
      "50, 30, 20, 40, 70, 60, 80",
      "20, 40, 30, 60, 80, 70, 50",
      "50, 70, 80, 60, 30, 40, 20",
    ],
    correct: 1,
    explanation:
      "Preorder traversal visits Root → Left → Right. Starting at 50: visit 50, left subtree (30, 20, 40), then right subtree (70, 60, 80).",
  },
  {
    id: "cs-algo-1",
    stream: "Computer Science",
    topic: "Algorithms",
    difficulty: "Medium",
    question:
      "For the weighted undirected graph shown below, what is the total weight of a Minimum Spanning Tree (MST)?",
    diagramSvg: `<svg viewBox="0 0 600 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Weighted undirected graph with vertices A, B, C, D">
  <g stroke="#9ca3af" stroke-width="2.4">
    <line x1="150" y1="60" x2="430" y2="60"/>
    <line x1="150" y1="60" x2="150" y2="205"/>
    <line x1="430" y1="60" x2="430" y2="205"/>
    <line x1="150" y1="205" x2="430" y2="205"/>
    <line x1="150" y1="60" x2="430" y2="205" stroke-dasharray="6,4"/>
  </g>
  <g font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">
    <rect x="274" y="34" width="32" height="20" rx="4" fill="#111827"/>
    <text x="290" y="49" fill="#f59e0b">4</text>
    <rect x="116" y="122" width="28" height="20" rx="4" fill="#111827"/>
    <text x="130" y="137" fill="#f59e0b">2</text>
    <rect x="438" y="122" width="28" height="20" rx="4" fill="#111827"/>
    <text x="452" y="137" fill="#f59e0b">5</text>
    <rect x="274" y="212" width="32" height="20" rx="4" fill="#111827"/>
    <text x="290" y="227" fill="#f59e0b">3</text>
    <rect x="276" y="114" width="28" height="20" rx="4" fill="#111827"/>
    <text x="290" y="129" fill="#93c5fd">1</text>
  </g>
  <g font-family="sans-serif" font-size="16" font-weight="700" text-anchor="middle" dominant-baseline="central">
    <circle cx="150" cy="60" r="22" fill="#1f2937" stroke="#f59e0b" stroke-width="2.5"/>
    <text x="150" y="60" fill="#f8fafc">A</text>
    <circle cx="430" cy="60" r="22" fill="#1f2937" stroke="#60a5fa" stroke-width="2.3"/>
    <text x="430" y="60" fill="#f8fafc">B</text>
    <circle cx="150" cy="205" r="22" fill="#1f2937" stroke="#60a5fa" stroke-width="2.3"/>
    <text x="150" y="205" fill="#f8fafc">C</text>
    <circle cx="430" cy="205" r="22" fill="#1f2937" stroke="#60a5fa" stroke-width="2.3"/>
    <text x="430" y="205" fill="#f8fafc">D</text>
  </g>
</svg>`,
    options: ["6", "7", "8", "9"],
    correct: 1,
    explanation:
      "Using Kruskal's algorithm, pick edges in increasing weight order avoiding cycles: A-D (1), A-C (2), skip C-D (3) as it forms cycle A-C-D, pick A-B (4). Total MST weight = 1 + 2 + 4 = 7.",
  },
  {
    id: "cs-toc-1",
    stream: "Computer Science",
    topic: "Theory of Computation",
    difficulty: "Medium",
    question:
      "Consider the Deterministic Finite Automaton (DFA) over Σ = {0, 1} shown below. Which language does it accept?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Two-state DFA over alphabet 0 and 1">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#e5e7eb"/>
    </marker>
  </defs>
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none">
    <!-- Start arrow -->
    <line x1="80" y1="120" x2="176" y2="120" marker-end="url(#arrow)"/>
    <!-- q0 to q1 on 1 -->
    <path d="M236,102 Q305,58 372,102" marker-end="url(#arrow)"/>
    <!-- q1 to q0 on 1 -->
    <path d="M372,138 Q305,182 236,138" marker-end="url(#arrow)"/>
    <!-- self loop q0 on 0 -->
    <path d="M190,94 C172,42 242,42 224,94" marker-end="url(#arrow)"/>
    <!-- self loop q1 on 0 -->
    <path d="M386,94 C368,42 438,42 420,94" marker-end="url(#arrow)"/>
  </g>
  <g font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">
    <text x="115" y="108" fill="#93c5fd">start</text>
    <text x="207" y="45" fill="#f59e0b">0</text>
    <text x="403" y="45" fill="#f59e0b">0</text>
    <text x="305" y="70" fill="#f59e0b">1</text>
    <text x="305" y="176" fill="#f59e0b">1</text>
  </g>
  <g font-family="sans-serif" font-size="15" font-weight="700" text-anchor="middle" dominant-baseline="central">
    <circle cx="207" cy="120" r="28" fill="#1f2937" stroke="#60a5fa" stroke-width="2.5"/>
    <text x="207" y="120" fill="#f8fafc">q0</text>
    <circle cx="403" cy="120" r="28" fill="#1f2937" stroke="#f59e0b" stroke-width="2.5"/>
    <circle cx="403" cy="120" r="22" fill="none" stroke="#f59e0b" stroke-width="1.8"/>
    <text x="403" y="120" fill="#f8fafc">q1</text>
  </g>
</svg>`,
    options: [
      "Strings containing an even number of 1s",
      "Strings containing an odd number of 1s",
      "Strings ending with 1",
      "Strings containing at least one 0",
    ],
    correct: 1,
    explanation:
      "Reading 0 keeps the DFA in the same state, while reading 1 toggles between q0 (even number of 1s) and q1 (odd number of 1s). Since q1 is the accepting state, it accepts all binary strings with an odd number of 1s.",
  },
  {
    id: "cs-os-1",
    stream: "Computer Science",
    topic: "Operating Systems",
    difficulty: "Medium",
    question:
      "Consider the Resource Allocation Graph (RAG) below, where each resource type R1 and R2 has a single instance. Which statement is TRUE?",
    diagramSvg: `<svg viewBox="0 0 600 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Resource Allocation Graph showing deadlock cycle between P1, R2, P2, R1">
  <defs>
    <marker id="rag-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>
    </marker>
    <marker id="rag-arrow-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#60a5fa"/>
    </marker>
  </defs>
  <!-- Nodes -->
  <g font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle" dominant-baseline="central">
    <!-- P1 -->
    <circle cx="170" cy="130" r="28" fill="#1f2937" stroke="#60a5fa" stroke-width="2.5"/>
    <text x="170" y="130" fill="#f8fafc">P1</text>
    <!-- P2 -->
    <circle cx="430" cy="130" r="28" fill="#1f2937" stroke="#60a5fa" stroke-width="2.5"/>
    <text x="430" y="130" fill="#f8fafc">P2</text>
    <!-- R1 (single instance) -->
    <rect x="270" y="34" width="60" height="46" rx="4" fill="#1f2937" stroke="#e5e7eb" stroke-width="2.2"/>
    <text x="300" y="49" fill="#f8fafc" font-size="12">R1</text>
    <circle cx="300" cy="67" r="4.5" fill="#f59e0b"/>
    <!-- R2 (single instance) -->
    <rect x="270" y="180" width="60" height="46" rx="4" fill="#1f2937" stroke="#e5e7eb" stroke-width="2.2"/>
    <text x="300" y="195" fill="#f8fafc" font-size="12">R2</text>
    <circle cx="300" cy="213" r="4.5" fill="#f59e0b"/>
  </g>
  <!-- Edges -->
  <g stroke-width="2.3" fill="none">
    <!-- R1 allocated to P1 -->
    <line x1="270" y1="65" x2="195" y2="112" stroke="#60a5fa" marker-end="url(#rag-arrow-b)"/>
    <!-- P1 requests R2 -->
    <line x1="194" y1="148" x2="269" y2="196" stroke="#f59e0b" marker-end="url(#rag-arrow)"/>
    <!-- R2 allocated to P2 -->
    <line x1="330" y1="196" x2="405" y2="148" stroke="#60a5fa" marker-end="url(#rag-arrow-b)"/>
    <!-- P2 requests R1 -->
    <line x1="406" y1="112" x2="331" y2="65" stroke="#f59e0b" marker-end="url(#rag-arrow)"/>
  </g>
  <g font-family="sans-serif" font-size="11" fill="#cbd5e1" text-anchor="middle">
    <text x="216" y="76">holds</text>
    <text x="210" y="188">requests</text>
    <text x="384" y="188">holds</text>
    <text x="388" y="76">requests</text>
  </g>
</svg>`,
    options: [
      "The system is in a safe state with no deadlock",
      "The system is definitely deadlocked",
      "Only P1 is deadlocked; P2 can finish",
      "Deadlock cannot be determined from a RAG",
    ],
    correct: 1,
    explanation:
      "There is a cycle P1 → R2 → P2 → R1 → P1. For single-instance resource types, a cycle in the Resource Allocation Graph is both a necessary and sufficient condition for deadlock.",
  },
  {
    id: "cs-cn-1",
    stream: "Computer Science",
    topic: "Computer Networks",
    difficulty: "Medium",
    question:
      "A router interconnects two Ethernet LANs as shown below. What is the total number of collision domains and broadcast domains in this topology?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Network topology with one router and two hubs connected to PCs">
  <g stroke="#e5e7eb" stroke-width="2" fill="none">
    <!-- Connections -->
    <line x1="300" y1="110" x2="145" y2="110"/>
    <line x1="300" y1="110" x2="455" y2="110"/>
    <line x1="145" y1="110" x2="65" y2="60"/>
    <line x1="145" y1="110" x2="65" y2="160"/>
    <line x1="455" y1="110" x2="535" y2="60"/>
    <line x1="455" y1="110" x2="535" y2="160"/>
  </g>
  <!-- Router -->
  <circle cx="300" cy="110" r="28" fill="#1f2937" stroke="#f59e0b" stroke-width="2.6"/>
  <text x="300" y="114" fill="#f8fafc" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle">Router</text>
  <!-- Hubs -->
  <rect x="112" y="92" width="66" height="36" rx="5" fill="#1f2937" stroke="#60a5fa" stroke-width="2.2"/>
  <text x="145" y="115" fill="#f8fafc" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle">Hub 1</text>
  <rect x="422" y="92" width="66" height="36" rx="5" fill="#1f2937" stroke="#60a5fa" stroke-width="2.2"/>
  <text x="455" y="115" fill="#f8fafc" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle">Hub 2</text>
  <!-- PCs -->
  <g fill="#374151" stroke="#e5e7eb" stroke-width="1.8">
    <rect x="38" y="42" width="38" height="28" rx="4"/>
    <rect x="38" y="148" width="38" height="28" rx="4"/>
    <rect x="524" y="42" width="38" height="28" rx="4"/>
    <rect x="524" y="148" width="38" height="28" rx="4"/>
  </g>
  <g fill="#f8fafc" font-family="sans-serif" font-size="10" font-weight="600" text-anchor="middle">
    <text x="57" y="60">PC1</text>
    <text x="57" y="166">PC2</text>
    <text x="543" y="60">PC3</text>
    <text x="543" y="166">PC4</text>
  </g>
</svg>`,
    options: [
      "1 collision domain, 1 broadcast domain",
      "2 collision domains, 2 broadcast domains",
      "4 collision domains, 2 broadcast domains",
      "6 collision domains, 1 broadcast domain",
    ],
    correct: 1,
    explanation:
      "A hub operates at Layer 1 and does not break either collision or broadcast domains. A router operates at Layer 3 and separates both collision and broadcast domains per interface. Thus there are 2 collision domains and 2 broadcast domains.",
  },
  {
    id: "cs-coa-1",
    stream: "Computer Science",
    topic: "Computer Architecture",
    difficulty: "Medium",
    question:
      "A 5-stage instruction pipeline (IF, ID, EX, MEM, WB) runs with 1 clock cycle per stage. In the ideal timing diagram below, how many clock cycles are required to complete 4 independent instructions?",
    diagramSvg: `<svg viewBox="0 0 600 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="5-stage pipeline timing diagram for 4 instructions">
  <g font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle">
    <text x="45" y="60" fill="#cbd5e1">I1</text>
    <text x="45" y="95" fill="#cbd5e1">I2</text>
    <text x="45" y="130" fill="#cbd5e1">I3</text>
    <text x="45" y="165" fill="#cbd5e1">I4</text>
    <!-- Cycle labels -->
    <text x="105" y="28" fill="#f59e0b">C1</text>
    <text x="165" y="28" fill="#f59e0b">C2</text>
    <text x="225" y="28" fill="#f59e0b">C3</text>
    <text x="285" y="28" fill="#f59e0b">C4</text>
    <text x="345" y="28" fill="#f59e0b">C5</text>
    <text x="405" y="28" fill="#f59e0b">C6</text>
    <text x="465" y="28" fill="#f59e0b">C7</text>
    <text x="525" y="28" fill="#f59e0b">C8</text>
  </g>
  <!-- Stage blocks -->
  <g font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" stroke="#374151" stroke-width="1.2">
    <!-- I1 -->
    <rect x="78" y="42" width="54" height="26" rx="4" fill="#1e3a8a"/><text x="105" y="59" fill="#fff" stroke="none">IF</text>
    <rect x="138" y="42" width="54" height="26" rx="4" fill="#065f46"/><text x="165" y="59" fill="#fff" stroke="none">ID</text>
    <rect x="198" y="42" width="54" height="26" rx="4" fill="#92400e"/><text x="225" y="59" fill="#fff" stroke="none">EX</text>
    <rect x="258" y="42" width="54" height="26" rx="4" fill="#6b21a8"/><text x="285" y="59" fill="#fff" stroke="none">MEM</text>
    <rect x="318" y="42" width="54" height="26" rx="4" fill="#991b1b"/><text x="345" y="59" fill="#fff" stroke="none">WB</text>
    <!-- I2 -->
    <rect x="138" y="77" width="54" height="26" rx="4" fill="#1e3a8a"/><text x="165" y="94" fill="#fff" stroke="none">IF</text>
    <rect x="198" y="77" width="54" height="26" rx="4" fill="#065f46"/><text x="225" y="94" fill="#fff" stroke="none">ID</text>
    <rect x="258" y="77" width="54" height="26" rx="4" fill="#92400e"/><text x="285" y="94" fill="#fff" stroke="none">EX</text>
    <rect x="318" y="77" width="54" height="26" rx="4" fill="#6b21a8"/><text x="345" y="94" fill="#fff" stroke="none">MEM</text>
    <rect x="378" y="77" width="54" height="26" rx="4" fill="#991b1b"/><text x="405" y="94" fill="#fff" stroke="none">WB</text>
    <!-- I3 -->
    <rect x="198" y="112" width="54" height="26" rx="4" fill="#1e3a8a"/><text x="225" y="129" fill="#fff" stroke="none">IF</text>
    <rect x="258" y="112" width="54" height="26" rx="4" fill="#065f46"/><text x="285" y="129" fill="#fff" stroke="none">ID</text>
    <rect x="318" y="112" width="54" height="26" rx="4" fill="#92400e"/><text x="345" y="129" fill="#fff" stroke="none">EX</text>
    <rect x="378" y="112" width="54" height="26" rx="4" fill="#6b21a8"/><text x="405" y="129" fill="#fff" stroke="none">MEM</text>
    <rect x="438" y="112" width="54" height="26" rx="4" fill="#991b1b"/><text x="465" y="129" fill="#fff" stroke="none">WB</text>
    <!-- I4 -->
    <rect x="258" y="147" width="54" height="26" rx="4" fill="#1e3a8a"/><text x="285" y="164" fill="#fff" stroke="none">IF</text>
    <rect x="318" y="147" width="54" height="26" rx="4" fill="#065f46"/><text x="345" y="164" fill="#fff" stroke="none">ID</text>
    <rect x="378" y="147" width="54" height="26" rx="4" fill="#92400e"/><text x="405" y="164" fill="#fff" stroke="none">EX</text>
    <rect x="438" y="147" width="54" height="26" rx="4" fill="#6b21a8"/><text x="465" y="164" fill="#fff" stroke="none">MEM</text>
    <rect x="498" y="147" width="54" height="26" rx="4" fill="#991b1b"/><text x="525" y="164" fill="#fff" stroke="none">WB</text>
  </g>
</svg>`,
    options: ["5", "8", "12", "20"],
    correct: 1,
    explanation:
      "For a k-stage ideal pipeline executing n independent instructions, total cycles = k + (n - 1) = 5 + (4 - 1) = 8 clock cycles.",
  },
  {
    id: "cs-ds-2",
    stream: "Computer Science",
    topic: "Data Structures",
    difficulty: "Medium",
    question:
      "What is the time complexity of deleting the minimum element from a binary min-heap containing n elements?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    correct: 1,
    explanation:
      "Deleting the minimum removes the root, moves the last leaf to the root, and performs heapify-down along the height of the heap, which is O(log n).",
  },
  {
    id: "cs-algo-2",
    stream: "Computer Science",
    topic: "Algorithms",
    difficulty: "Hard",
    question:
      "What is the solution to the recurrence relation $$T(n) = 2T\\left(\\frac{n}{2}\\right) + n\\log n$$",
    options: [
      "$\\Theta(n \\log n)$",
      "$\\Theta(n \\log^2 n)$",
      "$\\Theta(n^2)$",
      "$\\Theta(n^2 \\log n)$",
    ],
    correct: 1,
    explanation:
      "By the Master Theorem (Case 2 extension), $a = 2$ and $b = 2$, so $n^{\\log_b a} = n$. Since $f(n) = \\Theta(n \\log^1 n)$, we get $$T(n) = \\Theta(n \\log^{1+1} n) = \\Theta(n \\log^2 n).$$",
  },
  {
    id: "cs-dbms-1",
    stream: "Computer Science",
    topic: "Database Management",
    difficulty: "Medium",
    question:
      "Which normal form strictly eliminates all transitive functional dependencies of non-prime attributes on candidate keys?",
    options: ["1NF", "2NF", "3NF", "4NF"],
    correct: 2,
    explanation:
      "Third Normal Form (3NF) ensures that no non-prime attribute is transitively dependent on any candidate key (every non-trivial FD X → Y has either X as a superkey or Y as a prime attribute).",
  },
  {
    id: "cs-dbms-2",
    stream: "Computer Science",
    topic: "Database Management",
    difficulty: "Easy",
    question:
      "Which indexing data structure is most commonly used in relational database systems to minimize disk I/O for range queries?",
    options: ["Hash Table", "B+ Tree", "Red-Black Tree", "AVL Tree"],
    correct: 1,
    explanation:
      "B+ trees store all data pointers in linked leaf nodes with high fan-out, reducing tree height (disk seeks) and supporting fast sequential range scans.",
  },
  {
    id: "cs-cn-2",
    stream: "Computer Science",
    topic: "Computer Networks",
    difficulty: "Easy",
    question:
      "How many usable host IP addresses are available in a /26 IPv4 subnet?",
    options: ["30", "62", "64", "126"],
    correct: 1,
    explanation:
      "A /26 subnet leaves 32 - 26 = 6 host bits, giving 2^6 = 64 total addresses. Subtracting network and broadcast addresses yields 64 - 2 = 62 usable hosts.",
  },
  {
    id: "cs-os-2",
    stream: "Computer Science",
    topic: "Operating Systems",
    difficulty: "Medium",
    question:
      "A system uses 32-bit virtual addresses and a page size of 4 KB. How many pages are in the virtual address space of a single process?",
    options: ["2^12", "2^16", "2^20", "2^22"],
    correct: 2,
    explanation:
      "Page size = 4 KB = 2^12 bytes, so the page offset needs 12 bits. The remaining 32 - 12 = 20 bits identify the page number, giving 2^20 pages.",
  },
  {
    id: "cs-se-1",
    stream: "Computer Science",
    topic: "Software Engineering",
    difficulty: "Easy",
    question:
      "In a Control Flow Graph (CFG) with E edges, N nodes, and P connected components, McCabe's cyclomatic complexity V(G) is:",
    options: ["E - N + P", "E - N + 2P", "N - E + 2P", "E + N - 2P"],
    correct: 1,
    explanation:
      "McCabe's formula for cyclomatic complexity is V(G) = E - N + 2P, which measures the number of linearly independent paths through the program.",
  },
  {
    id: "cs-cd-1",
    stream: "Computer Science",
    topic: "Compiler Design",
    difficulty: "Medium",
    question:
      "Which of the following parsing techniques is strictly more powerful than LR(0) but strictly less powerful than CLR(1) in general?",
    options: ["LL(1)", "SLR(1)", "LALR(1)", "Operator Precedence"],
    correct: 2,
    explanation:
      "The standard LR power hierarchy is LR(0) ⊂ SLR(1) ⊂ LALR(1) ⊂ CLR(1). LALR(1) merges states with identical LR(0) items and unions their lookaheads.",
  },
  {
    id: "cs-dm-1",
    stream: "Computer Science",
    topic: "Discrete Mathematics",
    difficulty: "Easy",
    question:
      "What is the maximum number of edges in a simple undirected graph with n vertices?",
    options: ["n(n - 1)", "n(n - 1) / 2", "n(n + 1) / 2", "2^n - 1"],
    correct: 1,
    explanation:
      "In a simple undirected graph (no self-loops or parallel edges), every unordered pair of distinct vertices can have at most one edge: C(n, 2) = n(n - 1) / 2.",
  },
  {
    id: "cs-la-1",
    stream: "Computer Science",
    topic: "Linear Algebra",
    difficulty: "Medium",
    question:
      "If $A$ is a $3 \\times 3$ matrix with eigenvalues $2$, $3$, and $5$, what is $\\det(A)$?",
    options: ["$10$", "$15$", "$30$", "$60$"],
    correct: 2,
    explanation:
      "The determinant of a square matrix equals the product of its eigenvalues: $$\\det(A) = 2 \\times 3 \\times 5 = 30.$$",
  },
  {
    id: "cs-calc-1",
    stream: "Computer Science",
    topic: "Calculus",
    difficulty: "Easy",
    question:
      "What is the value of $\\lim_{x \\to 0} \\frac{\\sin(3x)}{x}$?",
    options: ["$0$", "$1$", "$3$", "Does not exist"],
    correct: 2,
    explanation:
      "Rewrite as $$3 \\cdot \\frac{\\sin(3x)}{3x}.$$ Using the standard limit $\\lim_{u \\to 0} \\frac{\\sin u}{u} = 1$, the limit evaluates to $3$.",
  },
  {
    id: "cs-prob-1",
    stream: "Computer Science",
    topic: "Probability & Statistics",
    difficulty: "Easy",
    question:
      "Two fair 6-sided dice are rolled simultaneously. What is the probability that the sum of the outcomes is 7?",
    options: ["1/12", "1/9", "1/6", "5/36"],
    correct: 2,
    explanation:
      "There are 36 equally likely outcomes. Pairs summing to 7 are (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) — 6 favorable outcomes. Probability = 6/36 = 1/6.",
  },
  {
    id: "cs-dl-2",
    stream: "Computer Science",
    topic: "Digital Logic",
    difficulty: "Easy",
    question:
      "How many 2-input NAND gates are minimally required to implement a 2-input XOR gate?",
    options: ["2", "3", "4", "5"],
    correct: 2,
    explanation:
      "A 2-input XOR gate can be implemented with a minimum of 4 two-input NAND gates using the standard form: NAND(NAND(A, NAND(A,B)), NAND(B, NAND(A,B))).",
  },
];
