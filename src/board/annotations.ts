/**
 * Board annotation language.
 *
 * Lessons describe annotations with compact strings so content stays readable:
 *   "G:g1>f3"        green arrow g1→f3            "R:e5"          red square e5
 *   "Y:d4,e4,d5,e5"  several squares              "G@f3"          ring around the piece on f3
 *   "P:f1>c4>f7"     chained plan arrows          'Y:d5"outpost"' square with a text label
 * Computed overlays are resolved against the actual position, so they can never disagree with the board:
 *   "ctrl:f3"  squares the piece on f3 controls   "mob:c1"  squares a piece can really go to
 *   "atk:e5"   arrows from every attacker of e5   "def:e5"  arrows from every defender of e5
 *   "esc:b"    the black king's escape squares    "hang:w"  white pieces that can be won
 *   "loose:w"  white pieces nobody defends        "pin:b"   absolute pins against Black
 *   "file:e"   highlight a file                   "pawns:w" highlight White's pawn skeleton
 *
 * Tones (colour is always paired with an icon/pattern so it is never the only signal):
 *   G good ✓ · R danger ! · B control • · Y key ★ · P plan ◆
 */
import { Chess, FILES, RANKS, findKing, other, pieces, tryChess, type Color, type Square } from '../chess/core';
import { absolutePins, enPrise, kingEscape, loosePieces, mobility, pieceAttacks } from '../chess/insight';

export type Tone = 'good' | 'danger' | 'control' | 'key' | 'plan';
export const TONE_ICON: Record<Tone, string> = { good: '✓', danger: '!', control: '•', key: '★', plan: '◆' };
export const TONE_MEANING: Record<Tone, string> = {
  good: 'Constructive idea, improvement or target',
  danger: 'Threat, danger or mistake',
  control: 'Controlled squares and piece activity',
  key: 'Critical square or key observation',
  plan: 'Plan or future manoeuvre',
};

export type Prim =
  | { k: 'square'; sq: Square; tone: Tone; label?: string; icon?: string }
  | { k: 'arrow'; from: Square; to: Square; tone: Tone; label?: string }
  | { k: 'ring'; sq: Square; tone: Tone }
  | { k: 'dot'; sq: Square; tone: Tone };

const TONES: Record<string, Tone> = { G: 'good', R: 'danger', B: 'control', Y: 'key', P: 'plan' };
const SQ = /^[a-h][1-8]$/;

export interface ResolveResult { prims: Prim[]; errors: string[] }

