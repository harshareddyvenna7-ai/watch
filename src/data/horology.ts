export interface AnatomyComponent {
  id: string;
  code: string;
  title: string;
  material: string;
  x: number; // percentage on royal_watches_exploded.png
  y: number; // percentage on royal_watches_exploded.png
  description: string;
  metrics: { label: string; value: string }[];
  tags: string[];
}

export interface SpecCard {
  eyebrow: string;
  value: string;
  unit?: string;
  title: string;
  detail: string;
  span?: 'wide' | 'normal';
}

export interface EditorialBeatRange {
  beatIndex: number;
  start: number;
  peakStart: number;
  peakEnd: number;
  end: number;
}

export interface ChapterMeta {
  start: number;
  label: string;
  phaseLabel: string;
  pipIndex: number;
}

export const CHAPTERS: ChapterMeta[] = [
  { start: 0.0, label: '01 / PRESENCE', phaseLabel: 'ASSEMBLED', pipIndex: 0 },
  { start: 0.14, label: '02 / UNSEALING', phaseLabel: 'DISASSEMBLING', pipIndex: 1 },
  { start: 0.36, label: '03 / ANATOMY', phaseLabel: 'EXPLODED DIAGRAM', pipIndex: 2 },
  { start: 0.56, label: '04 / CALIBRE HEART', phaseLabel: 'TWIN ESCAPEMENT', pipIndex: 3 },
  { start: 0.72, label: '05 / REASSEMBLY', phaseLabel: 'REASSEMBLING', pipIndex: 4 },
  { start: 0.93, label: '06 / SOVEREIGN', phaseLabel: 'LOCKED · RW-01', pipIndex: 5 },
];

export const EDITORIAL_RANGES: EditorialBeatRange[] = [
  { beatIndex: 0, start: 0.0, peakStart: 0.0, peakEnd: 0.075, end: 0.125 },
  { beatIndex: 1, start: 0.09, peakStart: 0.12, peakEnd: 0.175, end: 0.215 },
  { beatIndex: 2, start: 0.20, peakStart: 0.235, peakEnd: 0.315, end: 0.355 },
  { beatIndex: 3, start: 0.355, peakStart: 0.395, peakEnd: 0.505, end: 0.545 },
  { beatIndex: 4, start: 0.54, peakStart: 0.575, peakEnd: 0.675, end: 0.715 },
  { beatIndex: 5, start: 0.735, peakStart: 0.775, peakEnd: 0.875, end: 0.915 },
  { beatIndex: 6, start: 0.92, peakStart: 0.945, peakEnd: 1.0, end: 1.05 },
];

