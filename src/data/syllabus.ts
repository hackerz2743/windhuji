import { ChapterTrackerField, RadioStation, SubjectColorKey, SubjectDef, SyllabusChapterDef } from '../types/chaosprep';

export const SUBJECT_PALETTE: Record<
  SubjectColorKey,
  { hex: string; bg: string; text: string; border: string; dot: string; badge: string }
> = {
  rose: {
    hex: '#f43f5e',
    bg: 'bg-rose-500/10',
    text: 'text-rose-500 dark:text-rose-400',
    border: 'border-rose-500/30',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25',
  },
  amber: {
    hex: '#f59e0b',
    bg: 'bg-amber-500/10',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-500/30',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25',
  },
  emerald: {
    hex: '#10b981',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-500/30',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  },
  blue: {
    hex: '#3b82f6',
    bg: 'bg-blue-500/10',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-500/30',
    dot: 'bg-blue-500',
    badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25',
  },
  violet: {
    hex: '#8b5cf6',
    bg: 'bg-violet-500/10',
    text: 'text-violet-600 dark:text-violet-400',
    border: 'border-violet-500/30',
    dot: 'bg-violet-500',
    badge: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/25',
  },
  purple: {
    hex: '#a855f7',
    bg: 'bg-purple-500/10',
    text: 'text-purple-600 dark:text-purple-400',
    border: 'border-purple-500/30',
    dot: 'bg-purple-500',
    badge: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/25',
  },
  pink: {
    hex: '#ec4899',
    bg: 'bg-pink-500/10',
    text: 'text-pink-600 dark:text-pink-400',
    border: 'border-pink-500/30',
    dot: 'bg-pink-500',
    badge: 'bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/25',
  },
  teal: {
    hex: '#14b8a6',
    bg: 'bg-teal-500/10',
    text: 'text-teal-600 dark:text-teal-400',
    border: 'border-teal-500/30',
    dot: 'bg-teal-500',
    badge: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/25',
  },
  orange: {
    hex: '#f97316',
    bg: 'bg-orange-500/10',
    text: 'text-orange-600 dark:text-orange-400',
    border: 'border-orange-500/30',
    dot: 'bg-orange-500',
    badge: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/25',
  },
  cyan: {
    hex: '#06b6d4',
    bg: 'bg-cyan-500/10',
    text: 'text-cyan-600 dark:text-cyan-400',
    border: 'border-cyan-500/30',
    dot: 'bg-cyan-500',
    badge: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
  },
};

export const DEFAULT_SUBJECTS: SubjectDef[] = [
  { id: 'sub_physics', name: 'Physics', short: 'PHY', colorKey: 'blue', isDefault: true },
  { id: 'sub_chemistry', name: 'Chemistry', short: 'CHEM', colorKey: 'emerald', isDefault: true },
  { id: 'sub_maths', name: 'Mathematics', short: 'MATH', colorKey: 'amber', isDefault: true },
  { id: 'MockTest', name: 'MockTest', short: 'MOCK', colorKey: 'purple', isDefault: true },
];

export const DEFAULT_TRACKER_FIELDS: ChapterTrackerField[] = [
  { id: 'lec', label: 'Lectures', short: 'LEC', kind: 'target-counter', enabled: true, builtIn: true },
  { id: 'dpp', label: 'DPPs', short: 'DPP', kind: 'target-counter', enabled: true, builtIn: true },
  { id: 'rev', label: 'Revisions', short: 'REV', kind: 'counter', enabled: true, builtIn: true },
  { id: 'pyq', label: 'PYQs', short: 'PYQ', kind: 'checkbox', enabled: true, builtIn: true },
];

export const JEE_CHAPTERS_DATA: SyllabusChapterDef[] = [
  // Physics — Mechanics I (6)
  { id: 'PHY_B_11', name: 'Motion In One Dimension', priority: 'B', unitName: 'Mechanics I', subjectId: 'sub_physics', defaultTopics: ['Kinematics Graphs', 'Equations of Motion', 'Relative Velocity in 1D'] },
  { id: 'PHY_D_01', name: 'Motion In Two Dimensions', priority: 'D', unitName: 'Mechanics I', subjectId: 'sub_physics', defaultTopics: ['Projectile Motion', 'River-Boat & Rain-Man', 'Circular Kinematics'] },
  { id: 'PHY_B_10', name: 'Laws of Motion', priority: 'B', unitName: 'Mechanics I', subjectId: 'sub_physics', defaultTopics: ['Free Body Diagrams', 'Constraint Motion', 'Friction & Pseudo Force', 'Dynamics of Circular Motion'] },
  { id: 'PHY_B_07', name: 'Work Power Energy', priority: 'B', unitName: 'Mechanics I', subjectId: 'sub_physics', defaultTopics: ['Work-Energy Theorem', 'Conservative Forces & Potential Energy', 'Vertical Circular Motion', 'Power'] },
  { id: 'PHY_D_05', name: 'Center of Mass Momentum', priority: 'D', unitName: 'Mechanics I', subjectId: 'sub_physics', defaultTopics: ['COM of Continuous Bodies', 'Conservation of Momentum', 'Elastic & Inelastic Collisions', 'Variable Mass'] },
  { id: 'PHY_B_03', name: 'Rotational Motion', priority: 'B', unitName: 'Mechanics I', subjectId: 'sub_physics', defaultTopics: ['Moment of Inertia', 'Torque & Angular Acceleration', 'Rolling Motion', 'Angular Momentum Conservation', 'Toppling'] },

  // Physics — Mechanics II & Waves (5)
  { id: 'PHY_B_04', name: 'Gravitation', priority: 'B', unitName: 'Mechanics II & Waves', subjectId: 'sub_physics', defaultTopics: ['Gravitational Field & Potential', 'Kepler Laws', 'Escape & Orbital Velocity'] },
  { id: 'PHY_D_02', name: 'Mechanical Properties of Solids', priority: 'D', unitName: 'Mechanics II & Waves', subjectId: 'sub_physics', defaultTopics: ['Stress-Strain Curve', 'Young Modulus & Elastic Energy'] },
  { id: 'PHY_B_05', name: 'Mechanical Properties of Fluids', priority: 'B', unitName: 'Mechanics II & Waves', subjectId: 'sub_physics', defaultTopics: ['Pascal Law & Buoyancy', 'Bernoulli Equation', 'Viscosity & Stokes Law', 'Surface Tension & Capillarity'] },
  { id: 'PHY_C_06', name: 'Oscillations', priority: 'C', unitName: 'Mechanics II & Waves', subjectId: 'sub_physics', defaultTopics: ['SHM Kinematics & Energy', 'Spring-Block Systems', 'Simple & Physical Pendulum', 'Damped SHM'] },
  { id: 'PHY_D_03', name: 'Waves and Sound', priority: 'D', unitName: 'Mechanics II & Waves', subjectId: 'sub_physics', defaultTopics: ['Travelling Waves', 'Standing Waves & Organ Pipes', 'Beats', 'Doppler Effect'] },

  // Physics — Thermodynamics (3)
  { id: 'PHY_D_06', name: 'Thermal Properties', priority: 'D', unitName: 'Thermodynamics', subjectId: 'sub_physics', defaultTopics: ['Thermal Expansion', 'Calorimetry', 'Conduction & Radiation (Stefan / Newton Cooling)'] },
  { id: 'PHY_A_05', name: 'Thermodynamics', priority: 'A', unitName: 'Thermodynamics', subjectId: 'sub_physics', defaultTopics: ['First Law & Processes', 'Cyclic Processes & Indicator Diagrams', 'Carnot Engine & Second Law'] },
  { id: 'PHY_C_05', name: 'Kinetic Theory of Gases', priority: 'C', unitName: 'Thermodynamics', subjectId: 'sub_physics', defaultTopics: ['RMS/Avg/Most Probable Speeds', 'Degrees of Freedom', 'Cp, Cv & Mean Free Path'] },

  // Physics — Electromagnetism (8)
  { id: 'PHY_A_02', name: 'Electrostatics', priority: 'A', unitName: 'Electromagnetism', subjectId: 'sub_physics', defaultTopics: ['Coulomb Law & Electric Field', 'Gauss Law', 'Electric Potential & Dipole', 'Conductors & Electrostatic Pressure'] },
  { id: 'PHY_C_02', name: 'Capacitance', priority: 'C', unitName: 'Electromagnetism', subjectId: 'sub_physics', defaultTopics: ['Parallel Plate & Spherical Capacitors', 'Dielectrics', 'RC Circuits'] },
  { id: 'PHY_A_01', name: 'Current Electricity', priority: 'A', unitName: 'Electromagnetism', subjectId: 'sub_physics', defaultTopics: ['Drift Velocity & Ohm Law', 'Kirchhoff Rules & Equivalent Resistance', 'Wheatstone Bridge & Potentiometer', 'Electrical Instruments'] },
  { id: 'PHY_A_04', name: 'Magnetic Effects of Current', priority: 'A', unitName: 'Electromagnetism', subjectId: 'sub_physics', defaultTopics: ['Biot-Savart & Ampere Law', 'Lorentz Force & Helical Path', 'Force on Wire & Magnetic Dipole'] },
  { id: 'PHY_D_07', name: 'Magnetism & Matter', priority: 'D', unitName: 'Electromagnetism', subjectId: 'sub_physics', defaultTopics: ['Bar Magnet', 'Dia, Para & Ferromagnetism'] },
  { id: 'PHY_C_03', name: 'EMI', priority: 'C', unitName: 'Electromagnetism', subjectId: 'sub_physics', defaultTopics: ['Faraday & Lenz Law', 'Motional EMF', 'Self & Mutual Inductance', 'LR Circuits'] },
  { id: 'PHY_C_01', name: 'Alternating Current', priority: 'C', unitName: 'Electromagnetism', subjectId: 'sub_physics', defaultTopics: ['Phasors & LCR Series', 'Resonance & Power Factor', 'Transformers'] },
  { id: 'PHY_C_07', name: 'EM Waves', priority: 'C', unitName: 'Electromagnetism', subjectId: 'sub_physics', defaultTopics: ['Displacement Current', 'EM Spectrum & Poynting Vector'] },

  // Physics — Optics & Modern (6)
  { id: 'PHY_A_03', name: 'Ray Optics', priority: 'A', unitName: 'Optics & Modern', subjectId: 'sub_physics', defaultTopics: ['Reflection & Spherical Mirrors', 'Refraction & TIR', 'Thin Lenses & Combinations', 'Prism & Optical Instruments'] },
  { id: 'PHY_B_09', name: 'Wave Optics', priority: 'B', unitName: 'Optics & Modern', subjectId: 'sub_physics', defaultTopics: ['YDSE & Fringe Shift', 'Single Slit Diffraction', 'Polarisation & Malus Law'] },
  { id: 'PHY_A_06', name: 'Dual Nature of Matter', priority: 'A', unitName: 'Optics & Modern', subjectId: 'sub_physics', defaultTopics: ['Photoelectric Effect', 'de Broglie Wavelength', 'Radiation Pressure'] },
  { id: 'PHY_A_07', name: 'Atoms', priority: 'A', unitName: 'Optics & Modern', subjectId: 'sub_physics', defaultTopics: ['Bohr Model & Energy Levels', 'Hydrogen Spectrum', 'X-Rays'] },
  { id: 'PHY_C_04', name: 'Nuclei', priority: 'C', unitName: 'Optics & Modern', subjectId: 'sub_physics', defaultTopics: ['Binding Energy & Mass Defect', 'Radioactive Decay Law', 'Fission & Fusion'] },
  { id: 'PHY_B_06', name: 'Semiconductors', priority: 'B', unitName: 'Optics & Modern', subjectId: 'sub_physics', defaultTopics: ['PN Junction & Rectifiers', 'Zener Diode', 'Logic Gates'] },

  // Physics — Experimental (2)
  { id: 'PHY_B_08', name: 'Units and Dimensions', priority: 'B', unitName: 'Experimental', subjectId: 'sub_physics', defaultTopics: ['Dimensional Analysis', 'Error Propagation & Significant Figures'] },
  { id: 'PHY_D_08', name: 'Experimental Physics', priority: 'D', unitName: 'Experimental', subjectId: 'sub_physics', defaultTopics: ['Vernier Callipers', 'Screw Gauge', 'Meter Bridge & Post Office Box'] },

  // Chemistry — Physical Chem (9)
  { id: 'CHE_C_01', name: 'Mole Concept', priority: 'C', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['Stoichiometry & Limiting Reagent', 'Concentration Terms', 'Empirical Formula'] },
  { id: 'CHE_B_01', name: 'Structure of Atom', priority: 'B', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['Bohr Theory', 'Quantum Numbers', 'Orbitals & Electronic Configuration'] },
  { id: 'CHE_A_05', name: 'Thermodynamics', priority: 'A', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['Enthalpy & Hess Law', 'Entropy & Spontaneity', 'Gibbs Free Energy'] },
  { id: 'CHE_D_05', name: 'Chemical Equilibrium', priority: 'D', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['Kp, Kc & Reaction Quotient', 'Le Chatelier Principle'] },
  { id: 'CHE_D_03', name: 'Ionic Equilibrium', priority: 'D', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['pH of Acids/Bases', 'Buffer Solutions', 'Salt Hydrolysis & Ksp'] },
  { id: 'CHE_B_02', name: 'Solutions', priority: 'B', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['Raoult Law', 'Colligative Properties', 'van t Hoff Factor'] },
  { id: 'CHE_D_04', name: 'Redox Reactions', priority: 'D', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['Oxidation Number & Balancing', 'Equivalent Concept & Titrations'] },
  { id: 'CHE_A_06', name: 'Electrochemistry', priority: 'A', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['Nernst Equation & EMF', 'Conductance & Kohlrausch Law', 'Faraday Laws & Batteries'] },
  { id: 'CHE_B_06', name: 'Chemical Kinetics', priority: 'B', unitName: 'Physical Chem', subjectId: 'sub_chemistry', defaultTopics: ['Order & Molecularity', 'First Order Integrated Rate Law', 'Arrhenius Equation'] },

  // Chemistry — Inorganic Chem (6)
  { id: 'CHE_C_03', name: 'Periodic Table', priority: 'C', unitName: 'Inorganic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Atomic & Ionic Radii', 'Ionisation Enthalpy & Electron Gain', 'Electronegativity'] },
  { id: 'CHE_A_03', name: 'Chemical Bonding', priority: 'A', unitName: 'Inorganic Chem', subjectId: 'sub_chemistry', defaultTopics: ['VSEPR & Hybridisation', 'Molecular Orbital Theory', 'Hydrogen Bonding & Fajan Rule'] },
  { id: 'CHE_B_05', name: 'p-Block Elements', priority: 'B', unitName: 'Inorganic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Group 13-14 Trends', 'Group 15-16 Oxoacids', 'Halogens & Noble Gases'] },
  { id: 'CHE_A_04', name: 'd and f Block', priority: 'A', unitName: 'Inorganic Chem', subjectId: 'sub_chemistry', defaultTopics: ['3d Series Properties', 'KMnO4 & K2Cr2O7', 'Lanthanoid Contraction'] },
  { id: 'CHE_A_02', name: 'Coordination Compounds', priority: 'A', unitName: 'Inorganic Chem', subjectId: 'sub_chemistry', defaultTopics: ['IUPAC Naming & Isomerism', 'VBT & Crystal Field Theory', 'Metal Carbonyls'] },
  { id: 'CHE_C_06', name: 'Salt Analysis', priority: 'C', unitName: 'Inorganic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Acidic Radicals', 'Basic Radicals Groups 0-VI', 'Flame & Borax Bead Tests'] },

  // Chemistry — Organic Chem (8)
  { id: 'CHE_A_01', name: 'GOC', priority: 'A', unitName: 'Organic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Inductive, Resonance & Hyperconjugation', 'Aromaticity', 'Carbocations, Carbanions & Acidity/Basicity', 'Isomerism'] },
  { id: 'CHE_B_03', name: 'Hydrocarbons', priority: 'B', unitName: 'Organic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Alkanes & Free Radical Substitution', 'Alkenes Addition & Ozonolysis', 'Alkynes & Benzene EAS'] },
  { id: 'CHE_C_04', name: 'Haloalkanes/Haloarenes', priority: 'C', unitName: 'Organic Chem', subjectId: 'sub_chemistry', defaultTopics: ['SN1, SN2, E1, E2', 'Aryl Halides & Grignard Reagent'] },
  { id: 'CHE_C_05', name: 'Alcohols, Phenols, Ethers', priority: 'C', unitName: 'Organic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Preparation & Lucas Test', 'Phenol Reactions (Reimer-Tiemann / Kolbe)', 'Williamson Ether Synthesis'] },
  { id: 'CHE_C_02', name: 'Aldehydes & Ketones', priority: 'C', unitName: 'Organic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Nucleophilic Addition', 'Aldol & Cannizzaro', 'Tollens & Fehling Tests'] },
  { id: 'CHE_D_02', name: 'Carboxylic Acids', priority: 'D', unitName: 'Organic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Acidity & HVZ Reaction', 'Acid Derivatives'] },
  { id: 'CHE_B_04', name: 'Amines', priority: 'B', unitName: 'Organic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Basicity Order', 'Hinsberg & Carbylamine Test', 'Diazonium Salts'] },
  { id: 'CHE_B_07', name: 'Biomolecules', priority: 'B', unitName: 'Organic Chem', subjectId: 'sub_chemistry', defaultTopics: ['Carbohydrates (Glucose/Fructose)', 'Amino Acids & Proteins', 'Nucleic Acids & Vitamins'] },

  // Mathematics — Algebra (8)
  { id: 'MAT_B_07', name: 'Sets and Relations', priority: 'B', unitName: 'Algebra', subjectId: 'sub_maths', defaultTopics: ['Venn Diagrams', 'Equivalence Relations'] },
  { id: 'MAT_B_08', name: 'Quadratic Equation', priority: 'B', unitName: 'Algebra', subjectId: 'sub_maths', defaultTopics: ['Nature of Roots', 'Location of Roots', 'Common Roots & Range'] },
  { id: 'MAT_B_05', name: 'Complex Number', priority: 'B', unitName: 'Algebra', subjectId: 'sub_maths', defaultTopics: ['Argand Plane & Modulus-Argument', 'De Moivre & Cube Roots of Unity', 'Geometry of Complex Numbers'] },
  { id: 'MAT_A_03', name: 'Matrices Determinants', priority: 'A', unitName: 'Algebra', subjectId: 'sub_maths', defaultTopics: ['Properties of Determinants', 'Adjoint & Inverse', 'System of Linear Equations & Cayley-Hamilton'] },
  { id: 'MAT_B_02', name: 'Permutation Combination', priority: 'B', unitName: 'Algebra', subjectId: 'sub_maths', defaultTopics: ['Permutations & Circular Arrangements', 'Selection & Distribution (Beggar Method)', 'Derangements'] },
  { id: 'MAT_A_07', name: 'Binomial Theorem', priority: 'A', unitName: 'Algebra', subjectId: 'sub_maths', defaultTopics: ['General & Middle Term', 'Binomial Coefficients Series', 'Remainder & Divisibility'] },
  { id: 'MAT_A_02', name: 'Sequence and Series', priority: 'A', unitName: 'Algebra', subjectId: 'sub_maths', defaultTopics: ['AP, GP & HP', 'AGP & Method of Differences', 'AM-GM-HM Inequalities'] },
  { id: 'MAT_B_01', name: 'Probability', priority: 'B', unitName: 'Algebra', subjectId: 'sub_maths', defaultTopics: ['Conditional Probability & Bayes Theorem', 'Independent Events', 'Binomial Distribution & Variance'] },

  // Mathematics — Calculus (9)
  { id: 'MAT_A_06', name: 'Functions', priority: 'A', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['Domain & Range', 'Types of Functions (1-1 / Onto)', 'Inverse & Functional Equations'] },
  { id: 'MAT_C_03', name: 'Limits', priority: 'C', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['Standard Indeterminate Forms', '1^infinity & Expansion Limits', 'Sandwich Theorem'] },
  { id: 'MAT_C_06', name: 'Continuity & Diff.', priority: 'C', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['Continuity at a Point', 'Differentiability & Corner Points'] },
  { id: 'MAT_D_04', name: 'Differentiation', priority: 'D', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['Chain & Implicit Rule', 'Inverse Trig & Parametric Differentiation'] },
  { id: 'MAT_B_06', name: 'AOD', priority: 'B', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['Tangents & Normals', 'Monotonicity', 'Maxima & Minima', 'Rolle & LMVT'] },
  { id: 'MAT_D_02', name: 'Indefinite Integration', priority: 'D', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['Substitution & By Parts', 'Partial Fractions & Special Forms'] },
  { id: 'MAT_A_05', name: 'Definite Integration', priority: 'A', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['King & Queen Properties', 'Leibniz Rule', 'Limit as a Sum'] },
  { id: 'MAT_B_04', name: 'Area Under Curves', priority: 'B', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['Standard Curves Sketching', 'Area Between Two Curves'] },
  { id: 'MAT_A_08', name: 'Differential Equations', priority: 'A', unitName: 'Calculus', subjectId: 'sub_maths', defaultTopics: ['Variable Separable & Homogeneous', 'Linear Differential Equation (IF)', 'Exact & Bernoulli Form'] },

  // Mathematics — Coordinate & Vectors (7)
  { id: 'MAT_B_03', name: 'Straight Lines', priority: 'B', unitName: 'Coordinate & Vectors', subjectId: 'sub_maths', defaultTopics: ['Centers of Triangle', 'Forms of Line & Angle Bisectors', 'Family of Lines'] },
  { id: 'MAT_C_01', name: 'Circle', priority: 'C', unitName: 'Coordinate & Vectors', subjectId: 'sub_maths', defaultTopics: ['Tangent & Normal to Circle', 'Chord of Contact & Radical Axis', 'Common Tangents'] },
  { id: 'MAT_C_04', name: 'Parabola', priority: 'C', unitName: 'Coordinate & Vectors', subjectId: 'sub_maths', defaultTopics: ['Standard Forms & Parametric Point', 'Tangents, Normals & Focal Chord'] },
  { id: 'MAT_C_07', name: 'Ellipse', priority: 'C', unitName: 'Coordinate & Vectors', subjectId: 'sub_maths', defaultTopics: ['Eccentricity & Auxiliary Circle', 'Tangent & Director Circle'] },
  { id: 'MAT_C_05', name: 'Hyperbola', priority: 'C', unitName: 'Coordinate & Vectors', subjectId: 'sub_maths', defaultTopics: ['Asymptotes & Rectangular Hyperbola', 'Tangents & Normals'] },
  { id: 'MAT_A_01', name: '3D Geometry', priority: 'A', unitName: 'Coordinate & Vectors', subjectId: 'sub_maths', defaultTopics: ['Direction Cosines & Lines in 3D', 'Shortest Distance Between Skew Lines', 'Planes & Foot of Perpendicular'] },
  { id: 'MAT_A_04', name: 'Vector Algebra', priority: 'A', unitName: 'Coordinate & Vectors', subjectId: 'sub_maths', defaultTopics: ['Dot & Cross Product', 'Scalar & Vector Triple Product'] },

  // Mathematics — Trigonometry & Stats (4)
  { id: 'MAT_D_05', name: 'Trig Ratios & Identities', priority: 'D', unitName: 'Trigonometry & Stats', subjectId: 'sub_maths', defaultTopics: ['Compound & Multiple Angles', 'Max/Min Values'] },
  { id: 'MAT_D_03', name: 'Trig Equations', priority: 'D', unitName: 'Trigonometry & Stats', subjectId: 'sub_maths', defaultTopics: ['General Solutions', 'Number of Solutions in Interval'] },
  { id: 'MAT_D_01', name: 'ITF', priority: 'D', unitName: 'Trigonometry & Stats', subjectId: 'sub_maths', defaultTopics: ['Principal Value Branch', 'ITF Identities & Telescoping Series'] },
  { id: 'MAT_C_02', name: 'Statistics', priority: 'C', unitName: 'Trigonometry & Stats', subjectId: 'sub_maths', defaultTopics: ['Mean, Median & Mode', 'Variance & Standard Deviation'] },
];

