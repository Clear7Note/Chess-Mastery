/**
 * Pure helpers for the AI coach. Nothing here talks to a model: these functions build the checked
 * facts the model is given, and verify what the model says before it reaches the learner.
 */
import { Chess, normSan, playLine, tryChess, formatLine } from '../src/chess/core';
import { positionFacts } from '../src/chess/insight';
import { PIECE_NAME } from '../src/chess/core';

export interface CheckedVariation { label: string; moves: string[]; valid: boolean; error?: string; evalText?: string }

/** Validate model-proposed variations against the rules. Invalid lines are kept but flagged, never shown as playable. */
export function validateVariations(fen: string, vars: { label: string; moves: string[] }[]): CheckedVariation[] {
  return vars.slice(0, 6).map((v) => {
    const moves = v.moves.map((m) => m.trim()).filter(Boolean).slice(0, 16);
    if (!moves.length) return { label: v.label, moves, valid: false, error: 'Empty line.' };
    const r = playLine(fen, moves);
    if (!r.ok) return { label: v.label, moves, valid: false, error: r.error };
    return { label: v.label, moves: r.moves.map((m) => m.san), valid: true };
  });
}

const SAN_RE = /\b(O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8][+#]?|[a-h]x[a-h][1-8](?:=[QRBN])?[+#]?|[a-h][18]=[QRBN][+#]?)(?![a-zA-Z0-9])/g;

/**
 * Find move-like tokens in free text that cannot be tied to the board: they are neither legal in the
 * root position nor part of any line that was checked. Bare squares ("e4") are ignored because prose
 * uses them for squares as well as pawn moves.
 */
export function findUnverifiedMoves(text: string, fen: string, checkedLines: string[][]): string[] {
  const c = tryChess(fen);
  if (!c) return [];
  const legal = new Set(c.moves().map(normSan));
  const known = new Set<string>();
  for (const line of checkedLines) for (const m of line) known.add(normSan(m));
  const out = new Set<string>();
  for (const m of text.matchAll(SAN_RE)) {
    const tok = normSan(m[1]);
    if (legal.has(tok) || known.has(tok)) continue;
    out.add(m[1]);
  }
  return [...out];
}

/** A compact, factual description of the position, computed by code. The model must build on this rather than guess. */
export function positionBrief(fen: string): string {
  const f = positionFacts(fen);
  const c = tryChess(fen);
  if (!f || !c) return 'Position could not be parsed.';
  const side = (x: 'w' | 'b') => (x === 'w' ? 'White' : 'Black');
  const lines: string[] = [];
  lines.push(`Side to move: ${side(f.turn)}${f.inCheck ? ' (in check)' : ''}.`);
  lines.push(`Material (pawn units): White ${f.material.w}, Black ${f.material.b}.`);
  const board: string[] = [];
  for (const col of ['w', 'b'] as const) {
    const ps: string[] = [];
    for (const row of c.board()) for (const p of row) if (p && p.color === col) ps.push(`${p.type === 'p' ? '' : p.type.toUpperCase()}${p.square}`);
    board.push(`${side(col)}: ${ps.join(' ')}`);
  }
  lines.push(`Pieces. ${board.join('. ')}.`);
  for (const col of ['w', 'b'] as const) {
    const loose = f.loose[col].filter((l) => l.loss > 0);
    if (loose.length) lines.push(`${side(col)} pieces that can be won right now: ${loose.map((l) => `${PIECE_NAME[l.type]} ${l.square} (about ${l.loss})`).join(', ')}.`);
    const undefended = f.loose[col].filter((l) => l.loss === 0);
    if (undefended.length) lines.push(`${side(col)} undefended pieces: ${undefended.map((l) => `${PIECE_NAME[l.type]} ${l.square}`).join(', ')}.`);
    const th = f.threats[col].slice(0, 4);
    if (th.length) lines.push(`If ${side(col)} could move now, threats include: ${th.map((t) => t.text).join('; ')}.`);
    if (f.pins[col].length) lines.push(`${side(col)} pieces pinned to the king: ${f.pins[col].map((p) => `${p.pinned} (by ${p.by})`).join(', ')}.`);
    lines.push(`${side(col)}: ${f.developed[col]} minor pieces developed, king ${f.castled[col] === true ? 'castled' : f.castled[col] === false ? 'still on its starting square' : 'has moved'}.`);
  }
  return lines.join('\n');
}

export const HINT_POLICY: Record<number, string> = {
  0: 'The learner is not solving an exercise. Explain freely, but still prefer one guiding question before a full answer when they are trying to work something out.',
  1: 'HINT LEVEL 1 of 4. The learner is solving. Do NOT name the move, the piece to move, or the target square. Direct their attention to a feature of the position (a king, a line, an undefended piece) with a question.',
  2: 'HINT LEVEL 2 of 4. Do NOT name the move. You may name the motif or concept involved and the area of the board.',
  3: 'HINT LEVEL 3 of 4. You may name the candidate piece or a candidate move to examine, but do not give the follow-up line. Ask them to calculate what happens next.',
  4: 'HINT LEVEL 4 of 4. Give the full answer with the reasoning, the main line, and why the natural alternatives fail.',
};

export function lineText(fen: string, sans: string[]) { return formatLine(fen, sans); }
export { Chess };
