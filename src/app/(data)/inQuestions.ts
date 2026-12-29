import type { Question } from "@/lib/question-types";

/**
 * Curated GATE Instrumentation Engineering (IN) question bank.
 * Covers all 10 IN topics from staticData.tsx.
 */
export const inGateQuestions: Question[] = [
  {
    id: "in-meas-1",
    stream: "Instrumentation Engineering",
    topic: "Measurements",
    difficulty: "Easy",
    question:
      "In the balanced DC Wheatstone bridge shown below (R1 = 100 Ω, R2 = 200 Ω, R3 = 300 Ω), what is the unknown resistance Rx at balance (galvanometer current Ig = 0)?",
    diagramSvg: `<svg viewBox="0 0 600 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Balanced DC Wheatstone bridge with R1=100, R2=200, R3=300, and unknown Rx">
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none">
    <!-- Diamond bridge -->
    <line x1="300" y1="30" x2="155" y2="120"/>
    <line x1="300" y1="30" x2="445" y2="120"/>
    <line x1="155" y1="120" x2="300" y2="210"/>
    <line x1="445" y1="120" x2="300" y2="210"/>
    <!-- Galvanometer -->
    <line x1="155" y1="120" x2="274" y2="120" stroke="#60a5fa"/>
    <line x1="326" y1="120" x2="445" y2="120" stroke="#60a5fa"/>
    <circle cx="300" cy="120" r="24" fill="#1f2937" stroke="#60a5fa" stroke-width="2.5"/>
  </g>
  <g font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">
    <text x="300" y="125" fill="#93c5fd">G</text>
    <text x="300" y="20" fill="#f8fafc">+</text>
    <text x="300" y="228" fill="#f8fafc">−</text>
    <text x="200" y="64" fill="#f59e0b">R1 = 100 Ω</text>
    <text x="400" y="64" fill="#f59e0b">R2 = 200 Ω</text>
    <text x="200" y="182" fill="#93c5fd">R3 = 300 Ω</text>
    <text x="400" y="182" fill="#f59e0b">Rx = ?</text>
  </g>
</svg>`,
    options: ["150 Ω", "300 Ω", "600 Ω", "900 Ω"],
    correct: 2,
    explanation:
      "At balance, R1 × Rx = R2 × R3 → 100 × Rx = 200 × 300 → Rx = 60,000 / 100 = 600 Ω.",
  },
  {
    id: "in-ec-1",
    stream: "Instrumentation Engineering",
    topic: "Electrical Circuits",
    difficulty: "Easy",
    question:
      "For the series RC circuit shown below (R = 1 kΩ, C = 100 μF), what is the time constant τ?",
    diagramSvg: `<svg viewBox="0 0 600 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Series RC circuit with R=1 kilohm and C=100 microfarad">
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <line x1="90" y1="80" x2="180" y2="80"/>
    <polyline points="180,80 190,66 202,94 214,66 226,94 238,66 248,80" stroke="#f59e0b"/>
    <line x1="248" y1="80" x2="365" y2="80"/>
    <!-- Capacitor plates -->
    <line x1="365" y1="50" x2="365" y2="110" stroke="#60a5fa" stroke-width="3.2"/>
    <line x1="382" y1="50" x2="382" y2="110" stroke="#60a5fa" stroke-width="3.2"/>
    <line x1="382" y1="80" x2="490" y2="80"/>
    <!-- Bottom return -->
    <line x1="90" y1="80" x2="90" y2="140"/>
    <line x1="490" y1="80" x2="490" y2="140"/>
    <line x1="90" y1="140" x2="490" y2="140"/>
  </g>
  <g font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">
    <text x="214" y="48" fill="#f59e0b">R = 1 kΩ</text>
    <text x="373" y="38" fill="#93c5fd">C = 100 μF</text>
    <text x="290" y="164" fill="#cbd5e1">Time constant τ = R × C</text>
  </g>
</svg>`,
    options: ["0.01 s", "0.1 s", "1.0 s", "10 s"],
    correct: 1,
    explanation: "τ = R × C = (1 × 10³ Ω) × (100 × 10⁻⁶ F) = 0.1 s (100 ms).",
  },
  {
    id: "in-tsc-1",
    stream: "Instrumentation Engineering",
    topic: "Transducers and Signal Conditioning",
    difficulty: "Medium",
    question:
      "In the Linear Variable Differential Transformer (LVDT) shown below, what is the differential output voltage (V1 − V2) when the soft iron core is at the exact null (center) position?",
    diagramSvg: `<svg viewBox="0 0 600 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="LVDT with primary coil P, secondary coils S1 and S2, and centered soft iron core">
  <g stroke="#e5e7eb" stroke-width="2" fill="none">
    <!-- Secondary S1 -->
    <rect x="95" y="45" width="90" height="45" rx="6" fill="#1f2937" stroke="#60a5fa"/>
    <!-- Primary P -->
    <rect x="245" y="45" width="110" height="45" rx="6" fill="#1f2937" stroke="#f59e0b"/>
    <!-- Secondary S2 -->
    <rect x="415" y="45" width="90" height="45" rx="6" fill="#1f2937" stroke="#60a5fa"/>
    <!-- Centered movable core -->
    <rect x="195" y="122" width="210" height="28" rx="4" fill="#475569" stroke="#e5e7eb" stroke-width="2.2"/>
  </g>
  <g font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">
    <text x="140" y="72" fill="#93c5fd">S1 (V1)</text>
    <text x="300" y="72" fill="#f59e0b">Primary (Vin)</text>
    <text x="460" y="72" fill="#93c5fd">S2 (V2)</text>
    <text x="300" y="141" fill="#f8fafc">Soft Iron Core (Center)</text>
    <text x="300" y="182" fill="#cbd5e1">Vout = V1 − V2 (Ideal Null)</text>
  </g>
</svg>`,
    options: ["Maximum positive", "Maximum negative", "Zero (ideally)", "Equal to Vin"],
    correct: 2,
    explanation:
      "At the exact null position, the magnetic flux coupled to both identical secondary windings S1 and S2 is equal, so V1 = V2 and ideally Vout = V1 − V2 = 0.",
  },
  {
    id: "in-ae-1",
    stream: "Instrumentation Engineering",
    topic: "Analog Electronics",
    difficulty: "Easy",
    question:
      "In the ideal non-inverting amplifier shown below (R1 = 10 kΩ, Rf = 40 kΩ), what is the closed-loop voltage gain?",
    diagramSvg: `<svg viewBox="0 0 600 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Non-inverting operational amplifier circuit with R1=10k and Rf=40k">
  <g stroke="#e5e7eb" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- Vin to + terminal -->
    <line x1="80" y1="138" x2="255" y2="138"/>
    <text x="52" y="143" fill="#93c5fd" stroke="none" font-size="14" font-family="sans-serif" font-weight="700">Vin</text>
    <!-- Op-Amp -->
    <polygon points="255,70 255,165 375,117" fill="#1f2937" stroke="#60a5fa" stroke-width="2.5"/>
    <text x="268" y="102" fill="#f8fafc" stroke="none" font-size="18" font-family="sans-serif">−</text>
    <text x="268" y="143" fill="#f8fafc" stroke="none" font-size="16" font-family="sans-serif">+</text>
    <!-- Inverting node -->
    <line x1="255" y1="96" x2="180" y2="96"/>
    <!-- R1 to GND -->
    <line x1="180" y1="96" x2="180" y2="122"/>
    <polyline points="180,122 170,130 190,140 170,150 190,160 180,168" stroke="#f59e0b"/>
    <text x="132" y="150" fill="#f59e0b" stroke="none" font-size="12" font-family="sans-serif" text-anchor="middle">R1=10k</text>
    <line x1="180" y1="168" x2="180" y2="186"/>
    <line x1="166" y1="186" x2="194" y2="186"/>
    <!-- Rf feedback -->
    <circle cx="180" cy="96" r="3.5" fill="#f59e0b" stroke="#f59e0b"/>
    <line x1="180" y1="96" x2="180" y2="40"/>
    <line x1="180" y1="40" x2="290" y2="40"/>
    <polyline points="290,40 298,28 310,52 322,28 334,52 346,28 354,40" stroke="#f59e0b"/>
    <text x="322" y="20" fill="#f59e0b" stroke="none" font-size="12" font-family="sans-serif" text-anchor="middle">Rf = 40 kΩ</text>
    <line x1="354" y1="40" x2="450" y2="40"/>
    <line x1="450" y1="40" x2="450" y2="117"/>
    <!-- Output -->
    <line x1="375" y1="117" x2="515" y2="117"/>
    <circle cx="450" cy="117" r="3.5" fill="#f59e0b" stroke="#f59e0b"/>
    <text x="528" y="122" fill="#f59e0b" stroke="none" font-size="15" font-family="sans-serif" font-weight="700">Vout</text>
  </g>
</svg>`,
    options: ["4", "−4", "5", "−5"],
    correct: 2,
    explanation:
      "For an ideal non-inverting amplifier, Av = 1 + (Rf / R1) = 1 + (40 / 10) = 5.",
  },
  {
    id: "in-sens-1",
    stream: "Instrumentation Engineering",
    topic: "Sensors and Industrial Instrumentation",
    difficulty: "Easy",
    question:
      "Which principle does a thermocouple rely on to generate a voltage proportional to temperature difference?",
    options: ["Hall effect", "Seebeck effect", "Piezoelectric effect", "Photoelectric effect"],
    correct: 1,
    explanation:
      "A thermocouple works on the Seebeck effect, producing an EMF proportional to the temperature difference between its hot and reference junctions.",
  },
  {
    id: "in-sens-2",
    stream: "Instrumentation Engineering",
    topic: "Sensors and Industrial Instrumentation",
    difficulty: "Medium",
    question:
      "For a metallic resistance strain gauge with gauge factor GF ≈ 2, if axial strain ε = 500 × 10⁻⁶, what is the fractional change in resistance (ΔR / R)?",
    options: ["0.0005", "0.001", "0.002", "0.01"],
    correct: 1,
    explanation:
      "GF = (ΔR/R) / ε → ΔR/R = GF × ε = 2 × 500 × 10⁻⁶ = 1000 × 10⁻⁶ = 0.001 (0.1%).",
  },
  {
    id: "in-coi-1",
    stream: "Instrumentation Engineering",
    topic: "Communication and Optical Instrumentation",
    difficulty: "Easy",
    question:
      "Optical fibers guide light through the core over long distances using which physical phenomenon?",
    options: ["Diffraction", "Polarization", "Total internal reflection", "Interference"],
    correct: 2,
    explanation:
      "Optical fibers have a higher-refractive-index core surrounded by lower-index cladding, guiding light via total internal reflection.",
  },
  {
    id: "in-cs-1",
    stream: "Instrumentation Engineering",
    topic: "Control Systems",
    difficulty: "Medium",
    question:
      "Adding a proportional-integral (PI) controller to a Type-0 unity feedback system increases the system type by 1 and therefore:",
    options: [
      "Eliminates steady-state error for a unit step input",
      "Always makes the system unstable",
      "Doubles the overshoot to infinity",
      "Removes the integrator from the loop",
    ],
    correct: 0,
    explanation:
      "The integral term introduces a pole at s = 0, converting a Type-0 system into Type-1 and driving steady-state step error to zero.",
  },
  {
    id: "in-de-1",
    stream: "Instrumentation Engineering",
    topic: "Digital Electronics",
    difficulty: "Easy",
    question:
      "What is the resolution (step size) of an 8-bit DAC with a full-scale reference voltage of 5.12 V?",
    options: ["10 mV", "20 mV", "40 mV", "80 mV"],
    correct: 1,
    explanation:
      "With 2^8 = 256 discrete levels, step size = Vref / 2^n = 5.12 V / 256 = 0.02 V = 20 mV.",
  },
  {
    id: "in-ss-1",
    stream: "Instrumentation Engineering",
    topic: "Signals and Systems",
    difficulty: "Medium",
    question:
      "What is the fundamental period of the discrete-time sinusoid x[n] = cos(πn / 4)?",
    options: ["2", "4", "8", "16"],
    correct: 2,
    explanation:
      "Fundamental period N satisfies (π/4)·N = 2πk → N = 8k. The smallest positive integer is N = 8.",
  },
  {
    id: "in-math-1",
    stream: "Instrumentation Engineering",
    topic: "Engineering Mathematics",
    difficulty: "Easy",
    question: "What is the derivative of f(x) = e^(3x) with respect to x?",
    options: ["e^(3x)", "3·e^(3x)", "3·x·e^(3x)", "(1/3)·e^(3x)"],
    correct: 1,
    explanation: "By the chain rule, d/dx [e^(3x)] = 3·e^(3x).",
  },
  {
    id: "in-meas-2",
    stream: "Instrumentation Engineering",
    topic: "Measurements",
    difficulty: "Medium",
    question:
      "Which AC bridge is specifically designed to measure an unknown inductance with a low quality factor (Q < 10)?",
    options: [
      "Schering bridge",
      "Maxwell's inductance-capacitance bridge",
      "Hay bridge",
      "Wien bridge",
    ],
    correct: 1,
    explanation:
      "Maxwell's bridge works best for medium-Q inductors (1 < Q < 10), while Hay's bridge is preferred for high-Q inductors (Q > 10).",
  },
  {
    id: "in-tsc-2",
    stream: "Instrumentation Engineering",
    topic: "Transducers and Signal Conditioning",
    difficulty: "Easy",
    question:
      "Why is a standard 4–20 mA current loop preferred over a 0–5 V voltage signal in industrial instrumentation?",
    options: [
      "Current signals cannot travel through copper wires",
      "4 mA live-zero detects broken wires and resists voltage-drop/noise",
      "Voltage signals always require fiber optics",
      "4–20 mA uses AC instead of DC",
    ],
    correct: 1,
    explanation:
      "A 4–20 mA loop is immune to line-resistance voltage drop and distinguishes a true zero reading (4 mA) from a broken wire fault (0 mA).",
  },
  {
    id: "in-coi-2",
    stream: "Instrumentation Engineering",
    topic: "Communication and Optical Instrumentation",
    difficulty: "Medium",
    question:
      "For an optical fiber with core refractive index n1 = 1.50 and cladding index n2 = 1.48, what is its numerical aperture (NA) approximately?",
    options: ["0.02", "0.14", "0.24", "0.50"],
    correct: 2,
    explanation:
      "NA = √(n1² − n2²) = √(2.25 − 2.1904) = √0.0596 ≈ 0.244.",
  },
  {
    id: "in-ec-2",
    stream: "Instrumentation Engineering",
    topic: "Electrical Circuits",
    difficulty: "Easy",
    question:
      "According to Kirchhoff's Current Law (KCL), the algebraic sum of currents meeting at any node in a lumped circuit is:",
    options: ["Positive", "Negative", "Zero", "Equal to node voltage"],
    correct: 2,
    explanation:
      "KCL expresses conservation of charge: the sum of currents entering a node equals the sum of currents leaving it.",
  },
  {
    id: "in-ae-2",
    stream: "Instrumentation Engineering",
    topic: "Analog Electronics",
    difficulty: "Medium",
    question:
      "Why is an instrumentation amplifier (3 op-amp topology) preferred for amplifying millivolt transducer bridge outputs?",
    options: [
      "Low input impedance and low CMRR",
      "Very high input impedance, high CMRR, and single-resistor gain adjustment",
      "It only works for high-voltage AC power lines",
      "It eliminates the need for power supplies",
    ],
    correct: 1,
    explanation:
      "Instrumentation amplifiers offer very high input impedance (preventing bridge loading), very high CMRR (rejecting common-mode noise), and easy gain tuning.",
  },
  {
    id: "in-de-2",
    stream: "Instrumentation Engineering",
    topic: "Digital Electronics",
    difficulty: "Easy",
    question:
      "Which type of analog-to-digital converter (ADC) offers the fastest conversion speed for high-frequency applications?",
    options: [
      "Dual-slope integrating ADC",
      "Successive Approximation Register (SAR) ADC",
      "Flash (parallel comparator) ADC",
      "Counter-type ramp ADC",
    ],
    correct: 2,
    explanation:
      "A Flash ADC uses 2^n − 1 parallel comparators to convert in a single clock cycle, making it the fastest ADC architecture.",
  },
  {
    id: "in-cs-2",
    stream: "Instrumentation Engineering",
    topic: "Control Systems",
    difficulty: "Easy",
    question:
      "Which controller action provides anticipation of future error based on its rate of change?",
    options: [
      "Proportional (P)",
      "Integral (I)",
      "Derivative (D)",
      "On-Off control",
    ],
    correct: 2,
    explanation:
      "Derivative control acts proportionally to de(t)/dt, adding damping and anticipating fast-changing errors.",
  },
  {
    id: "in-ss-2",
    stream: "Instrumentation Engineering",
    topic: "Signals and Systems",
    difficulty: "Easy",
    question:
      "The Fourier transform of a rectangular pulse in the time domain is what shape in the frequency domain?",
    options: ["Gaussian", "Sinc function", "Unit step", "Constant"],
    correct: 1,
    explanation:
      "A rectangular pulse of width T transforms to T · sinc(fT) in the frequency domain.",
  },
  {
    id: "in-math-2",
    stream: "Instrumentation Engineering",
    topic: "Engineering Mathematics",
    difficulty: "Easy",
    question:
      "For a square matrix A of size 3×3, if det(A) = 0, then A is called:",
    options: ["Orthogonal", "Singular (non-invertible)", "Identity", "Symmetric"],
    correct: 1,
    explanation:
      "A square matrix with zero determinant has no inverse and is called a singular matrix.",
  },
];
