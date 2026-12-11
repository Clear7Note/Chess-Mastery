/**
 * Versioned lesson content schema (v1).
 *
 * Lessons are plain data: no UI code, no functions. The lesson player renders any lesson that
 * satisfies this schema, the validator checks every position/move/annotation, and new lessons can
 * be added (or loaded as JSON in the Content Studio) without touching the application.
 */
export const CONTENT_SCHEMA_VERSION = 1;

export type BandId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** How a candidate move is judged. Several moves may share "best"/"good": chess rarely has one right answer. */
export type Verdict = 'best' | 'good' | 'playable' | 'inferior' | 'mistake' | 'wrong-plan';

/** Error taxonomy shared by lesson feedback and game review (observed mistakes, not inferred motives). */
export type MistakeTag =
  | 'tactical-oversight' | 'hanging-piece' | 'missed-threat' | 'calculation' | 'candidate-generation'
  | 'opening-principle' | 'positional-evaluation' | 'premature-attack' | 'passive-play' | 'wrong-exchange'
  | 'pawn-structure' | 'pawn-break' | 'coordination' | 'king-safety' | 'missed-plan' | 'endgame-technique'
  | 'time-management' | 'conversion' | 'counterplay';

/** One synchronized teaching sentence: when it is on screen, exactly its annotations are on the board. */
export interface Beat { text: string; ann?: string[] }

export interface AltMove { san: string; verdict: Verdict; text: string; line?: string }

/** Structured move explanation (section "move explanation engine"). Every field is optional except `quick`. */
export interface MoveExplanation {
  quick: string;            // quick intuition
  purpose?: string;         // immediate purpose
  strategic?: string;       // long-term purpose
  changes?: string;         // positional consequences
  tactics?: string;         // tactical consequences
  opponent?: string;        // opponent's perspective
  alternatives?: AltMove[]; // other candidates and how they compare
  pattern?: string;         // what should trigger this idea in future
  exceptions?: string;      // when it fails
  thinking?: string;        // how to find it yourself
  deep?: { text?: string; lines?: { name: string; moves: string; verdict: string }[] };
}

interface StepBase {
  id?: string;
  title?: string;
  /** Start position: a FEN, or a move list from the initial position ("1.e4 e5 2.Nf3"). Omit to continue from the previous step. */
  fen?: string;
  orient?: 'w' | 'b';
  /** Narrative shown sentence by sentence, each with its own annotations. */
  beats?: Beat[];
  /** Concept id credited when this step is answered (defaults to the lesson's first concept). */
  concept?: string;
  /** Marks a transfer test on an unfamiliar position (weighs more as mastery evidence). */
  transfer?: boolean;
}

export interface ExplainStep extends StepBase { kind: 'explain' }
export interface ObserveStep extends StepBase { kind: 'observe' }
export interface DemoStep extends StepBase { kind: 'demo'; move: string; after: Beat[]; ex?: MoveExplanation; reply?: { move: string; beats: Beat[] }; /** the demonstrated move is a deliberate mistake (shown to be punished) */ bad?: boolean; /** skip the engine check for a judgement-call move explained in the text */ check?: 'none' }
export interface SequenceStep extends StepBase { kind: 'sequence'; moves: { san: string; text?: string; ann?: string[] }[] }
export interface MoveStep extends StepBase {
  kind: 'move';
  prompt: string;
  accept: { san: string; text: string; grade?: 'best' | 'good' }[];
  /** `soft`: a judgement of principle rather than a punishable error (the engine barely objects); shown as "playable, but…" */
  wrong?: { san: string; text: string; tag?: MistakeTag; line?: string; soft?: boolean }[];
  otherwise?: string;
  /** progressive hints: 1 = where to look, 2 = the concept, 3 = candidate moves, 4 = the solution line is revealed by the player */
  hints: string[];
  ex?: MoveExplanation;
  reply?: { move: string; beats: Beat[] };
  /** engine verification policy: unique = accepted moves must clearly beat everything else; top = must be among the best; none = judgement call (explained in text) */
  check?: 'unique' | 'top' | 'none';
  mateIn?: number;
  /** hide all teaching overlays while solving (independent exercise) */
  bare?: boolean;
  /** check this step at a deeper search than the standard one, for positions whose compensation a shallow search does not see (never shallower) */
  depth?: number;
}
export interface SquaresStep extends StepBase {
  kind: 'squares'; prompt: string; what: 'squares' | 'pieces';
  answer: string[]; /** when set, any `need` of the answers suffice */ need?: number;
  right: string; wrongText: string; revealAnn?: string[]; hints?: string[];
}
export interface ChoiceStep extends StepBase { kind: 'choice'; prompt: string; multi?: boolean; options: { text: string; correct?: boolean; why: string }[]; hints?: string[] }
export interface ReasonStep extends StepBase { kind: 'reason'; prompt: string; ideas: { label: string; keywords: string[] }[]; model: string }
export interface CandidatesStep extends StepBase { kind: 'candidates'; prompt: string; moves: (AltMove & { ann?: string[] })[]; /** check the verdicts at a deeper search than the standard one, as for a move step (never shallower) */ depth?: number }
export interface CalcStep extends StepBase {
  kind: 'calc'; prompt: string; /** moves to visualise without seeing them played */ line: string;
  question: { type: 'choice'; prompt: string; options: { text: string; correct?: boolean; why: string }[] } | { type: 'squares'; prompt: string; answer: string[]; why: string } | { type: 'move'; prompt: string; accept: string[]; why: string };
  reveal: Beat[];
}
export interface PlayStep extends StepBase {
  kind: 'play'; prompt: string;
  goal: { type: 'mate' | 'promote' | 'win-material' | 'draw' | 'hold'; maxMoves?: number; material?: number };
  tips?: string[]; debrief: string;
}
export interface ReviewStep extends StepBase { kind: 'review'; principle: string; points: string[]; exceptions?: string[] }