export const ANATOMY_COMPONENTS: AnatomyComponent[] = [
  {
    id: 'sapphire',
    code: 'COMPONENT 01 / 07',
    title: 'Domed Box Sapphire Crystal',
    material: 'CORUNDUM · 1,800 VICKERS',
    x: 11.8,
    y: 50,
    description:
      'Diamond-turned from a single synthetic corundum boule over 42 hours and treated with seven layers of internal and external anti-reflective vapor deposition so the skeleton movement floats with zero optical distortion.',
    metrics: [
      { label: 'HARDNESS', value: '9 Mohs' },
      { label: 'PROFILE', value: '2.4 mm Camber' },
      { label: 'LIGHT TRANSMISSION', value: '99.4%' },
    ],
    tags: ['Dual AR Coating', 'Scratch-Proof', 'Optical Grade'],
  },
  {
    id: 'bezel',
    code: 'COMPONENT 02 / 07',
    title: '18K Rose Gold Bezel & Dauphine Hands',
    material: '5N ROSE GOLD · HAND-BEVELED',
    x: 21.4,
    y: 50,
    description:
      'CNC-milled from proprietary 5N rose gold alloyed with palladium to preserve its warm champagne fire indefinitely. The faceted Dauphine hands are diamond-cut and balanced to 0.002 grams.',
    metrics: [
      { label: 'ALLOY', value: '18K 5N Gold' },
      { label: 'FINISH', value: 'Satin & Mirror' },
      { label: 'HAND TOLERANCE', value: '±2 Microns' },
    ],
    tags: ['Hand-Beveled', 'Faceted Hands', '5N Gold'],
  },
  {
    id: 'skeleton-dial',
    code: 'COMPONENT 03 / 07',
    title: 'Openworked Skeleton Dial & Cartouche',
    material: 'BLACK PVD BRASS & GOLD',
    x: 31.6,
    y: 48.5,
    description:
      'Architectural lattice milled down to 0.65 mm structural ribs, coated in matte anthracite PVD and crowned with the engraved Royal Watches cartouche and applied solid-gold hour indices.',
    metrics: [
      { label: 'OPEN RATIO', value: '68% Void' },
      { label: 'INDICES', value: '12 Applied Gold' },
      { label: 'SIGNATURE', value: 'Engraved Cartouche' },
    ],
    tags: ['Skeleton Lattice', 'PVD Anthracite', 'Applied Indices'],
  },
  {
    id: 'twin-balance',
    code: 'COMPONENT 04 / 07',
    title: 'Twin Balance & Tourbillon Complication',
    material: '18K GOLD · FREE-SPRUNG',
    x: 43.8,
    y: 50,
    description:
      'Two opposing free-sprung balance wheels with gold timing screws oscillate in resonance through a central tourbillon-style differential—continuously averaging positional variance across every wrist angle.',
    metrics: [
      { label: 'FREQUENCY', value: '28,800 vph' },
      { label: 'OSCILLATORS', value: 'Dual Resonance' },
      { label: 'HAIRSPRING', value: 'Breguet Overcoil' },
    ],
    tags: ['Twin Balance', 'Differential Gear', 'Free-Sprung'],
  },
  {
    id: 'gear-train',
    code: 'COMPONENT 05 / 07',
    title: '47-Jewel Rhodium Gear Train',
    material: 'RHODIUM GERMAN SILVER · RUBY',
    x: 56.6,
    y: 49.5,
    description:
      'Hand-frosted maillechort mainplate and rhodium bridges housing 47 mirror-chamfered synthetic ruby bearings and circular-grained gold wheel trains that transfer torque with whisper-quiet efficiency.',
    metrics: [
      { label: 'JEWELS', value: '47 Rubies' },
      { label: 'TOTAL PARTS', value: '318 Components' },
      { label: 'PINIONS', value: 'Burnished Steel' },
    ],
    tags: ['47 Rubies', 'Hand Anglage', 'German Silver'],
  },
  {
    id: 'rotor-barrel',
    code: 'COMPONENT 06 / 07',
    title: 'Skeleton Gold Rotor & Twin Barrels',
    material: '22K ROSE GOLD · CERAMIC BEARING',
    x: 67.6,
    y: 50,
    description:
      'High-inertia 22K gold openworked winding mass running on silent ceramic ball bearings, energizing twin series-coupled mainspring barrels for a steady 72-hour chronometric reserve.',
    metrics: [
      { label: 'POWER RESERVE', value: '72 Hours' },
      { label: 'ROTOR MASS', value: '22K Solid Gold' },
      { label: 'WINDING', value: 'Bidirectional' },
    ],
    tags: ['72h Reserve', 'Ceramic Bearing', 'Twin Barrels'],
  },
  {
    id: 'case-strap',
    code: 'COMPONENT 07 / 07',
    title: 'Obsidian DLC Case & Alligator Strap',
    material: 'GRADE 5 TI · ALLIGATOR',
    x: 80.5,
    y: 50,
    description:
      'Multi-part Grade 5 titanium middle case armored in diamond-like carbon (DLC), framed by 18K rose-gold lugs, fluted screw-down crown, sapphire exhibition back, and hand-stitched matte alligator leather.',
    metrics: [
      { label: 'DIAMETER', value: '41.5 mm' },
      { label: 'WATER RESISTANCE', value: '50 m / 5 ATM' },
      { label: 'STRAP', value: 'Hand-Sewn Alligator' },
    ],
    tags: ['Black DLC Titanium', 'Exhibition Back', 'Gold Clasp'],
  },
];

export const SPEC_CARDS: SpecCard[] = [
  {
    eyebrow: 'CALIBRE ARCHITECTURE',
    value: 'RW-01',
    title: 'In-House Manufacture Skeleton',
    detail:
      '318 hand-finished components engineered around a dual-balance tourbillon-style differential.',
    span: 'wide',
  },
  {
    eyebrow: 'OSCILLATION RATE',
    value: '28,800',
    unit: 'VPH · 4 HZ',
    title: 'Twin Balance Resonance',
    detail: 'Opposing free-sprung balance wheels with Breguet overcoil hairsprings.',
  },
  {
    eyebrow: 'AUTONOMY',
    value: '72',
    unit: 'HOURS',
    title: 'Twin Series Mainsprings',
    detail: 'Constant-torque delivery across three full days off the wrist.',
  },
  {
    eyebrow: 'JEWELRY & BEARINGS',
    value: '47',
    unit: 'RUBIES',
    title: 'Anti-Friction Synthetic Rubies',
    detail: 'Set in gold chatons and mirror-beveled German silver bridges.',
  },
  {
    eyebrow: 'DIMENSIONS',
    value: '41.5',
    unit: '× 11.2 MM',
    title: 'Obsidian & 18K Rose Gold Case',
    detail: 'Grade 5 DLC titanium core with 5N gold bezel, lugs, and exhibition back.',
  },
  {
    eyebrow: 'PRODUCTION',
    value: '12',
    unit: 'PIECES',
    title: 'Strictly Numbered Edition',
    detail: 'Individually engraved and assembled by a single master watchmaker in Geneva.',
    span: 'wide',
  },
];
