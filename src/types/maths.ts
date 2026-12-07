export type YearGroup = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7';

export type StrandId = 'number' | 'measures' | 'shape_space' | 'handling_data' | 'mixed';

export type CoreStrandId = Exclude<StrandId, 'mixed'>;

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export type LanguageCode =
  | 'none'
  | 'ga'  // Irish (Gaeilge)
  | 'ja'  // Japanese (日本語)
  | 'pl'  // Polish
  | 'lt'  // Lithuanian
  | 'uk'  // Ukrainian
  | 'ar'  // Arabic (RTL)
  | 'pt'  // Portuguese
  | 'ro'  // Romanian
  | 'ur'  // Urdu (RTL)
  | 'zh'  // Mandarin
  | 'es'  // Spanish
  | 'fr'  // French
  | 'bg'  // Bulgarian
  | 'sk'  // Slovak
  | 'tet'; // Tetum

export type UKCoinValue = 1 | 2 | 5 | 10 | 20 | 50 | 100 | 200; // in pence

export type ShapeKey =
  | 'triangle'
  | 'square'
  | 'rectangle'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'circle'
  | 'right_angle'
  | 'acute_angle'
  | 'obtuse_angle'
  | 'cube'
  | 'cuboid'
  | 'cylinder'
  | 'cone'
  | 'triangular_prism'
  | 'square_pyramid';

export type VisualAidData =
  | {
      type: 'counting_dots';
      groupA: number;
      groupB?: number;
      crossedOut?: number;
      layout: 'ten_frame' | 'array';
      rows?: number;
      cols?: number;
      caption?: string;
    }
  | {
      type: 'number_line';
      min: number;
      max: number;
      step: number;
      start: number;
      jump?: number;
      highlight?: number;
      showTarget?: boolean;
    }
  | {
      type: 'fraction_bar';
      numerator: number;
      denominator: number;
      compareNumerator?: number;
      compareDenominator?: number;
      label?: string;
    }
  | {
      type: 'uk_coins';
      coins: UKCoinValue[];
      itemPricePence?: number;
      showTotalHint?: boolean;
    }
  | {
      type: 'clock_face';
      hours: number;
      minutes: number;
      showMinuteMarkers?: boolean;
      secondClock?: { hours: number; minutes: number };
    }
  | {
      type: 'shape_diagram';
      shape: ShapeKey;
      widthLabel?: string;
      heightLabel?: string;
      angleDegrees?: number;
      showVertices?: boolean;
    }
  | {
      type: 'bar_chart';
      title: string;
      yAxisLabel: string;
      bars: { label: string; value: number }[];
      maxY: number;
      stepY: number;
    };

export interface MathQuestion {
  id: string;
  yearGroup: YearGroup;
  strand: CoreStrandId;
  level: DifficultyLevel;
  promptEn: string;
  translationTemplateKey: string;
  translationParams: Record<string, string | number>;
  vocabKeys: string[];
  visualAid: VisualAidData;
  options: string[];
  correctAnswer: string;
  numericAnswer?: number;
  unitSuffix?: string;
  hintEn: string;
  explanationEn: string;
  conceptTag: string;
}

export interface StrandLevels {
  number: DifficultyLevel;
  measures: DifficultyLevel;
  shape_space: DifficultyLevel;
  handling_data: DifficultyLevel;
}

export interface StrandMastery {
  number: number; // 0-100
  measures: number;
  shape_space: number;
  handling_data: number;
}

export interface PupilProfile {
  id: string;
  teacherId: string;
  firstName: string;
  yearGroup: YearGroup;
  preferredLanguage: LanguageCode;
  joinCode: string;
  totalStars: number;
  currentStreak: number;
  bestStreak: number;
  totalAttempted: number;
  totalCorrect: number;
  unlockedLevels: StrandLevels;
  adaptiveLevels: StrandLevels;
  strandMastery: StrandMastery;
  badges: string[];
  lastPractisedAt?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PracticeLogEntry {
  id: string;
  pupilId: string;
  teacherId: string;
  strand: StrandId;
  yearGroup: YearGroup;
  levelReached: DifficultyLevel;
  questionsAttempted: number;
  questionsCorrect: number;
  starsEarned: number;
  source: 'classroom' | 'home';
  languageUsed: LanguageCode;
  completedAtIso: string;
  createdAt?: unknown;
}

export interface TeacherProfile {
  uid: string;
  displayName: string;
  email: string;
  schoolName: string;
  pinHash: string;
  customCrestUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  tier: 'bronze' | 'silver' | 'gold' | 'emerald';
  category: 'milestone' | 'strand' | 'streak' | 'support';
}

export const YEAR_GROUPS: { id: YearGroup; label: string; stage: string; ages: string }[] = [
  { id: 'P1', label: 'Primary 1', stage: 'Foundation Stage', ages: 'Ages 4–5' },
  { id: 'P2', label: 'Primary 2', stage: 'Foundation Stage', ages: 'Ages 5–6' },
  { id: 'P3', label: 'Primary 3', stage: 'Key Stage 1', ages: 'Ages 6–7' },
  { id: 'P4', label: 'Primary 4', stage: 'Key Stage 1', ages: 'Ages 7–8' },
  { id: 'P5', label: 'Primary 5', stage: 'Key Stage 2', ages: 'Ages 8–9' },
  { id: 'P6', label: 'Primary 6', stage: 'Key Stage 2', ages: 'Ages 9–10' },
  { id: 'P7', label: 'Primary 7', stage: 'Key Stage 2', ages: 'Ages 10–11' },
];

export const STRAND_META: Record<
  StrandId,
  { label: string; shortLabel: string; description: string; visualSummary: string }
> = {
  number: {
    label: 'Number',
    shortLabel: 'Number',
    description: 'Counting, place value, mental arithmetic, tables, fractions & decimals',
    visualSummary: 'Ten-frames, number lines & fraction bars',
  },
  measures: {
    label: 'Measures',
    shortLabel: 'Measures',
    description: 'UK £/p coins & change, analogue clocks, time, length, mass & perimeter',
    visualSummary: 'UK coins, analogue clocks & rulers',
  },
  shape_space: {
    label: 'Shape & Space',
    shortLabel: 'Shape & Space',
    description: '2D polygons, 3D solids, faces, edges, vertices, angles & symmetry',
    visualSummary: '2D shapes, 3D solids & angle diagrams',
  },
  handling_data: {
    label: 'Handling Data',
    shortLabel: 'Handling Data',
    description: 'Reading bar charts, comparing totals, range & calculating averages',
    visualSummary: 'Labelled bar charts & data tables',
  },
  mixed: {
    label: 'Mixed Challenge',
    shortLabel: 'Mixed',
    description: 'Balanced NI Curriculum practice drawn across all four maths strands',
    visualSummary: 'All curriculum visual aids combined',
  },
};

export const LEVEL_LABELS: Record<DifficultyLevel, string> = {
  1: 'Level 1 · Foundations',
  2: 'Level 2 · Building',
  3: 'Level 3 · Confident',
  4: 'Level 4 · Extending',
  5: 'Level 5 · Mastery',
};