export type Step = ExplainStep | ObserveStep | DemoStep | SequenceStep | MoveStep | SquaresStep | ChoiceStep | ReasonStep | CandidatesStep | CalcStep | PlayStep | ReviewStep;
export type StepKind = Step['kind'];

export const STEP_LABEL: Record<StepKind, string> = {
  explain: 'Concept', observe: 'Observe', demo: 'Demonstration', sequence: 'Sequence', move: 'Your move', squares: 'Find on the board',
  choice: 'Question', reason: 'Explain your thinking', candidates: 'Compare candidates', calc: 'Visualise', play: 'Play it out', review: 'Principle',
};
export const INTERACTIVE_KINDS: StepKind[] = ['move', 'squares', 'choice', 'reason', 'calc', 'play'];

export type ReviewStatus = 'ai-authored-engine-verified' | 'human-reviewed' | 'draft';

export interface Lesson {
  schema: 1;
  id: string;
  band: BandId;
  module: string;
  order: number;
  title: string;
  summary: string;
  objectives: string[];
  /** concept ids from the concept catalogue; the first is the primary concept */
  concepts: string[];
  prerequisites: string[];
  minutes: number;
  difficulty: 1 | 2 | 3;
  steps: Step[];
  misconceptions?: { myth: string; reality: string }[];
  takeaways: string[];
  /** practice-bank themes used for the follow-up drill */
  practice?: { themes: string[]; count: number; note?: string };
  related?: string[];
  review: ReviewStatus;
  source?: string;
}

export interface ModuleDef {
  id: string; band: BandId; order: number; title: string; goal: string;
  /** chapter outline; chapters with a lessonId are playable, the rest are honest "planned" entries */
  chapters: { title: string; description: string; lessonId?: string; concepts?: string[] }[];
}

export interface BandDef {
  id: BandId; range: string; from: number; to: number; title: string; tagline: string;
  prerequisites: string[]; objectives: string[]; patterns: string[];
  tactical: string[]; strategic: string[]; calculation: string[]; endgame: string[]; practical: string[];
  assessment: string[]; competencies: string[];
  /** available: every chapter has a lesson. partial: at least one whole module is written, the rest is outlined. outlined: no lessons yet. */
  status: 'available' | 'partial' | 'outlined';
}

/** Mastery categories used across the profile, diagnostics and analytics. */
export const CATEGORIES = [
  { id: 'tactics', name: 'Tactical recognition' }, { id: 'calculation', name: 'Calculation' }, { id: 'awareness', name: 'Board awareness' },
  { id: 'openings', name: 'Opening understanding' }, { id: 'evaluation', name: 'Positional evaluation' }, { id: 'planning', name: 'Strategic planning' },
  { id: 'pawns', name: 'Pawn structures' }, { id: 'coordination', name: 'Piece coordination' }, { id: 'attack', name: 'Attack' },
  { id: 'defense', name: 'Defence' }, { id: 'endgames', name: 'Endgame knowledge' }, { id: 'decisions', name: 'Practical decisions' }, { id: 'time', name: 'Time management' },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]['id'];

export interface Concept { id: string; name: string; category: CategoryId; band: BandId; blurb: string }
