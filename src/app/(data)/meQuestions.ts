import type { Question } from "@/lib/question-types";

/**
 * Curated GATE Mechanical Engineering (ME) question bank.
 * Covers all 11 ME topics from staticData.tsx.
 */
export const meGateQuestions: Question[] = [
  {
    id: "me-som-1",
    stream: "Mechanical Engineering",
    topic: "Strength of Materials",
    difficulty: "Easy",
    question:
      "For the simply supported beam shown below with a central point load P = 20 kN and span L = 4 m, what is the maximum bending moment at the midpoint?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Simply supported beam with central point load P=20 kN and span L=4 m">
  <defs>
    <marker id="me-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>
    </marker>
  </defs>
  <!-- Beam -->
  <rect x="90" y="102" width="420" height="18" rx="2" fill="#374151" stroke="#e5e7eb" stroke-width="2"/>
  <!-- Supports -->
  <polygon points="90,120 70,152 110,152" fill="#1f2937" stroke="#60a5fa" stroke-width="2.2"/>
  <polygon points="510,120 490,152 530,152" fill="#1f2937" stroke="#60a5fa" stroke-width="2.2"/>
  <line x1="60" y1="158" x2="120" y2="158" stroke="#9ca3af" stroke-width="2"/>
  <circle cx="497" cy="158" r="5" fill="none" stroke="#9ca3af" stroke-width="2"/>
  <circle cx="523" cy="158" r="5" fill="none" stroke="#9ca3af" stroke-width="2"/>
  <!-- Central Load P -->
  <line x1="300" y1="36" x2="300" y2="100" stroke="#f59e0b" stroke-width="3" marker-end="url(#me-arr)"/>
  <text x="300" y="26" fill="#f59e0b" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">P = 20 kN</text>
  <!-- Span dimension -->
  <line x1="90" y1="185" x2="510" y2="185" stroke="#cbd5e1" stroke-width="1.6"/>
  <line x1="90" y1="176" x2="90" y2="194" stroke="#cbd5e1" stroke-width="1.6"/>
  <line x1="510" y1="176" x2="510" y2="194" stroke="#cbd5e1" stroke-width="1.6"/>
  <text x="300" y="205" fill="#cbd5e1" font-family="sans-serif" font-size="13" font-weight="600" text-anchor="middle">L = 4 m</text>
</svg>`,
    options: ["10 kN·m", "20 kN·m", "40 kN·m", "80 kN·m"],
    correct: 1,
    explanation:
      "For a simply supported beam with central load P, Mmax = P·L / 4 = (20 × 4) / 4 = 20 kN·m.",
  },
  {
    id: "me-td-1",
    stream: "Mechanical Engineering",
    topic: "Thermodynamics",
    difficulty: "Medium",
    question:
      "In the ideal Carnot cycle P-V diagram shown below operating between TH = 600 K and TL = 300 K, what is the thermal efficiency?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Carnot cycle P-V diagram between TH and TL">
  <g stroke="#9ca3af" stroke-width="2" fill="none">
    <line x1="90" y1="185" x2="520" y2="185"/>
    <line x1="90" y1="30" x2="90" y2="185"/>
  </g>
  <!-- Cycle -->
  <path d="M160,55 Q240,90 340,105 Q375,140 420,160 Q310,152 215,125 Q185,92 160,55 Z" fill="#1f2937" fill-opacity="0.65" stroke="#f59e0b" stroke-width="2.6"/>
  <g font-family="sans-serif" font-size="13" font-weight="700">
    <text x="148" y="50" fill="#f8fafc">1</text>
    <text x="348" y="102" fill="#f8fafc">2</text>
    <text x="430" y="165" fill="#f8fafc">3</text>
    <text x="200" y="138" fill="#f8fafc">4</text>
    <text x="255" y="72" fill="#f59e0b">TH = 600 K</text>
    <text x="315" y="168" fill="#60a5fa">TL = 300 K</text>
    <text x="68" y="42" fill="#cbd5e1">P</text>
    <text x="515" y="205" fill="#cbd5e1">V</text>
  </g>
</svg>`,
    options: ["25%", "50%", "66.7%", "75%"],
    correct: 1,
    explanation:
      "Carnot efficiency η = 1 − (TL / TH) = 1 − (300 / 600) = 0.5 = 50%.",
  },
  {
    id: "me-em-1",
    stream: "Mechanical Engineering",
    topic: "Engineering Mechanics",
    difficulty: "Easy",
    question:
      "A block of mass m = 10 kg rests on a horizontal plane with static friction coefficient μs = 0.4 (g = 10 m/s²). What is the minimum horizontal force F required to just move the block?",
    diagramSvg: `<svg viewBox="0 0 600 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Block on horizontal surface with applied force F and friction f">
  <defs>
    <marker id="me-f-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>
    </marker>
    <marker id="me-r-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#60a5fa"/>
    </marker>
  </defs>
  <line x1="80" y1="138" x2="520" y2="138" stroke="#9ca3af" stroke-width="3"/>
  <rect x="230" y="66" width="140" height="70" rx="4" fill="#1f2937" stroke="#e5e7eb" stroke-width="2.2"/>
  <text x="300" y="106" fill="#f8fafc" font-family="sans-serif" font-size="16" font-weight="700" text-anchor="middle">10 kg</text>
  <!-- Applied F -->
  <line x1="370" y1="101" x2="465" y2="101" stroke="#f59e0b" stroke-width="3" marker-end="url(#me-f-arr)"/>
  <text x="480" y="106" fill="#f59e0b" font-family="sans-serif" font-size="15" font-weight="700">F</text>
  <!-- Friction f -->
  <line x1="230" y1="132" x2="145" y2="132" stroke="#60a5fa" stroke-width="3" marker-end="url(#me-r-arr)"/>
  <text x="128" y="136" fill="#60a5fa" font-family="sans-serif" font-size="14" font-weight="700">f</text>
  <text x="300" y="162" fill="#cbd5e1" font-family="sans-serif" font-size="13" text-anchor="middle">μs = 0.4,  g = 10 m/s²</text>
</svg>`,
    options: ["4 N", "25 N", "40 N", "100 N"],
    correct: 2,
    explanation:
      "Normal force N = m·g = 10 × 10 = 100 N. Limiting friction fmax = μs·N = 0.4 × 100 = 40 N.",
  },
  {
    id: "me-fm-1",
    stream: "Mechanical Engineering",
    topic: "Fluid Mechanics",
    difficulty: "Easy",
    question:
      "For steady, incompressible flow in the converging pipe shown below (A1 = 0.04 m², V1 = 2 m/s, A2 = 0.01 m²), what is the exit velocity V2?",
    diagramSvg: `<svg viewBox="0 0 600 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Converging pipe with area A1 to A2">
  <defs>
    <marker id="me-v-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#60a5fa"/>
    </marker>
  </defs>
  <polygon points="80,45 270,45 400,72 520,72 520,118 400,118 270,145 80,145" fill="#1f2937" stroke="#e5e7eb" stroke-width="2.4"/>
  <line x1="115" y1="95" x2="210" y2="95" stroke="#60a5fa" stroke-width="3" marker-end="url(#me-v-arr)"/>
  <line x1="415" y1="95" x2="500" y2="95" stroke="#f59e0b" stroke-width="3" marker-end="url(#me-v-arr)"/>
  <g font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">
    <text x="165" y="34" fill="#93c5fd">A1 = 0.04 m², V1 = 2 m/s</text>
    <text x="460" y="60" fill="#f59e0b">A2 = 0.01 m², V2 = ?</text>
  </g>
</svg>`,
    options: ["0.5 m/s", "2 m/s", "4 m/s", "8 m/s"],
    correct: 3,
    explanation:
      "By the continuity equation A1·V1 = A2·V2, V2 = (0.04 × 2) / 0.01 = 8 m/s.",
  },
  {
    id: "me-tom-1",
    stream: "Mechanical Engineering",
    topic: "Theory of Machines",
    difficulty: "Easy",
    question:
      "How many degrees of freedom (DOF) does a planar 4-bar linkage with 4 revolute joints have?",
    options: ["0", "1", "2", "3"],
    correct: 1,
    explanation:
      "By Kutzbach's equation: DOF = 3(L − 1) − 2J = 3(4 − 1) − 2(4) = 9 − 8 = 1.",
  },
  {
    id: "me-md-1",
    stream: "Mechanical Engineering",
    topic: "Machine Design",
    difficulty: "Medium",
    question:
      "Which failure theory is most suitable for predicting yielding of ductile materials under combined loading?",
    options: [
      "Maximum Principal Stress Theory (Rankine)",
      "Maximum Shear Stress / Distortion Energy Theory",
      "Maximum Principal Strain Theory",
      "Total Strain Energy for brittle materials",
    ],
    correct: 1,
    explanation:
      "Ductile materials typically fail by yielding in shear, so Tresca (Maximum Shear Stress) and von Mises (Distortion Energy) theories are most appropriate.",
  },
  {
    id: "me-ht-1",
    stream: "Mechanical Engineering",
    topic: "Heat Transfer",
    difficulty: "Medium",
    question:
      "Which dimensionless number represents the ratio of conductive thermal resistance inside a body to convective thermal resistance at its surface?",
    options: ["Reynolds number", "Prandtl number", "Biot number", "Nusselt number"],
    correct: 2,
    explanation:
      "Biot number Bi = h·Lc / k compares internal conduction resistance to external convection resistance; lumped capacitance applies when Bi < 0.1.",
  },
  {
    id: "me-rac-1",
    stream: "Mechanical Engineering",
    topic: "Refrigeration and Air Conditioning",
    difficulty: "Easy",
    question:
      "If a refrigerator absorbs 300 kJ of heat from the cold space while consuming 100 kJ of work, what is its Coefficient of Performance (COP)?",
    options: ["0.33", "2", "3", "4"],
    correct: 2,
    explanation: "COP of a refrigerator = QL / W = 300 / 100 = 3.",
  },
  {
    id: "me-mfg-1",
    stream: "Mechanical Engineering",
    topic: "Manufacturing Engineering",
    difficulty: "Medium",
    question:
      "In Taylor's tool life equation V·T^n = C, what does a higher cutting speed V do to the tool life T?",
    options: [
      "Increases tool life linearly",
      "Decreases tool life",
      "Has no effect on tool life",
      "Always doubles tool life",
    ],
    correct: 1,
    explanation:
      "Since n > 0, increasing cutting speed V requires T to decrease to keep V·T^n constant.",
  },
  {
    id: "me-ie-1",
    stream: "Mechanical Engineering",
    topic: "Industrial Engineering",
    difficulty: "Medium",
    question:
      "In the Economic Order Quantity (EOQ) model, at the optimal order quantity, which two costs are equal?",
    options: [
      "Purchase cost and holding cost",
      "Ordering cost and holding cost",
      "Setup cost and shortage cost",
      "Labor cost and material cost",
    ],
    correct: 1,
    explanation:
      "The total annual inventory cost is minimized precisely where annual ordering cost equals annual holding (carrying) cost.",
  },
  {
    id: "me-math-1",
    stream: "Mechanical Engineering",
    topic: "Engineering Mathematics",
    difficulty: "Easy",
    question: "What is the value of the definite integral ∫₀^π sin(x) dx?",
    options: ["0", "1", "2", "π"],
    correct: 2,
    explanation: "∫₀^π sin(x) dx = [−cos(x)]₀^π = −(−1) − (−1) = 2.",
  },
  {
    id: "me-som-2",
    stream: "Mechanical Engineering",
    topic: "Strength of Materials",
    difficulty: "Medium",
    question: "For an isotropic linear elastic material, what is the relation between E, G, and Poisson's ratio ν?",
    options: ["E = G(1 + ν)", "E = 2G(1 + ν)", "E = 3G(1 − 2ν)", "E = G / (2(1 + ν))"],
    correct: 1,
    explanation:
      "For an isotropic material, E = 2G(1 + ν) and E = 3K(1 − 2ν).",
  },
  {
    id: "me-fm-2",
    stream: "Mechanical Engineering",
    topic: "Fluid Mechanics",
    difficulty: "Medium",
    question:
      "For steady laminar flow of a Newtonian fluid inside a circular pipe, the Reynolds number is generally below:",
    options: ["500", "1000", "2300", "10000"],
    correct: 2,
    explanation:
      "Internal pipe flow is generally considered laminar for Re < 2000–2300 and turbulent for Re > 4000.",
  },
  {
    id: "me-td-2",
    stream: "Mechanical Engineering",
    topic: "Thermodynamics",
    difficulty: "Hard",
    question:
      "Which thermodynamic property remains constant during an ideal throttling (Joule-Thomson) process?",
    options: ["Entropy", "Temperature", "Pressure", "Enthalpy"],
    correct: 3,
    explanation:
      "Throttling is an adiabatic, zero-work steady-flow process with negligible KE/PE change, so h1 = h2 (isenthalpic).",
  },
  {
    id: "me-ht-2",
    stream: "Mechanical Engineering",
    topic: "Heat Transfer",
    difficulty: "Easy",
    question:
      "In a counter-flow versus a parallel-flow double-pipe heat exchanger operating with the same inlet and outlet temperatures, which has the higher LMTD?",
    options: [
      "Parallel-flow heat exchanger",
      "Counter-flow heat exchanger",
      "Both always have identical LMTD",
      "LMTD is always zero",
    ],
    correct: 1,
    explanation:
      "Counter-flow maintains a more uniform temperature difference along the exchanger length, yielding a higher LMTD and requiring less surface area.",
  },
  {
    id: "me-tom-2",
    stream: "Mechanical Engineering",
    topic: "Theory of Machines",
    difficulty: "Medium",
    question:
      "In a damped single-degree-of-freedom vibrating system, what is the natural circular frequency ωn for mass m and stiffness k?",
    options: ["√(m / k)", "√(k / m)", "k / m", "2π √(k / m)"],
    correct: 1,
    explanation:
      "The undamped natural angular frequency is ωn = √(k / m) rad/s.",
  },
  {
    id: "me-md-2",
    stream: "Mechanical Engineering",
    topic: "Machine Design",
    difficulty: "Easy",
    question:
      "Which type of rolling contact bearing is best suited to handle heavy combined radial and axial thrust loads simultaneously?",
    options: [
      "Cylindrical roller bearing",
      "Needle roller bearing",
      "Tapered roller bearing",
      "Simple journal bushing",
    ],
    correct: 2,
    explanation:
      "Tapered roller bearings have conical rollers and raceways that carry substantial radial and axial loads together.",
  },
  {
    id: "me-mfg-2",
    stream: "Mechanical Engineering",
    topic: "Manufacturing Engineering",
    difficulty: "Easy",
    question:
      "According to Chvorinov's rule in sand casting, solidification time ts is proportional to:",
    options: ["(V / A)", "(V / A)²", "(A / V)²", "V × A"],
    correct: 1,
    explanation:
      "Chvorinov's rule states ts = C · (V / A)², where V is casting volume and A is surface area.",
  },
  {
    id: "me-rac-2",
    stream: "Mechanical Engineering",
    topic: "Refrigeration and Air Conditioning",
    difficulty: "Easy",
    question:
      "What is the exact relationship between the COP of a heat pump and the COP of a refrigerator operating between the same temperature limits?",
    options: [
      "COP_HP = COP_R − 1",
      "COP_HP = COP_R + 1",
      "COP_HP = 1 / COP_R",
      "COP_HP = 2 × COP_R",
    ],
    correct: 1,
    explanation:
      "Since QH = QL + W, COP_HP = QH / W = (QL + W) / W = COP_R + 1.",
  },
  {
    id: "me-ie-2",
    stream: "Mechanical Engineering",
    topic: "Industrial Engineering",
    difficulty: "Easy",
    question:
      "In PERT project management, the expected activity duration te based on optimistic (to), most likely (tm), and pessimistic (tp) times is:",
    options: [
      "(to + tm + tp) / 3",
      "(to + 4tm + tp) / 6",
      "(to + 2tm + tp) / 4",
      "(2to + tm + 2tp) / 5",
    ],
    correct: 1,
    explanation:
      "PERT assumes a beta distribution, giving expected time te = (to + 4tm + tp) / 6.",
  },
];
