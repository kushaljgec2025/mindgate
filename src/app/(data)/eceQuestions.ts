import type { Question } from "@/lib/question-types";

/**
 * Curated GATE Electronics & Communication Engineering (ECE) question bank.
 * Covers all 10 ECE topics from staticData.tsx.
 * Visual questions include pre-built dark-theme inline SVG diagrams;
 * text/math questions support on-demand AI diagram generation.
 */
export const eceGateQuestions: Question[] = [
  {
    id: "ece-ac-1",
    stream: "Electronics & Communication",
    topic: "Analog Circuits",
    difficulty: "Easy",
    question:
      "For the ideal inverting operational amplifier circuit shown below (R1 = 10 kΩ, Rf = 50 kΩ), what is the closed-loop voltage gain (Vout / Vin)?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Inverting operational amplifier circuit with R1 and Rf">
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- Input line and R1 -->
    <text x="28" y="105" fill="#f8fafc" stroke="none" font-size="14" font-family="sans-serif" font-weight="600">Vin</text>
    <line x1="58" y1="100" x2="115" y2="100"/>
    <polyline points="115,100 123,88 135,112 147,88 159,112 171,88 179,100" stroke="#f59e0b"/>
    <text x="147" y="76" fill="#f59e0b" stroke="none" font-size="12" font-family="sans-serif" text-anchor="middle">R1 = 10 kΩ</text>
    <line x1="179" y1="100" x2="265" y2="100"/>
    <!-- Feedback branch -->
    <circle cx="215" cy="100" r="3.5" fill="#f59e0b" stroke="#f59e0b"/>
    <line x1="215" y1="100" x2="215" y2="42"/>
    <line x1="215" y1="42" x2="290" y2="42"/>
    <polyline points="290,42 298,30 310,54 322,30 334,54 346,30 354,42" stroke="#f59e0b"/>
    <text x="322" y="22" fill="#f59e0b" stroke="none" font-size="12" font-family="sans-serif" text-anchor="middle">Rf = 50 kΩ</text>
    <line x1="354" y1="42" x2="455" y2="42"/>
    <line x1="455" y1="42" x2="455" y2="120"/>
    <!-- Op-Amp triangle -->
    <polygon points="265,72 265,168 385,120" fill="#1f2937" stroke="#60a5fa" stroke-width="2.5"/>
    <text x="278" y="106" fill="#f8fafc" stroke="none" font-size="18" font-family="sans-serif">−</text>
    <text x="278" y="146" fill="#f8fafc" stroke="none" font-size="16" font-family="sans-serif">+</text>
    <!-- Non-inverting to GND -->
    <line x1="265" y1="140" x2="225" y2="140"/>
    <line x1="225" y1="140" x2="225" y2="178"/>
    <line x1="210" y1="178" x2="240" y2="178"/>
    <line x1="215" y1="185" x2="235" y2="185"/>
    <line x1="220" y1="192" x2="230" y2="192"/>
    <!-- Output -->
    <line x1="385" y1="120" x2="520" y2="120"/>
    <circle cx="455" cy="120" r="3.5" fill="#f59e0b" stroke="#f59e0b"/>
    <text x="530" y="125" fill="#f59e0b" stroke="none" font-size="15" font-family="sans-serif" font-weight="700">Vout</text>
  </g>
</svg>`,
    options: ["+5", "−5", "+6", "−0.2"],
    correct: 1,
    explanation:
      "For an ideal inverting op-amp, Vout / Vin = −Rf / R1 = −50 kΩ / 10 kΩ = −5.",
  },
  {
    id: "ece-cs-1",
    stream: "Electronics & Communication",
    topic: "Control Systems",
    difficulty: "Medium",
    question:
      "For the negative unity-feedback control system shown below with G(s) = 10 / (s + 2), what is the closed-loop transfer function C(s)/R(s)?",
    diagramSvg: `<svg viewBox="0 0 600 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Negative unity feedback control block diagram">
  <defs>
    <marker id="ece-cs-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#e5e7eb"/>
    </marker>
  </defs>
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none">
    <line x1="40" y1="80" x2="128" y2="80" marker-end="url(#ece-cs-arr)"/>
    <circle cx="150" cy="80" r="20" fill="#1f2937" stroke="#60a5fa"/>
    <line x1="170" y1="80" x2="245" y2="80" marker-end="url(#ece-cs-arr)"/>
    <rect x="247" y="48" width="160" height="64" rx="8" fill="#1f2937" stroke="#f59e0b"/>
    <line x1="407" y1="80" x2="528" y2="80" marker-end="url(#ece-cs-arr)"/>
    <!-- Unity feedback -->
    <circle cx="465" cy="80" r="3.5" fill="#f59e0b" stroke="#f59e0b"/>
    <line x1="465" y1="80" x2="465" y2="155"/>
    <line x1="465" y1="155" x2="150" y2="155"/>
    <line x1="150" y1="155" x2="150" y2="102" marker-end="url(#ece-cs-arr)"/>
  </g>
  <g font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">
    <text x="68" y="68" fill="#f8fafc">R(s)</text>
    <text x="150" y="85" fill="#f8fafc">Σ</text>
    <text x="122" y="70" fill="#93c5fd" font-size="13">+</text>
    <text x="166" y="114" fill="#f59e0b" font-size="15">−</text>
    <text x="327" y="85" fill="#f8fafc">G(s) = 10 / (s + 2)</text>
    <text x="505" y="68" fill="#f59e0b">C(s)</text>
    <text x="310" y="174" fill="#93c5fd" font-size="12">H(s) = 1 (Unity Feedback)</text>
  </g>
</svg>`,
    options: ["10 / (s + 12)", "10 / (s + 2)", "(s + 2) / (s + 12)", "10 / (s − 8)"],
    correct: 0,
    explanation:
      "C(s)/R(s) = G(s) / (1 + G(s)H(s)) = [10/(s+2)] / [1 + 10/(s+2)] = 10 / (s + 12).",
  },
  {
    id: "ece-net-1",
    stream: "Electronics & Communication",
    topic: "Networks",
    difficulty: "Easy",
    question:
      "In the resistor network shown below, what is the equivalent resistance Rab between terminals A and B?",
    diagramSvg: `<svg viewBox="0 0 600 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Series-parallel resistor network with 6 ohm parallel 6 ohm in series with 3 ohm">
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- Terminal A -->
    <circle cx="55" cy="100" r="5" fill="#f59e0b" stroke="#f59e0b"/>
    <text x="35" y="105" fill="#f8fafc" stroke="none" font-size="15" font-family="sans-serif" font-weight="700">A</text>
    <line x1="60" y1="100" x2="110" y2="100"/>
    <!-- Series 3 ohm -->
    <polyline points="110,100 120,86 132,114 144,86 156,114 168,86 178,100" stroke="#f59e0b"/>
    <text x="144" y="72" fill="#f59e0b" stroke="none" font-size="13" font-family="sans-serif" text-anchor="middle">3 Ω</text>
    <line x1="178" y1="100" x2="245" y2="100"/>
    <!-- Parallel branches -->
    <line x1="245" y1="100" x2="245" y2="55"/>
    <line x1="245" y1="100" x2="245" y2="145"/>
    <line x1="245" y1="55" x2="315" y2="55"/>
    <polyline points="315,55 325,42 337,68 349,42 361,68 373,42 383,55" stroke="#60a5fa"/>
    <text x="349" y="34" fill="#93c5fd" stroke="none" font-size="13" font-family="sans-serif" text-anchor="middle">6 Ω</text>
    <line x1="383" y1="55" x2="455" y2="55"/>
    <line x1="245" y1="145" x2="315" y2="145"/>
    <polyline points="315,145 325,132 337,158 349,132 361,158 373,132 383,145" stroke="#60a5fa"/>
    <text x="349" y="176" fill="#93c5fd" stroke="none" font-size="13" font-family="sans-serif" text-anchor="middle">6 Ω</text>
    <line x1="383" y1="145" x2="455" y2="145"/>
    <line x1="455" y1="55" x2="455" y2="145"/>
    <line x1="455" y1="100" x2="535" y2="100"/>
    <!-- Terminal B -->
    <circle cx="540" cy="100" r="5" fill="#f59e0b" stroke="#f59e0b"/>
    <text x="558" y="105" fill="#f8fafc" stroke="none" font-size="15" font-family="sans-serif" font-weight="700">B</text>
  </g>
</svg>`,
    options: ["3 Ω", "6 Ω", "9 Ω", "15 Ω"],
    correct: 1,
    explanation:
      "The two 6 Ω resistors in parallel give (6 × 6)/(6 + 6) = 3 Ω. Adding the series 3 Ω resistor yields Rab = 3 + 3 = 6 Ω.",
  },
  {
    id: "ece-dc-1",
    stream: "Electronics & Communication",
    topic: "Digital Circuits",
    difficulty: "Easy",
    question:
      "Identify the logic gate symbol shown below and determine its output Y when A = 1 and B = 1.",
    diagramSvg: `<svg viewBox="0 0 600 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="NAND logic gate with inputs A and B and output Y">
  <g stroke="#e5e7eb" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <line x1="120" y1="65" x2="240" y2="65"/>
    <line x1="120" y1="115" x2="240" y2="115"/>
    <path d="M240,42 L300,42 A48,48 0 0,1 300,138 L240,138 Z" fill="#1f2937" stroke="#60a5fa"/>
    <circle cx="360" cy="90" r="11" fill="#111827" stroke="#f59e0b"/>
    <line x1="371" y1="90" x2="480" y2="90"/>
  </g>
  <g font-family="sans-serif" font-size="17" font-weight="700">
    <text x="90" y="70" fill="#f8fafc">A</text>
    <text x="90" y="120" fill="#f8fafc">B</text>
    <text x="494" y="95" fill="#f59e0b">Y</text>
  </g>
</svg>`,
    options: ["AND gate, Y = 1", "NAND gate, Y = 0", "NOR gate, Y = 0", "XOR gate, Y = 0"],
    correct: 1,
    explanation:
      "The symbol is an AND gate with an inversion bubble — a NAND gate. For A = 1 and B = 1, Y = (1·1)' = 0.",
  },
  {
    id: "ece-ss-1",
    stream: "Electronics & Communication",
    topic: "Signals & Systems",
    difficulty: "Medium",
    question:
      "A continuous-time signal x(t) has a maximum frequency component of 4 kHz. What is its Nyquist sampling rate?",
    options: ["2 kHz", "4 kHz", "8 kHz", "16 kHz"],
    correct: 2,
    explanation:
      "By the Nyquist-Shannon sampling theorem, fs ≥ 2·fmax = 2 × 4 kHz = 8 kHz.",
  },
  {
    id: "ece-comm-1",
    stream: "Electronics & Communication",
    topic: "Communications",
    difficulty: "Medium",
    question:
      "In an amplitude modulated (AM-DSB-FC) wave with modulation index μ = 1, what fraction of total transmitted power is in the carrier?",
    options: ["25%", "50%", "66.7%", "75%"],
    correct: 2,
    explanation:
      "Pt = Pc(1 + μ²/2). For μ = 1, Pt = 1.5·Pc, so Pc / Pt = 1 / 1.5 = 2/3 ≈ 66.7%.",
  },
  {
    id: "ece-em-1",
    stream: "Electronics & Communication",
    topic: "Electromagnetics",
    difficulty: "Easy",
    question:
      "What is the intrinsic impedance (η₀) of free space for a uniform plane electromagnetic wave?",
    options: ["50 Ω", "75 Ω", "120π Ω (≈ 377 Ω)", "300 Ω"],
    correct: 2,
    explanation:
      "In free space, η₀ = √(μ₀ / ε₀) ≈ 120π Ω ≈ 377 Ω.",
  },
  {
    id: "ece-ed-1",
    stream: "Electronics & Communication",
    topic: "Electronic Devices",
    difficulty: "Easy",
    question:
      "For a Silicon p-n junction diode at room temperature (300 K), what is the approximate forward cut-in (knee) voltage?",
    options: ["0.2 V", "0.3 V", "0.7 V", "1.4 V"],
    correct: 2,
    explanation:
      "Silicon has a bandgap of ~1.1 eV and a typical forward cut-in voltage of approximately 0.7 V (versus ~0.3 V for Germanium).",
  },
  {
    id: "ece-vlsi-1",
    stream: "Electronics & Communication",
    topic: "VLSI",
    difficulty: "Medium",
    question:
      "In static CMOS logic, how is the pull-up network (PUN) constructed relative to the pull-down network (PDN)?",
    options: [
      "Identical topology using NMOS",
      "Dual topology using PMOS",
      "Identical topology using BJTs",
      "Series resistors only",
    ],
    correct: 1,
    explanation:
      "CMOS uses a dual pull-up network of PMOS transistors (series ↔ parallel relative to the NMOS pull-down network) to minimize static power.",
  },
  {
    id: "ece-math-1",
    stream: "Electronics & Communication",
    topic: "Engineering Mathematics",
    difficulty: "Easy",
    question: "What is the Laplace transform of the unit step function u(t)?",
    options: ["1", "1 / s", "1 / s²", "s"],
    correct: 1,
    explanation:
      "L{u(t)} = ∫₀^∞ e^(−st) dt = 1/s for Re(s) > 0.",
  },
  {
    id: "ece-ac-2",
    stream: "Electronics & Communication",
    topic: "Analog Circuits",
    difficulty: "Medium",
    question:
      "In a BJT common-emitter amplifier, which parameter represents the DC current gain β?",
    options: ["Ic / Ie", "Ic / Ib", "Ie / Ib", "Ib / Ic"],
    correct: 1,
    explanation:
      "The common-emitter current gain is β = Ic / Ib, related to α = Ic / Ie by β = α / (1 − α).",
  },
  {
    id: "ece-dc-2",
    stream: "Electronics & Communication",
    topic: "Digital Circuits",
    difficulty: "Medium",
    question:
      "How many flip-flops are minimally required to design a MOD-10 (decade) ripple counter?",
    options: ["2", "3", "4", "5"],
    correct: 2,
    explanation:
      "Number of flip-flops n satisfies 2^n ≥ 10, so n = 4 (since 2^3 = 8 < 10 and 2^4 = 16 ≥ 10).",
  },
  {
    id: "ece-ss-2",
    stream: "Electronics & Communication",
    topic: "Signals & Systems",
    difficulty: "Hard",
    question:
      "A causal LTI system is BIBO stable if and only if all poles of its Laplace transfer function H(s) lie in which region?",
    options: [
      "Right half of the s-plane",
      "Strictly left half of the s-plane",
      "On the imaginary axis",
      "Outside the unit circle",
    ],
    correct: 1,
    explanation:
      "For a causal continuous-time LTI system, BIBO stability requires every pole to have a strictly negative real part (open left-half s-plane).",
  },
  {
    id: "ece-comm-2",
    stream: "Electronics & Communication",
    topic: "Communications",
    difficulty: "Medium",
    question:
      "According to Shannon's channel capacity theorem, C = B log₂(1 + SNR). If SNR = 15 and bandwidth B = 4 kHz, what is C?",
    options: ["4 kbps", "8 kbps", "16 kbps", "32 kbps"],
    correct: 2,
    explanation:
      "C = 4 kHz × log₂(1 + 15) = 4 × log₂(16) = 4 × 4 = 16 kbps.",
  },
  {
    id: "ece-net-2",
    stream: "Electronics & Communication",
    topic: "Networks",
    difficulty: "Easy",
    question:
      "In a series RLC circuit at resonance, the total impedance Z is equal to:",
    options: ["R", "ωL", "1 / (ωC)", "√(R² + (ωL)²)"],
    correct: 0,
    explanation:
      "At resonance, inductive reactance XL equals capacitive reactance XC, so they cancel and total impedance Z = R (minimum).",
  },
  {
    id: "ece-ed-2",
    stream: "Electronics & Communication",
    topic: "Electronic Devices",
    difficulty: "Medium",
    question:
      "For an ideal n-channel MOSFET operating in the saturation region, the drain current ID is primarily proportional to:",
    options: ["VDS", "(VGS − Vt)", "(VGS − Vt)²", "√(VGS − Vt)"],
    correct: 2,
    explanation:
      "In saturation (neglecting channel-length modulation), ID = (1/2) μn Cox (W/L) (VGS − Vt)².",
  },
  {
    id: "ece-cs-2",
    stream: "Electronics & Communication",
    topic: "Control Systems",
    difficulty: "Easy",
    question:
      "In the Routh-Hurwitz stability criterion, the number of poles in the right-half s-plane equals:",
    options: [
      "The total degree of the characteristic polynomial",
      "The number of sign changes in the first column of the Routh array",
      "The number of zeros in the last row",
      "Half the number of coefficients",
    ],
    correct: 1,
    explanation:
      "Each sign change in the first column of the Routh table corresponds to one root (pole) in the open right-half s-plane.",
  },
  {
    id: "ece-em-2",
    stream: "Electronics & Communication",
    topic: "Electromagnetics",
    difficulty: "Medium",
    question:
      "For a lossless transmission line with characteristic impedance Z0 = 50 Ω terminated in a load ZL = 100 Ω, what is the voltage reflection coefficient ΓL?",
    options: ["−1/3", "0", "+1/3", "+1/2"],
    correct: 2,
    explanation:
      "ΓL = (ZL − Z0) / (ZL + Z0) = (100 − 50) / (100 + 50) = 50 / 150 = +1/3.",
  },
  {
    id: "ece-vlsi-2",
    stream: "Electronics & Communication",
    topic: "VLSI",
    difficulty: "Easy",
    question:
      "Which of the following is the primary cause of dynamic power dissipation in a CMOS digital gate?",
    options: [
      "Subthreshold leakage current",
      "Charging and discharging of load capacitance (α C V² f)",
      "Reverse-biased diode breakdown",
      "Gate oxide tunneling only",
    ],
    correct: 1,
    explanation:
      "Dynamic switching power is given by Pdyn = α · CL · VDD² · f due to repeated charging and discharging of load capacitances.",
  },
  {
    id: "ece-math-2",
    stream: "Electronics & Communication",
    topic: "Engineering Mathematics",
    difficulty: "Medium",
    question:
      "For a complex analytic function f(z), the Cauchy-Riemann equations relate partial derivatives of u(x,y) and v(x,y) as:",
    options: [
      "∂u/∂x = ∂v/∂y and ∂u/∂y = −∂v/∂x",
      "∂u/∂x = −∂v/∂y and ∂u/∂y = ∂v/∂x",
      "∂u/∂x = ∂u/∂y and ∂v/∂x = ∂v/∂y",
      "∂u/∂x = 0 and ∂v/∂y = 0",
    ],
    correct: 0,
    explanation:
      "For f(z) = u(x,y) + jv(x,y) to be analytic, u and v must satisfy ∂u/∂x = ∂v/∂y and ∂u/∂y = −∂v/∂x.",
  },
];
