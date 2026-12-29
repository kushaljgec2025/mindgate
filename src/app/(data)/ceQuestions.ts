import type { Question } from "@/lib/question-types";

/**
 * Curated GATE Civil Engineering (CE) question bank.
 * Covers all 9 CE topics from staticData.tsx.
 */
export const ceGateQuestions: Question[] = [
  {
    id: "ce-se-1",
    stream: "Civil Engineering",
    topic: "Structural Engineering",
    difficulty: "Easy",
    question:
      "For the cantilever beam shown below of length L = 3 m carrying a tip load P = 10 kN, what is the bending moment at the fixed support A?",
    diagramSvg: `<svg viewBox="0 0 600 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cantilever beam fixed at A with tip load P=10 kN and length L=3 m">
  <defs>
    <marker id="ce-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>
    </marker>
  </defs>
  <!-- Wall -->
  <rect x="78" y="42" width="22" height="126" fill="#374151" stroke="#60a5fa" stroke-width="2"/>
  <g stroke="#9ca3af" stroke-width="1.5">
    <line x1="78" y1="55" x2="62" y2="70"/>
    <line x1="78" y1="80" x2="62" y2="95"/>
    <line x1="78" y1="105" x2="62" y2="120"/>
    <line x1="78" y1="130" x2="62" y2="145"/>
    <line x1="78" y1="155" x2="62" y2="170"/>
  </g>
  <!-- Beam -->
  <rect x="100" y="96" width="390" height="18" fill="#1f2937" stroke="#e5e7eb" stroke-width="2.2"/>
  <!-- Load P -->
  <line x1="485" y1="30" x2="485" y2="94" stroke="#f59e0b" stroke-width="3" marker-end="url(#ce-arr)"/>
  <text x="485" y="22" fill="#f59e0b" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">P = 10 kN</text>
  <!-- Labels -->
  <text x="116" y="88" fill="#93c5fd" font-family="sans-serif" font-size="14" font-weight="700">A</text>
  <text x="498" y="109" fill="#93c5fd" font-family="sans-serif" font-size="14" font-weight="700">B</text>
  <line x1="100" y1="155" x2="490" y2="155" stroke="#cbd5e1" stroke-width="1.6"/>
  <line x1="100" y1="146" x2="100" y2="164" stroke="#cbd5e1" stroke-width="1.6"/>
  <line x1="490" y1="146" x2="490" y2="164" stroke="#cbd5e1" stroke-width="1.6"/>
  <text x="295" y="177" fill="#cbd5e1" font-family="sans-serif" font-size="13" font-weight="600" text-anchor="middle">L = 3 m</text>
</svg>`,
    options: ["10 kN·m", "15 kN·m", "30 kN·m", "45 kN·m"],
    correct: 2,
    explanation:
      "For a cantilever beam with tip load P, the magnitude of the bending moment at fixed support A is M = P × L = 10 × 3 = 30 kN·m.",
  },
  {
    id: "ce-gt-1",
    stream: "Civil Engineering",
    topic: "Geotechnical Engineering",
    difficulty: "Easy",
    question:
      "In the soil three-phase diagram shown below, what is the void ratio e if volume of voids Vv = 0.4 m³ and volume of solids Vs = 0.8 m³?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Three-phase soil diagram with air, water, and solids">
  <!-- Main block -->
  <rect x="200" y="30" width="180" height="45" fill="#1e293b" stroke="#e5e7eb" stroke-width="2"/>
  <rect x="200" y="75" width="180" height="45" fill="#1e3a8a" stroke="#e5e7eb" stroke-width="2"/>
  <rect x="200" y="120" width="180" height="70" fill="#78350f" stroke="#e5e7eb" stroke-width="2"/>
  <g font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle" dominant-baseline="central">
    <text x="290" y="52" fill="#e5e7eb">Air (Va)</text>
    <text x="290" y="97" fill="#93c5fd">Water (Vw)</text>
    <text x="290" y="155" fill="#fcd34d">Solids (Vs = 0.8 m³)</text>
  </g>
  <!-- Bracket for Vv -->
  <path d="M395,30 L412,30 L412,120 L395,120" fill="none" stroke="#f59e0b" stroke-width="2.2"/>
  <text x="424" y="79" fill="#f59e0b" font-family="sans-serif" font-size="13" font-weight="700">Vv = 0.4 m³</text>
  <!-- Bracket for Vs -->
  <path d="M185,120 L168,120 L168,190 L185,190" fill="none" stroke="#60a5fa" stroke-width="2.2"/>
  <text x="118" y="159" fill="#93c5fd" font-family="sans-serif" font-size="13" font-weight="700">Vs = 0.8 m³</text>
</svg>`,
    options: ["0.33", "0.50", "0.75", "2.00"],
    correct: 1,
    explanation:
      "Void ratio e = Vv / Vs = 0.4 / 0.8 = 0.50 (whereas porosity n = Vv / V = 0.4 / 1.2 = 0.33).",
  },
  {
    id: "ce-wre-1",
    stream: "Civil Engineering",
    topic: "Water Resources Engineering",
    difficulty: "Medium",
    question:
      "Consider the open rectangular channel cross-section shown below (width b = 4 m, depth y = 2 m). What is the hydraulic radius R = A / P?",
    diagramSvg: `<svg viewBox="0 0 600 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Open rectangular channel cross-section with width 4m and depth 2m">
  <!-- Channel walls -->
  <polyline points="160,40 160,155 440,155 440,40" fill="none" stroke="#e5e7eb" stroke-width="4"/>
  <!-- Water -->
  <rect x="162" y="78" width="276" height="75" fill="#1e3a8a" fill-opacity="0.7"/>
  <line x1="162" y1="78" x2="438" y2="78" stroke="#60a5fa" stroke-width="2.5"/>
  <!-- Dimensions -->
  <text x="300" y="178" fill="#f59e0b" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">b = 4 m</text>
  <text x="128" y="120" fill="#93c5fd" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">y = 2 m</text>
  <text x="300" y="120" fill="#f8fafc" font-family="sans-serif" font-size="13" font-weight="600" text-anchor="middle">Flow Area A = b × y</text>
</svg>`,
    options: ["0.5 m", "1.0 m", "1.33 m", "2.0 m"],
    correct: 1,
    explanation:
      "Flow area A = b × y = 4 × 2 = 8 m². Wetted perimeter P = b + 2y = 4 + 2(2) = 8 m. Hydraulic radius R = A / P = 8 / 8 = 1.0 m.",
  },
  {
    id: "ce-sv-1",
    stream: "Civil Engineering",
    topic: "Surveying",
    difficulty: "Easy",
    question:
      "If the whole circle bearing (WCB) of a survey line AB shown below is 120°, what is its quadrantal (reduced) bearing?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Whole circle bearing of 120 degrees measured clockwise from North">
  <g stroke="#9ca3af" stroke-width="1.8" fill="none">
    <line x1="300" y1="30" x2="300" y2="190"/>
    <line x1="210" y1="110" x2="390" y2="110"/>
    <circle cx="300" cy="110" r="65" stroke-dasharray="4,4"/>
  </g>
  <!-- Bearing arc 0 to 120 deg -->
  <path d="M300,72 A38,38 0 0,1 333,129" fill="none" stroke="#f59e0b" stroke-width="3"/>
  <!-- Line AB at 120 deg clockwise from North -->
  <line x1="300" y1="110" x2="386" y2="160" stroke="#60a5fa" stroke-width="3"/>
  <circle cx="386" cy="160" r="4" fill="#60a5fa"/>
  <g font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">
    <text x="300" y="22" fill="#f8fafc">N</text>
    <text x="300" y="206" fill="#f8fafc">S</text>
    <text x="404" y="114" fill="#f8fafc">E</text>
    <text x="194" y="114" fill="#f8fafc">W</text>
    <text x="352" y="84" fill="#f59e0b">120°</text>
    <text x="404" y="170" fill="#60a5fa">B</text>
  </g>
</svg>`,
    options: ["N 60° E", "S 60° E", "S 30° E", "N 30° W"],
    correct: 1,
    explanation:
      "A WCB of 120° lies in the South-East quadrant (90° to 180°). Reduced bearing = 180° − 120° = 60°, written as S 60° E.",
  },
  {
    id: "ce-env-1",
    stream: "Civil Engineering",
    topic: "Environmental Engineering",
    difficulty: "Easy",
    question:
      "In drinking water treatment, what does BOD₅ primarily measure?",
    options: [
      "Total dissolved solids",
      "Oxygen consumed by microorganisms over 5 days at 20°C",
      "Hardness due to calcium and magnesium",
      "pH acidity level",
    ],
    correct: 1,
    explanation:
      "Biochemical Oxygen Demand (BOD₅) measures the dissolved oxygen required by aerobic microorganisms to biodegrade organic matter over 5 days at 20°C.",
  },
  {
    id: "ce-te-1",
    stream: "Civil Engineering",
    topic: "Transportation Engineering",
    difficulty: "Medium",
    question:
      "For a horizontal highway curve of radius R with superelevation e and lateral friction coefficient f, the equilibrium condition at design speed v is:",
    options: ["e + f = v² / (gR)", "e − f = v² / (gR)", "e · f = gR / v²", "e + f = gR / v²"],
    correct: 0,
    explanation:
      "Balancing centrifugal force with superelevation and friction gives e + f = v² / (gR) (with v in m/s and R in m).",
  },
  {
    id: "ce-cmm-1",
    stream: "Civil Engineering",
    topic: "Construction Materials & Management",
    difficulty: "Easy",
    question:
      "In Critical Path Method (CPM) scheduling, what is the total float of every activity on the critical path?",
    options: ["Negative", "Zero", "Equal to activity duration", "Infinite"],
    correct: 1,
    explanation:
      "By definition, critical path activities have zero float (slack); any delay in them directly delays project completion.",
  },
  {
    id: "ce-em-1",
    stream: "Civil Engineering",
    topic: "Engineering Mechanics",
    difficulty: "Easy",
    question:
      "If two equal forces P act at an angle of 120° to each other, what is the magnitude of their resultant?",
    options: ["0", "P", "√2 P", "2P"],
    correct: 1,
    explanation:
      "R = √(P² + P² + 2P² cos 120°) = √(2P² − P²) = P.",
  },
  {
    id: "ce-math-1",
    stream: "Civil Engineering",
    topic: "Engineering Mathematics",
    difficulty: "Easy",
    question:
      "If a random variable X follows a standard normal distribution N(0, 1), what is its mean and variance?",
    options: ["Mean 1, Variance 0", "Mean 0, Variance 1", "Mean 0, Variance 2", "Mean 1, Variance 1"],
    correct: 1,
    explanation:
      "A standard normal distribution N(μ, σ²) has mean μ = 0 and variance σ² = 1.",
  },
  {
    id: "ce-se-2",
    stream: "Civil Engineering",
    topic: "Structural Engineering",
    difficulty: "Medium",
    question:
      "What is the effective length of an Euler column of actual length L that is fixed at both ends?",
    options: ["2L", "L", "L / √2", "L / 2"],
    correct: 3,
    explanation:
      "For a column fixed at both ends, the theoretical effective length factor is 0.5, so Le = L / 2.",
  },
  {
    id: "ce-gt-2",
    stream: "Civil Engineering",
    topic: "Geotechnical Engineering",
    difficulty: "Medium",
    question:
      "According to Darcy's law for laminar flow through saturated soil, the discharge velocity v is directly proportional to:",
    options: ["Soil density", "Hydraulic gradient i", "Void ratio squared", "Effective stress"],
    correct: 1,
    explanation:
      "Darcy's law states v = k·i, where k is the coefficient of permeability and i is the hydraulic gradient.",
  },
  {
    id: "ce-cmm-2",
    stream: "Civil Engineering",
    topic: "Construction Materials & Management",
    difficulty: "Easy",
    question:
      "According to Abrams' law, how does increasing the water-cement (w/c) ratio affect the compressive strength of fully compacted concrete?",
    options: [
      "Increases strength linearly",
      "Decreases strength",
      "Has no effect",
      "Doubles durability",
    ],
    correct: 1,
    explanation:
      "Higher water-cement ratio increases porosity in the hardened cement paste, reducing compressive strength.",
  },
  {
    id: "ce-env-2",
    stream: "Civil Engineering",
    topic: "Environmental Engineering",
    difficulty: "Medium",
    question:
      "Which disinfectant is most widely used in municipal water treatment specifically because it provides lasting residual protection in distribution pipes?",
    options: ["Ozone", "UV radiation", "Chlorine", "Boiling"],
    correct: 2,
    explanation:
      "Chlorine provides a measurable residual in the distribution network, preventing recontamination after treatment.",
  },
  {
    id: "ce-te-2",
    stream: "Civil Engineering",
    topic: "Transportation Engineering",
    difficulty: "Hard",
    question:
      "In Greenshields' linear traffic stream model, maximum traffic flow (capacity) occurs at what fraction of jam density kj?",
    options: ["kj / 4", "kj / 3", "kj / 2", "2kj / 3"],
    correct: 2,
    explanation:
      "Under Greenshields' linear speed-density relation, maximum flow qmax = (vf·kj)/4 occurs at k = kj/2 and v = vf/2.",
  },
  {
    id: "ce-wre-2",
    stream: "Civil Engineering",
    topic: "Water Resources Engineering",
    difficulty: "Easy",
    question:
      "In Manning's formula for uniform open-channel flow, mean velocity V is proportional to which power of hydraulic radius R?",
    options: ["R^(1/2)", "R^(2/3)", "R^(3/2)", "R²"],
    correct: 1,
    explanation:
      "Manning's equation is V = (1/n) · R^(2/3) · S^(1/2) in SI units.",
  },
  {
    id: "ce-sv-2",
    stream: "Civil Engineering",
    topic: "Surveying",
    difficulty: "Easy",
    question:
      "If the fore bearing of a survey line AB is 45°, what is its back bearing?",
    options: ["135°", "225°", "315°", "45°"],
    correct: 1,
    explanation:
      "Back Bearing = Fore Bearing ± 180°. Since FB = 45° < 180°, BB = 45° + 180° = 225°.",
  },
  {
    id: "ce-em-2",
    stream: "Civil Engineering",
    topic: "Engineering Mechanics",
    difficulty: "Easy",
    question:
      "What is the centroidal moment of inertia Ixx of a solid rectangular cross-section of width b and depth d about its horizontal centroidal axis?",
    options: ["b d³ / 3", "b d³ / 12", "b³ d / 12", "b d² / 6"],
    correct: 1,
    explanation:
      "For a rectangle of width b and depth d, Ixx about the centroidal axis is bd³ / 12.",
  },
  {
    id: "ce-se-3",
    stream: "Civil Engineering",
    topic: "Structural Engineering",
    difficulty: "Medium",
    question:
      "In Limit State Design of reinforced concrete (IS 456), what is the partial safety factor for steel reinforcement (γm)?",
    options: ["1.00", "1.15", "1.50", "1.75"],
    correct: 1,
    explanation:
      "As per IS 456:2000, the partial safety factor is 1.50 for concrete and 1.15 for reinforcing steel.",
  },
  {
    id: "ce-gt-3",
    stream: "Civil Engineering",
    topic: "Geotechnical Engineering",
    difficulty: "Easy",
    question:
      "What is the relationship between porosity (n) and void ratio (e) of a soil mass?",
    options: ["n = e / (1 − e)", "n = e / (1 + e)", "n = (1 + e) / e", "n = 1 / e"],
    correct: 1,
    explanation:
      "Since n = Vv / (Vv + Vs) and e = Vv / Vs, dividing numerator and denominator by Vs yields n = e / (1 + e).",
  },
  {
    id: "ce-math-2",
    stream: "Civil Engineering",
    topic: "Engineering Mathematics",
    difficulty: "Medium",
    question:
      "For a 2×2 matrix A, the sum of its eigenvalues always equals the:",
    options: [
      "Determinant of A",
      "Trace (sum of main diagonal elements) of A",
      "Rank of A",
      "Norm of A",
    ],
    correct: 1,
    explanation:
      "For any square matrix, the sum of eigenvalues equals the trace (sum of diagonal entries) and the product equals the determinant.",
  },
];
