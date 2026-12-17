export type Kind = "mc" | "fill" | "type" | "bug" | "order";

export type Item = {
  id: string;
  u: string;
  k: Kind;
  q: string;
  code?: string;
  opts?: string[];
  /** Correct option text, blank pieces joined by `;;`, typed text, or 1-based bug line. Omitted for order. */
  ans?: string;
  accept?: string[];
  chips?: string[];
  /** Bug lines, or order lines already in the correct order. */
  lines?: string[];
  why: string;
  hint: string;
};

export type Tip = { u: string; title: string; code?: string; out?: string; note: string };

export type Unit = { id: string; n: number; name: string; icon: string; blurb: string };

export type Rec = { box: number; due: number; seen: number; right: number; wrong: number; miss: boolean };

export type Day = { n: number; xp: number };

export type Save = {
  v: number;
  xp: number;
  sessions: number;
  perfect: number;
  streak: number;
  best: number;
  lastDay: string;
  days: Record<string, Day>;
  rec: Record<string, Rec>;
  tips: Record<string, boolean>;
};

export type Mode = "quick" | "challenge" | "review" | "unit";

export type Step = { kind: "tip"; tip: Tip; idx: number } | { kind: "q"; item: Item; review: boolean };

export type Result = { id: string; ok: boolean; review: boolean };

export type Session = {
  mode: Mode;
  unit?: string;
  steps: Step[];
  pos: number;
  results: Result[];
  earned: number;
  startedXp: number;
};

export type Finished = {
  mode: Mode;
  total: number;
  correct: number;
  earned: number;
  bonus: number;
  perfect: boolean;
  streak: number;
  streakUp: boolean;
  levelUp: boolean;
  level: number;
  missed: Item[];
};

export type GradeState = {
  picked: number | null;
  blanks: string[];
  typed: string;
  order: number[];
  typedMode: boolean;
};
