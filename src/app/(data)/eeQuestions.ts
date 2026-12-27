import type { Question } from "@/lib/question-types";

/**
 * Curated GATE Electrical Engineering (EE) question bank.
 * Covers all 11 EE topics from staticData.tsx.
 */
export const eeGateQuestions: Question[] = [
  {
    id: "ee-ec-1",
    stream: "Electrical Engineering",
    topic: "Electric Circuits",
    difficulty: "Easy",
    question:
      "In the DC voltage divider circuit shown below (Vs = 12 V, R1 = 4 Ω, R2 = 8 Ω), what is the output voltage Vo across R2?",
    diagramSvg: `<svg viewBox="0 0 600 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="DC voltage divider with 12V source, R1=4 ohm, and R2=8 ohm">
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- Source loop -->
    <line x1="120" y1="50" x2="120" y2="92"/>
    <circle cx="120" cy="120" r="28" fill="#1f2937" stroke="#60a5fa"/>
    <text x="120" y="114" fill="#f8fafc" stroke="none" font-size="14" font-family="sans-serif" text-anchor="middle">+</text>
    <text x="120" y="135" fill="#f8fafc" stroke="none" font-size="15" font-family="sans-serif" text-anchor="middle">−</text>
    <text x="68" y="124" fill="#93c5fd" stroke="none" font-size="13" font-family="sans-serif" text-anchor="middle" font-weight="700">12 V</text>
    <line x1="120" y1="148" x2="120" y2="195"/>
    <!-- Top wire + R1 -->
    <line x1="120" y1="50" x2="220" y2="50"/>
    <polyline points="220,50 230,37 242,63 254,37 266,63 278,37 288,50" stroke="#f59e0b"/>
    <text x="254" y="28" fill="#f59e0b" stroke="none" font-size="13" font-family="sans-serif" text-anchor="middle" font-weight="700">R1 = 4 Ω</text>
    <line x1="288" y1="50" x2="450" y2="50"/>
    <!-- R2 vertical -->
    <line x1="390" y1="50" x2="390" y2="85"/>
    <polyline points="390,85 377,95 403,107 377,119 403,131 377,143 390,153" stroke="#60a5fa"/>
    <text x="340" y="124" fill="#93c5fd" stroke="none" font-size="13" font-family="sans-serif" text-anchor="middle" font-weight="700">R2 = 8 Ω</text>
    <line x1="390" y1="153" x2="390" y2="195"/>
    <!-- Bottom wire -->
    <line x1="120" y1="195" x2="450" y2="195"/>
    <!-- Vo terminals -->
    <circle cx="390" cy="50" r="3.5" fill="#f59e0b" stroke="#f59e0b"/>
    <circle cx="390" cy="195" r="3.5" fill="#f59e0b" stroke="#f59e0b"/>
    <circle cx="452" cy="50" r="4.5" fill="#f59e0b" stroke="#f59e0b"/>
    <circle cx="452" cy="195" r="4.5" fill="#f59e0b" stroke="#f59e0b"/>
    <text x="488" y="125" fill="#f59e0b" stroke="none" font-size="15" font-family="sans-serif" font-weight="700">Vo</text>
    <text x="470" y="64" fill="#f8fafc" stroke="none" font-size="14" font-family="sans-serif">+</text>
    <text x="470" y="190" fill="#f8fafc" stroke="none" font-size="15" font-family="sans-serif">−</text>
  </g>
</svg>`,
    options: ["4 V", "6 V", "8 V", "10 V"],
    correct: 2,
    explanation:
      "By the voltage divider rule, Vo = Vs × [R2 / (R1 + R2)] = 12 × [8 / (4 + 8)] = 8 V.",
  },
  {
    id: "ee-em-1",
    stream: "Electrical Engineering",
    topic: "Electrical Machines",
    difficulty: "Easy",
    question:
      "For the ideal single-phase transformer shown below (N1 = 500 turns, N2 = 100 turns, V1 = 220 V), what is the secondary voltage V2?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ideal single-phase transformer with N1=500 and N2=100 turns">
  <g stroke="#e5e7eb" stroke-width="2.4" fill="none" stroke-linecap="round">
    <!-- Iron core -->
    <line x1="292" y1="45" x2="292" y2="175" stroke="#9ca3af" stroke-width="4"/>
    <line x1="308" y1="45" x2="308" y2="175" stroke="#9ca3af" stroke-width="4"/>
    <!-- Primary winding -->
    <line x1="150" y1="60" x2="255" y2="60"/>
    <path d="M255,60 C282,60 282,88 255,88 C282,88 282,116 255,116 C282,116 282,144 255,144 C282,144 282,160 255,160" stroke="#f59e0b"/>
    <line x1="150" y1="160" x2="255" y2="160"/>
    <!-- Secondary winding -->
    <line x1="345" y1="60" x2="450" y2="60"/>
    <path d="M345,60 C318,60 318,93 345,93 C318,93 318,126 345,126 C318,126 318,160 345,160" stroke="#60a5fa"/>
    <line x1="345" y1="160" x2="450" y2="160"/>
  </g>
  <g font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">
    <text x="120" y="114" fill="#f59e0b">V1 = 220 V</text>
    <text x="235" y="38" fill="#f59e0b">N1 = 500</text>
    <text x="365" y="38" fill="#93c5fd">N2 = 100</text>
    <text x="485" y="114" fill="#93c5fd">V2 = ?</text>
  </g>
</svg>`,
    options: ["22 V", "44 V", "110 V", "1100 V"],
    correct: 1,
    explanation:
      "For an ideal transformer, V2 / V1 = N2 / N1, so V2 = 220 × (100 / 500) = 44 V.",
  },
  {
    id: "ee-cs-1",
    stream: "Electrical Engineering",
    topic: "Control Systems",
    difficulty: "Medium",
    question:
      "For the series RLC step-response system shown below, when is the system critically damped?",
    diagramSvg: `<svg viewBox="0 0 600 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Second-order damping response curve showing underdamped, critically damped, and overdamped">
  <g stroke="#9ca3af" stroke-width="2" fill="none">
    <line x1="70" y1="150" x2="540" y2="150"/>
    <line x1="70" y1="25" x2="70" y2="150"/>
    <line x1="70" y1="65" x2="530" y2="65" stroke-dasharray="6,4" stroke="#6b7280"/>
  </g>
  <!-- Underdamped -->
  <path d="M70,150 C110,150 130,30 180,38 C220,45 235,88 280,60 C320,48 355,72 520,65" fill="none" stroke="#f59e0b" stroke-width="2.4"/>
  <!-- Critically damped -->
  <path d="M70,150 C130,145 170,75 260,67 C340,65 430,65 520,65" fill="none" stroke="#60a5fa" stroke-width="2.6"/>
  <!-- Overdamped -->
  <path d="M70,150 C160,148 250,105 370,76 C440,67 490,66 520,65" fill="none" stroke="#10b981" stroke-width="2.2"/>
  <g font-family="sans-serif" font-size="12" font-weight="600">
    <text x="195" y="30" fill="#f59e0b">Underdamped (ζ &lt; 1)</text>
    <text x="275" y="54" fill="#60a5fa">Critically Damped</text>
    <text x="360" y="106" fill="#10b981">Overdamped (ζ &gt; 1)</text>
    <text x="45" y="69" fill="#cbd5e1">1.0</text>
    <text x="530" y="168" fill="#cbd5e1">t</text>
  </g>
</svg>`,
    options: ["ζ = 0", "0 < ζ < 1", "ζ = 1", "ζ > 1"],
    correct: 2,
    explanation:
      "A second-order system is critically damped when the damping ratio ζ = 1, giving the fastest response without overshoot.",
  },
  {
    id: "ee-pe-1",
    stream: "Electrical Engineering",
    topic: "Power Electronics",
    difficulty: "Easy",
    question:
      "For an ideal single-phase half-wave uncontrolled rectifier fed by Vs(t) = Vm sin(ωt), which waveform shows the load voltage?",
    diagramSvg: `<svg viewBox="0 0 600 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Half-wave rectified sine waveform">
  <g stroke="#9ca3af" stroke-width="1.8" fill="none">
    <line x1="60" y1="130" x2="550" y2="130"/>
    <line x1="60" y1="25" x2="60" y2="145"/>
  </g>
  <!-- Positive half cycles -->
  <path d="M60,130 Q120,10 180,130 L300,130 Q360,10 420,130 L540,130" fill="none" stroke="#f59e0b" stroke-width="3"/>
  <g font-family="sans-serif" font-size="12" fill="#cbd5e1" text-anchor="middle">
    <text x="180" y="150">π</text>
    <text x="300" y="150">2π</text>
    <text x="420" y="150">3π</text>
    <text x="540" y="150">4π</text>
    <text x="38" y="40" fill="#f59e0b">Vm</text>
    <text x="300" y="170" fill="#93c5fd">Average DC output: Vdc = ?</text>
  </g>
</svg>`,
    options: ["Vm / π", "2Vm / π", "Vm / √2", "Vm / 2"],
    correct: 0,
    explanation:
      "For a half-wave rectifier, Vdc = (1 / 2π) ∫₀^π Vm sin(θ) dθ = Vm / π.",
  },
  {
    id: "ee-ps-1",
    stream: "Electrical Engineering",
    topic: "Power Systems",
    difficulty: "Medium",
    question:
      "Why is the Ferranti effect observed in long, lightly loaded AC transmission lines?",
    options: [
      "Receiving-end voltage becomes higher than sending-end voltage",
      "Line current drops strictly to zero",
      "Frequency doubles at the receiving end",
      "Power factor becomes zero lagging",
    ],
    correct: 0,
    explanation:
      "On long lightly loaded or open-circuited transmission lines, shunt capacitive charging current causes the receiving-end voltage to exceed the sending-end voltage.",
  },
  {
    id: "ee-ae-1",
    stream: "Electrical Engineering",
    topic: "Analog Electronics",
    difficulty: "Easy",
    question:
      "For an ideal operational amplifier, which statement about its input impedance and open-loop gain is TRUE?",
    options: [
      "Zero input impedance, zero gain",
      "Infinite input impedance, infinite gain",
      "Infinite input impedance, unity gain",
      "Zero input impedance, infinite gain",
    ],
    correct: 1,
    explanation:
      "An ideal op-amp has infinite open-loop voltage gain, infinite input impedance (zero input current), and zero output impedance.",
  },
  {
    id: "ee-de-1",
    stream: "Electrical Engineering",
    topic: "Digital Electronics",
    difficulty: "Easy",
    question: "What is the 2's complement representation of −5 using 4 bits?",
    options: ["1010", "1011", "1101", "0101"],
    correct: 1,
    explanation:
      "+5 in 4-bit binary is 0101. Invert bits → 1010 (1's complement), then add 1 → 1011.",
  },
  {
    id: "ee-ss-1",
    stream: "Electrical Engineering",
    topic: "Signals & Systems",
    difficulty: "Medium",
    question: "What is the energy of the signal x(t) = u(t) − u(t − 4)?",
    options: ["1", "2", "4", "16"],
    correct: 2,
    explanation:
      "x(t) = 1 for 0 ≤ t < 4 and 0 elsewhere. Energy E = ∫₀^4 1² dt = 4.",
  },
  {
    id: "ee-emf-1",
    stream: "Electrical Engineering",
    topic: "Electromagnetic Fields",
    difficulty: "Medium",
    question:
      "Which Maxwell equation states that no isolated magnetic monopoles exist?",
    options: ["∇ · D = ρv", "∇ · B = 0", "∇ × E = −∂B/∂t", "∇ × H = J + ∂D/∂t"],
    correct: 1,
    explanation:
      "Gauss's law for magnetism (∇ · B = 0) states that the net magnetic flux leaving any closed surface is zero, meaning magnetic monopoles do not exist.",
  },
  {
    id: "ee-meas-1",
    stream: "Electrical Engineering",
    topic: "Measurements",
    difficulty: "Easy",
    question:
      "Which instrument is used to measure power factor or real power in AC circuits?",
    options: [
      "Permanent Magnet Moving Coil (PMMC)",
      "Electrodynamometer wattmeter",
      "Wheatstone bridge",
      "Thermocouple ammeter",
    ],
    correct: 1,
    explanation:
      "An electrodynamometer wattmeter deflects proportionally to V·I·cos(φ), directly measuring average real power in AC circuits.",
  },
  {
    id: "ee-math-1",
    stream: "Electrical Engineering",
    topic: "Engineering Mathematics",
    difficulty: "Easy",
    question:
      "For a 2×2 matrix A = [[3, 1], [0, 4]], what are its eigenvalues?",
    options: ["1 and 0", "3 and 4", "3 and 1", "7 and 12"],
    correct: 1,
    explanation:
      "Since A is an upper triangular matrix, its eigenvalues are simply its diagonal entries: 3 and 4.",
  },
  {
    id: "ee-ec-2",
    stream: "Electrical Engineering",
    topic: "Electric Circuits",
    difficulty: "Medium",
    question:
      "According to the Maximum Power Transfer Theorem for a DC source with Thevenin resistance Rth, maximum power is transferred to a load RL when:",
    options: ["RL = 0", "RL = Rth / 2", "RL = Rth", "RL = 2 Rth"],
    correct: 2,
    explanation:
      "For a purely resistive DC network, maximum power Pmax = Vth² / (4Rth) occurs when RL = Rth.",
  },
  {
    id: "ee-em-2",
    stream: "Electrical Engineering",
    topic: "Electrical Machines",
    difficulty: "Medium",
    question:
      "A 4-pole, 50 Hz, 3-phase induction motor runs at 1440 rpm. What is its percentage slip?",
    options: ["2%", "4%", "5%", "6%"],
    correct: 1,
    explanation:
      "Synchronous speed Ns = 120f / P = (120 × 50) / 4 = 1500 rpm. Slip s = (1500 − 1440) / 1500 = 60 / 1500 = 0.04 = 4%.",
  },
  {
    id: "ee-ps-2",
    stream: "Electrical Engineering",
    topic: "Power Systems",
    difficulty: "Hard",
    question:
      "Which symmetrical component of current is absent in a balanced 3-phase system?",
    options: [
      "Positive sequence",
      "Negative and zero sequences",
      "Only zero sequence",
      "All three are always present",
    ],
    correct: 1,
    explanation:
      "In a balanced 3-phase system, only the positive-sequence component exists; negative and zero-sequence components are zero.",
  },
  {
    id: "ee-cs-2",
    stream: "Electrical Engineering",
    topic: "Control Systems",
    difficulty: "Easy",
    question:
      "In a Bode plot, a single real pole at ω = ωc contributes a high-frequency magnitude slope of:",
    options: ["+20 dB/decade", "−20 dB/decade", "−40 dB/decade", "0 dB/decade"],
    correct: 1,
    explanation:
      "Each simple pole introduces a −20 dB/decade slope beyond its corner frequency ωc and a −90° total phase shift.",
  },
  {
    id: "ee-pe-2",
    stream: "Electrical Engineering",
    topic: "Power Electronics",
    difficulty: "Easy",
    question:
      "In an ideal DC-DC buck (step-down) converter operating in continuous conduction mode (CCM) with duty ratio D = 0.4 and Vin = 20 V, what is the average output voltage Vo?",
    options: ["5 V", "8 V", "12 V", "50 V"],
    correct: 1,
    explanation:
      "For an ideal buck converter in CCM, Vo = D · Vin = 0.4 × 20 V = 8 V.",
  },
  {
    id: "ee-ae-2",
    stream: "Electrical Engineering",
    topic: "Analog Electronics",
    difficulty: "Easy",
    question:
      "What is the Common-Mode Rejection Ratio (CMRR) of an ideal differential amplifier?",
    options: ["0", "1", "100", "Infinity"],
    correct: 3,
    explanation:
      "CMRR = |Ad / Acm|. An ideal op-amp has zero common-mode gain (Acm = 0), so CMRR = ∞.",
  },
  {
    id: "ee-de-2",
    stream: "Electrical Engineering",
    topic: "Digital Electronics",
    difficulty: "Easy",
    question:
      "By De Morgan's theorem, the Boolean complement (A + B)' is equivalent to:",
    options: ["A' + B'", "A' · B'", "A · B", "(A · B)'"],
    correct: 1,
    explanation:
      "De Morgan's law states that the complement of a sum equals the product of the complements: (A + B)' = A' · B'.",
  },
  {
    id: "ee-meas-2",
    stream: "Electrical Engineering",
    topic: "Measurements",
    difficulty: "Medium",
    question:
      "Which method is commonly used to measure very low resistance (less than 1 Ω) accurately by eliminating lead and contact resistance?",
    options: [
      "Megger",
      "Kelvin's double bridge",
      "Schering bridge",
      "Wien bridge",
    ],
    correct: 1,
    explanation:
      "Kelvin's double bridge is specifically designed to measure low resistances (< 1 Ω) accurately by cancelling lead and contact errors.",
  },
  {
    id: "ee-ss-2",
    stream: "Electrical Engineering",
    topic: "Signals & Systems",
    difficulty: "Medium",
    question:
      "The convolution of any continuous-time signal x(t) with the shifted Dirac delta δ(t − t0) equals:",
    options: ["x(t)", "x(t + t0)", "x(t − t0)", "δ(t)"],
    correct: 2,
    explanation:
      "By the sifting property of convolution, x(t) * δ(t − t0) = x(t − t0).",
  },
];
