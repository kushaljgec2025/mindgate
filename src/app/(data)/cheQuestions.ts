import type { Question } from "@/lib/question-types";

/**
 * Curated GATE Chemical Engineering (ChE) question bank.
 * Covers all 10 ChE topics from staticData.tsx.
 */
export const cheGateQuestions: Question[] = [
  {
    id: "che-ht-1",
    stream: "Chemical Engineering",
    topic: "Heat Transfer",
    difficulty: "Easy",
    question:
      "For steady 1D heat conduction through the composite plane wall shown below with thermal resistances R1 = 0.2 K/W and R2 = 0.3 K/W, and ΔT = 100 K, what is the heat transfer rate Q?",
    diagramSvg: `<svg viewBox="0 0 600 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Composite plane wall with two layers R1 and R2 and heat flux Q">
  <defs>
    <marker id="che-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>
    </marker>
  </defs>
  <!-- Wall layers -->
  <rect x="190" y="38" width="95" height="144" fill="#1e3a8a" fill-opacity="0.7" stroke="#e5e7eb" stroke-width="2.2"/>
  <rect x="285" y="38" width="125" height="144" fill="#374151" stroke="#e5e7eb" stroke-width="2.2"/>
  <!-- Heat arrow -->
  <line x1="90" y1="110" x2="178" y2="110" stroke="#f59e0b" stroke-width="3" marker-end="url(#che-arr)"/>
  <line x1="420" y1="110" x2="505" y2="110" stroke="#f59e0b" stroke-width="3" marker-end="url(#che-arr)"/>
  <g font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">
    <text x="128" y="96" fill="#f59e0b">Q (W)</text>
    <text x="237" y="106" fill="#f8fafc">Layer 1</text>
    <text x="237" y="126" fill="#93c5fd">R1 = 0.2 K/W</text>
    <text x="347" y="106" fill="#f8fafc">Layer 2</text>
    <text x="347" y="126" fill="#fcd34d">R2 = 0.3 K/W</text>
    <text x="165" y="205" fill="#f8fafc">T1 = 400 K</text>
    <text x="435" y="205" fill="#93c5fd">T3 = 300 K</text>
  </g>
</svg>`,
    options: ["50 W", "100 W", "200 W", "500 W"],
    correct: 2,
    explanation:
      "Resistances are in series: Rtotal = R1 + R2 = 0.2 + 0.3 = 0.5 K/W. Heat rate Q = ΔT / Rtotal = 100 / 0.5 = 200 W.",
  },
  {
    id: "che-pc-1",
    stream: "Chemical Engineering",
    topic: "Process Calculations",
    difficulty: "Easy",
    question:
      "In the steady-state mixer shown below (no chemical reaction), Stream 1 (100 kg/h, 20 wt% A) mixes with Stream 2 (100 kg/h, 60 wt% A). What is the mass fraction of A in the exit Stream 3?",
    diagramSvg: `<svg viewBox="0 0 600 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Steady state mixer with two inlet streams and one outlet stream">
  <defs>
    <marker id="che-m-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#60a5fa"/>
    </marker>
  </defs>
  <rect x="240" y="62" width="120" height="86" rx="10" fill="#1f2937" stroke="#f59e0b" stroke-width="2.6"/>
  <text x="300" y="110" fill="#f8fafc" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">MIXER</text>
  <!-- Inlet 1 -->
  <line x1="70" y1="84" x2="236" y2="84" stroke="#60a5fa" stroke-width="2.6" marker-end="url(#che-m-arr)"/>
  <text x="150" y="72" fill="#93c5fd" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle">100 kg/h, 20% A</text>
  <!-- Inlet 2 -->
  <line x1="70" y1="128" x2="236" y2="128" stroke="#60a5fa" stroke-width="2.6" marker-end="url(#che-m-arr)"/>
  <text x="150" y="150" fill="#93c5fd" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle">100 kg/h, 60% A</text>
  <!-- Outlet 3 -->
  <line x1="360" y1="105" x2="522" y2="105" stroke="#f59e0b" stroke-width="2.8" marker-end="url(#che-m-arr)"/>
  <text x="445" y="92" fill="#f59e0b" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle">200 kg/h, xA = ?</text>
</svg>`,
    options: ["0.30", "0.40", "0.50", "0.80"],
    correct: 1,
    explanation:
      "Component balance on A: 100(0.20) + 100(0.60) = 200·xA → 80 = 200·xA → xA = 0.40 (40 wt%).",
  },
  {
    id: "che-ipc-1",
    stream: "Chemical Engineering",
    topic: "Instrumentation and Process Control",
    difficulty: "Medium",
    question:
      "In the closed-loop feedback process control diagram shown below, which element compares the setpoint (SP) with the measured process variable (PV) to generate the error e(t)?",
    diagramSvg: `<svg viewBox="0 0 600 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Feedback process control loop with summing junction, controller, valve, process, and sensor">
  <defs>
    <marker id="che-c-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#e5e7eb"/>
    </marker>
  </defs>
  <g stroke="#e5e7eb" stroke-width="2" fill="none">
    <line x1="35" y1="74" x2="102" y2="74" marker-end="url(#che-c-arr)"/>
    <circle cx="122" cy="74" r="18" fill="#1f2937" stroke="#60a5fa"/>
    <line x1="140" y1="74" x2="195" y2="74" marker-end="url(#che-c-arr)"/>
    <rect x="197" y="48" width="110" height="52" rx="6" fill="#1f2937" stroke="#f59e0b"/>
    <line x1="307" y1="74" x2="358" y2="74" marker-end="url(#che-c-arr)"/>
    <rect x="360" y="48" width="120" height="52" rx="6" fill="#1f2937" stroke="#60a5fa"/>
    <line x1="480" y1="74" x2="555" y2="74" marker-end="url(#che-c-arr)"/>
    <!-- Feedback -->
    <circle cx="515" cy="74" r="3" fill="#f59e0b" stroke="#f59e0b"/>
    <line x1="515" y1="74" x2="515" y2="145"/>
    <line x1="515" y1="145" x2="375" y2="145" marker-end="url(#che-c-arr)"/>
    <rect x="260" y="122" width="112" height="44" rx="6" fill="#1f2937" stroke="#e5e7eb"/>
    <line x1="260" y1="145" x2="122" y2="145"/>
    <line x1="122" y1="145" x2="122" y2="94" marker-end="url(#che-c-arr)"/>
  </g>
  <g font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle">
    <text x="64" y="64" fill="#f8fafc">SP</text>
    <text x="122" y="79" fill="#f8fafc">Σ</text>
    <text x="168" y="64" fill="#f59e0b">e(t)</text>
    <text x="252" y="79" fill="#f8fafc">Controller</text>
    <text x="420" y="79" fill="#f8fafc">Process</text>
    <text x="540" y="64" fill="#f59e0b">PV</text>
    <text x="316" y="149" fill="#93c5fd">Sensor</text>
  </g>
</svg>`,
    options: ["Process block", "Final control element", "Comparator / summing junction", "Sensor"],
    correct: 2,
    explanation:
      "The comparator (summing junction Σ) computes the error signal e(t) = SP − PV and feeds it to the controller.",
  },
  {
    id: "che-cre-1",
    stream: "Chemical Engineering",
    topic: "Chemical Reaction Engineering",
    difficulty: "Medium",
    question:
      "For an ideal Plug Flow Reactor (PFR) versus a Continuous Stirred Tank Reactor (CSTR) of the same volume handling a positive-order isothermal reaction, which diagram represents a CSTR?",
    diagramSvg: `<svg viewBox="0 0 600 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Comparison of CSTR tank with stirrer and PFR long tube">
  <!-- CSTR (Left) -->
  <rect x="105" y="55" width="110" height="100" rx="8" fill="#1f2937" stroke="#f59e0b" stroke-width="2.5"/>
  <line x1="160" y1="32" x2="160" y2="128" stroke="#e5e7eb" stroke-width="2.4"/>
  <line x1="132" y1="128" x2="188" y2="128" stroke="#60a5fa" stroke-width="4"/>
  <line x1="55" y1="80" x2="105" y2="80" stroke="#9ca3af" stroke-width="2.2"/>
  <line x1="215" y1="135" x2="265" y2="135" stroke="#9ca3af" stroke-width="2.2"/>
  <text x="160" y="180" fill="#f59e0b" font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">Vessel X</text>
  <!-- PFR (Right) -->
  <line x1="330" y1="105" x2="365" y2="105" stroke="#9ca3af" stroke-width="2.2"/>
  <rect x="365" y="82" width="150" height="46" rx="6" fill="#1f2937" stroke="#60a5fa" stroke-width="2.5"/>
  <line x1="515" y1="105" x2="550" y2="105" stroke="#9ca3af" stroke-width="2.2"/>
  <text x="440" y="180" fill="#93c5fd" font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">Vessel Y</text>
</svg>`,
    options: [
      "Vessel X is CSTR; it generally requires a larger volume than PFR for the same conversion",
      "Vessel Y is CSTR; it always achieves higher conversion than PFR",
      "Vessel X is PFR; it has zero back-mixing",
      "Both vessels always require identical volume for positive-order reactions",
    ],
    correct: 0,
    explanation:
      "Vessel X is a perfectly mixed CSTR. For positive-order reactions, concentration drops instantly inside the CSTR, lowering reaction rate so it needs a larger volume than a PFR (Vessel Y) for the same conversion.",
  },
  {
    id: "che-mt-1",
    stream: "Chemical Engineering",
    topic: "Mass Transfer",
    difficulty: "Easy",
    question:
      "Which dimensionless number in mass transfer is the exact analogue of the Prandtl number in heat transfer?",
    options: ["Sherwood number", "Schmidt number", "Peclet number", "Reynolds number"],
    correct: 1,
    explanation:
      "The Schmidt number Sc = ν / DAB compares momentum diffusivity to mass diffusivity, analogous to Pr = ν / α in heat transfer.",
  },
  {
    id: "che-fm-1",
    stream: "Chemical Engineering",
    topic: "Fluid Mechanics",
    difficulty: "Easy",
    question:
      "For a Newtonian fluid, shear stress τ is related to velocity gradient (du/dy) by:",
    options: ["τ = μ (du/dy)", "τ = μ / (du/dy)", "τ = μ (du/dy)²", "τ = ρ (du/dy)"],
    correct: 0,
    explanation:
      "Newton's law of viscosity defines a Newtonian fluid by the linear relation τ = μ (du/dy).",
  },
  {
    id: "che-td-1",
    stream: "Chemical Engineering",
    topic: "Thermodynamics",
    difficulty: "Medium",
    question:
      "Which thermodynamic relation gives the maximum number of intensive degrees of freedom F for a non-reacting system of C components and P phases?",
    options: ["F = C + P − 2", "F = C − P + 2", "F = P − C + 2", "F = C × P − 2"],
    correct: 1,
    explanation:
      "Gibbs' phase rule states F = C − P + 2 for a non-reacting equilibrium system.",
  },
  {
    id: "che-pde-1",
    stream: "Chemical Engineering",
    topic: "Plant Design and Economics",
    difficulty: "Easy",
    question:
      "In chemical plant cost estimation, the six-tenths-factor rule estimates equipment cost C2 from known cost C1 and capacities S1, S2 as:",
    options: [
      "C2 = C1 (S2 / S1)^0.6",
      "C2 = C1 (S1 / S2)^0.6",
      "C2 = 0.6 × C1 (S2 / S1)",
      "C2 = C1 (S2 / S1)^1.6",
    ],
    correct: 0,
    explanation:
      "The six-tenths rule scales capital cost nonlinearly with capacity: C2 / C1 = (S2 / S1)^0.6.",
  },
  {
    id: "che-mo-1",
    stream: "Chemical Engineering",
    topic: "Mechanical Operations",
    difficulty: "Easy",
    question:
      "Which particle size-reduction law applies primarily to very fine grinding (high new surface area creation)?",
    options: ["Kick's law", "Rittinger's law", "Bond's law", "Stokes' law"],
    correct: 1,
    explanation:
      "Rittinger's law states that grinding energy is proportional to the new surface area created, making it best suited for fine grinding.",
  },
  {
    id: "che-math-1",
    stream: "Chemical Engineering",
    topic: "Engineering Mathematics",
    difficulty: "Easy",
    question: "What is the general solution of the ODE dy/dx = 2y?",
    options: ["y = C·e^(2x)", "y = C·x²", "y = 2x + C", "y = C·e^(−2x)"],
    correct: 0,
    explanation: "Separating variables gives dy/y = 2 dx → ln|y| = 2x + c → y = C·e^(2x).",
  },
  {
    id: "che-cre-2",
    stream: "Chemical Engineering",
    topic: "Chemical Reaction Engineering",
    difficulty: "Medium",
    question:
      "What are the units of the rate constant k for a first-order liquid-phase reaction?",
    options: ["mol/(L·s)", "s⁻¹", "L/(mol·s)", "L²/(mol²·s)"],
    correct: 1,
    explanation:
      "Since −rA = k·CA has units mol/(L·s) and CA has mol/L, k has units s⁻¹.",
  },
  {
    id: "che-mt-2",
    stream: "Chemical Engineering",
    topic: "Mass Transfer",
    difficulty: "Medium",
    question:
      "In the McCabe-Thiele diagram for binary distillation, increasing the reflux ratio R above Rmin generally:",
    options: [
      "Increases the number of equilibrium stages required",
      "Decreases the number of equilibrium stages required",
      "Makes the operating line vertical",
      "Reduces condenser duty to zero",
    ],
    correct: 1,
    explanation:
      "A higher reflux ratio widens the gap between operating lines and the equilibrium curve, reducing the required number of stages (at the cost of higher reboiler/condenser duty).",
  },
  {
    id: "che-ht-2",
    stream: "Chemical Engineering",
    topic: "Heat Transfer",
    difficulty: "Medium",
    question:
      "According to the Stefan-Boltzmann law, the emissive power Eb of a blackbody is proportional to:",
    options: ["T", "T²", "T³", "T⁴"],
    correct: 3,
    explanation: "Eb = σ·T⁴, where σ = 5.67 × 10⁻⁸ W/(m²·K⁴) and T is absolute temperature in Kelvin.",
  },
  {
    id: "che-mo-2",
    stream: "Chemical Engineering",
    topic: "Mechanical Operations",
    difficulty: "Easy",
    question:
      "What is the sphericity (Φs) of a perfect sphere?",
    options: ["0", "0.5", "0.785", "1.0"],
    correct: 3,
    explanation:
      "Sphericity Φs is the ratio of the surface area of a sphere of equal volume to the particle's actual surface area, so Φs = 1.0 for a sphere.",
  },
  {
    id: "che-pc-2",
    stream: "Chemical Engineering",
    topic: "Process Calculations",
    difficulty: "Easy",
    question:
      "According to the ideal gas law at standard conditions, 1 kmol of an ideal gas occupies approximately what volume at 0°C (273.15 K) and 1 atm?",
    options: ["11.2 m³", "22.4 m³", "24.8 m³", "44.8 m³"],
    correct: 1,
    explanation:
      "At STP (273.15 K, 1 atm), molar volume of an ideal gas is 22.414 L/mol = 22.4 m³/kmol.",
  },
  {
    id: "che-fm-2",
    stream: "Chemical Engineering",
    topic: "Fluid Mechanics",
    difficulty: "Medium",
    question:
      "For laminar flow inside a smooth circular pipe (Re < 2100), the Fanning friction factor f is given by:",
    options: ["16 / Re", "32 / Re", "64 / Re", "0.079 / Re^0.25"],
    correct: 0,
    explanation:
      "The Fanning friction factor for laminar pipe flow is f = 16 / Re (while the Darcy-Weisbach friction factor is fD = 64 / Re).",
  },
  {
    id: "che-td-2",
    stream: "Chemical Engineering",
    topic: "Thermodynamics",
    difficulty: "Easy",
    question:
      "For an ideal solution following Raoult's law, the partial pressure p_i of component i in the vapor phase equals:",
    options: [
      "x_i · P_i^sat",
      "y_i · P_i^sat",
      "x_i / P_i^sat",
      "(1 − x_i) · P_total",
    ],
    correct: 0,
    explanation:
      "Raoult's law states p_i = y_i · P = x_i · P_i^sat, where x_i is liquid mole fraction and P_i^sat is saturation vapor pressure.",
  },
  {
    id: "che-ipc-2",
    stream: "Chemical Engineering",
    topic: "Instrumentation and Process Control",
    difficulty: "Easy",
    question:
      "A standard first-order process has transfer function G(s) = K / (τs + 1). What is the time taken for its step response to reach 63.2% of its final steady-state value?",
    options: ["0.5τ", "τ", "2τ", "5τ"],
    correct: 1,
    explanation:
      "At t = τ, y(τ) = K(1 − e⁻¹) ≈ 0.632·K (63.2% of the final value).",
  },
  {
    id: "che-pde-2",
    stream: "Chemical Engineering",
    topic: "Plant Design and Economics",
    difficulty: "Easy",
    question:
      "In engineering economics, the payback period of a project measures the:",
    options: [
      "Total lifetime profit divided by tax",
      "Time required to recover the initial capital investment from cash flows",
      "Depreciation rate of heat exchangers",
      "Interest rate where NPV equals infinity",
    ],
    correct: 1,
    explanation:
      "Payback period is the length of time needed for cumulative net cash inflows to equal the initial capital investment.",
  },
  {
    id: "che-math-2",
    stream: "Chemical Engineering",
    topic: "Engineering Mathematics",
    difficulty: "Medium",
    question:
      "What is the Laplace transform of f(t) = e^(−at) for Re(s) > −a?",
    options: ["1 / (s − a)", "1 / (s + a)", "a / (s² + a²)", "s / (s² + a²)"],
    correct: 1,
    explanation:
      "L{e^(−at)} = ∫₀^∞ e^(−(s+a)t) dt = 1 / (s + a).",
  },
];