export function resolveAnnotations(specs: string[] | undefined, fen: string): ResolveResult {
  const prims: Prim[] = [];
  const errors: string[] = [];
  if (!specs?.length) return { prims, errors };
  const c = tryChess(fen);
  for (const raw of specs) {
    const spec = raw.trim();
    let label: string | undefined;
    let body = spec;
    const lm = spec.match(/^(.*?)"(.*)"$/);
    if (lm) { body = lm[1]; label = lm[2]; }

    const ring = body.match(/^([GRBYP])@(.+)$/);
    if (ring) {
      for (const s of ring[2].split(',')) { if (SQ.test(s)) prims.push({ k: 'ring', sq: s as Square, tone: TONES[ring[1]] }); else errors.push(`Bad square in "${spec}"`); }
      continue;
    }
    const m = body.match(/^([A-Za-z]+):(.*)$/);
    if (!m) { errors.push(`Unrecognised annotation "${spec}"`); continue; }
    const [, head, rest] = m;
    if (TONES[head]) {
      const tone = TONES[head];
      for (const part of rest.split(',')) {
        if (part.includes('>')) {
          const chain = part.split('>');
          if (!chain.every((s) => SQ.test(s))) { errors.push(`Bad arrow in "${spec}"`); continue; }
          for (let i = 0; i < chain.length - 1; i++) prims.push({ k: 'arrow', from: chain[i] as Square, to: chain[i + 1] as Square, tone, label: i === chain.length - 2 ? label : undefined });
        } else if (SQ.test(part)) prims.push({ k: 'square', sq: part as Square, tone, label });
        else errors.push(`Bad square "${part}" in "${spec}"`);
      }
      continue;
    }
    if (!c) { errors.push(`Cannot resolve "${spec}" on an invalid position`); continue; }
    const args = rest.split(':');
    switch (head) {
      case 'ctrl': {
        for (const s of args[0].split(',')) {
          if (!c.get(s as Square)) { errors.push(`ctrl: no piece on ${s}`); continue; }
          prims.push({ k: 'ring', sq: s as Square, tone: 'control' });
          for (const t of pieceAttacks(c, s as Square)) prims.push({ k: 'dot', sq: t, tone: 'control' });
        }
        break;
      }
      case 'mob': {
        const s = args[0] as Square;
        if (!c.get(s)) { errors.push(`mob: no piece on ${s}`); break; }
        prims.push({ k: 'ring', sq: s, tone: 'control' });
        for (const t of mobility(c, s)) prims.push({ k: 'dot', sq: t, tone: 'control' });
        break;
      }
      case 'atk': case 'def': {
        const s = args[0] as Square;
        const occupant = c.get(s);
        const owner: Color | undefined = (args[1] as Color) ?? occupant?.color;
        if (!owner) { errors.push(`${head}: empty square ${s} needs a colour, e.g. ${head}:${s}:w`); break; }
        const by = head === 'atk' ? (args[1] ? (args[1] as Color) : other(owner)) : owner;
        const list = c.attackers(s, by);
        for (const a of list) prims.push({ k: 'arrow', from: a, to: s, tone: head === 'atk' ? 'danger' : 'good' });
        break;
      }
      case 'esc': {
        const col = args[0] as Color;
        const k = findKing(c, col);
        if (k) prims.push({ k: 'ring', sq: k, tone: 'key' });
        for (const e of kingEscape(c, col)) {
          if (e.state === 'free' || e.state === 'capture') prims.push({ k: 'square', sq: e.square, tone: 'key', icon: '→' });
          else if (e.state === 'attacked') prims.push({ k: 'square', sq: e.square, tone: 'danger', icon: '✕' });
        }
        break;
      }
      case 'hang': for (const l of enPrise(c, args[0] as Color)) prims.push({ k: 'ring', sq: l.square, tone: 'danger' }, { k: 'square', sq: l.square, tone: 'danger' }); break;
      case 'loose': for (const l of loosePieces(c, args[0] as Color)) prims.push({ k: 'ring', sq: l.square, tone: l.status === 'undefended' ? 'key' : 'danger' }); break;
      case 'pin': for (const p of absolutePins(c, args[0] as Color)) { const k = findKing(c, args[0] as Color)!; prims.push({ k: 'arrow', from: p.by, to: k, tone: 'danger' }, { k: 'ring', sq: p.pinned, tone: 'danger' }); } break;
      case 'file': for (const f of args[0].split(',')) for (const r of RANKS) prims.push({ k: 'square', sq: (f + r) as Square, tone: (TONES[args[1]] ?? 'control') as Tone, icon: '' }); break;
      case 'rank': for (const f of FILES) prims.push({ k: 'square', sq: (f + args[0]) as Square, tone: (TONES[args[1]] ?? 'control') as Tone, icon: '' }); break;
      case 'pawns': for (const p of pieces(c, args[0] as Color)) if (p.type === 'p') prims.push({ k: 'ring', sq: p.square, tone: 'plan' }); break;
      default: errors.push(`Unknown annotation kind "${head}" in "${spec}"`);
    }
  }
  return { prims: dedupe(prims), errors };
}

function dedupe(prims: Prim[]): Prim[] {
  const seen = new Set<string>();
  return prims.filter((p) => { const k = JSON.stringify(p); if (seen.has(k)) return false; seen.add(k); return true; });
}

/** Controlled-square overlay for a whole side (optional "activity map"). */
export function sideControlPrims(c: Chess, color: Color): Prim[] {
  const set = new Set<Square>();
  for (const p of pieces(c, color)) for (const s of pieceAttacks(c, p.square)) set.add(s);
  return [...set].map((sq) => ({ k: 'dot', sq, tone: color === 'w' ? 'control' : 'danger' }) as Prim);
}