export const RADIO_PRESETS: RadioStation[] = [
  { id: 'lofi_girl', name: 'Lofi Girl Live', category: 'lofi', youtubeId: 'rFZHOHl-L8A' },
  { id: 'chillhop', name: 'Chillhop Radio', category: 'lofi', youtubeId: '5yx6BWlEVcY' },
  { id: 'synthwave', name: 'Synthwave Boy', category: 'electronic', youtubeId: '4xDzrJKXOOY' },
  { id: 'cyberpunk', name: 'Cyberpunk Ambient', category: 'electronic', youtubeId: 'UedTcufyrHc' },
  { id: 'classical', name: 'Classical Focus', category: 'classical', youtubeId: 'mIYzp5rcTvU' },
  { id: 'piano', name: 'Study Piano Ambient', category: 'classical', youtubeId: '2OEL4P1Rz04' },
  { id: 'brown_noise', name: 'Deep Brown Noise', category: 'ambient', youtubeId: 'RqzGzwTY-6w' },
  { id: 'rain', name: 'Cozy Rain & Thunder', category: 'ambient', youtubeId: 'q76bMs-NwRk' },
];

export const CHANGELOG_ENTRIES = [
  {
    version: 'v2.1.6',
    date: 'Dec 2026',
    tag: 'stable',
    items: [
      'Live Peers & Study Groups real-time accountability engine with friend codes and instant Nudges',
      'Customize Syllabus Tracker with custom counter/checkbox columns & bulk chapter imports',
      'Daily Summary shareable check-in card with 6 accent palettes & PNG export',
    ],
  },
  {
    version: 'v2.1.0',
    date: 'Nov 2026',
    tag: 'feature',
    items: [
      'Kio AI Mentor with BYOK Gemini streaming & real-time prep telemetry awareness',
      'Focus Radio embedded streams (Lofi, Electronic, Classical, Ambient + custom URLs)',
    ],
  },
  {
    version: 'v2.0.0',
    date: 'Oct 2026',
    tag: 'major',
    items: [
      'Full 81-chapter JEE Syllabus Matrix with Table & Card views, Priorities (P-A to P-D), and Topic Checklists',
      'Mock Trajectory Analytics, Error Log Mistake Notebook, and Daily Questions Heatmap',
    ],
  },
];
