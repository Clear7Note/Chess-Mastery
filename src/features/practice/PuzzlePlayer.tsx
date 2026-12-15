import { useEffect, useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, formatLine, tryChess, tryMove, uciLineToSan, uciOf, type Square } from '../../chess/core';
import { describeChange, whatChanged } from '../../chess/insight';
import { positionalFactsFor } from '../../chess/positional';
import { CONCEPT_BY_ID } from '../../content/concepts';
import { describeDefence, METHOD_NAME } from '../../chess/defence';
import { describeAttackMove } from '../../chess/attack';
import { formationLead, formationSquares, planOfMover } from '../../chess/formations';
import { deficitText, unlikeText } from '../../chess/materialText';
import { CLOCK_BUDGET, MASTER_GAME, conceptOf, mainTheme, masterWhere, themeLabel, type Puzzle } from '../../content/practice';
import { getEngine } from '../../engine/browser';
import { judgeMove } from '../../engine/judge';
import { formatScore, scoreFor } from '../../engine/uci';
import { useLearner } from '../../learning/store';
import { Icon, Rich } from '../../ui/kit';
import { ReplayBar, plyLabel, plyLast, plyOf, type ReplayPly } from '../../ui/Replay';
import { ExplorePanel, useExplorer } from '../explore/Explore';
import { HintBar } from '../lesson/common';

/** what is said after a position of the advanced tactics module, by kind */
const ADV_WHY: Record<string, { head: string; text: string }> = {
  'quiet-win': { head: 'A quiet move:', text: 'the winning move was neither a capture nor a check, and every capture and check was clearly worse.' },
  zwischenzug: { head: 'A move in between:', text: 'the recapture could wait, and the move played first changed what the recapture was worth.' },
  refute: { head: 'A refutation:', text: 'the opponent’s last move looked strong and had one hole. Only this reply finds it.' },
  'multi-sac': { head: 'A sacrifice that takes time:', text: 'the material did not come back at once, and each of your moves was the only one.' },
  'defend-deep': { head: 'Two only-moves:', text: 'nothing was to be won. One move held, and after the best reply one move held again.' },
};

type ExpertSub = NonNullable<Puzzle['sub']>;
const EXPERT_HEAD: Record<ExpertSub, string> = {
  order: 'The same two moves, the other order:', retake: 'Two captures on one square:', 'tension-keep': 'Better not to exchange the pawns:', 'tension-release': 'This was the moment to exchange the pawns:',
  'swap-keep': 'The exchange was better avoided:', 'swap-make': 'This was the exchange to make:',
};
const EXPERT_OTHER: Record<ExpertSub, string> = {
  order: 'After the other move first,', retake: 'After the other capture,', 'tension-keep': 'After the best exchange of pawns,', 'tension-release': 'After the best move that does not exchange them,',
  'swap-keep': 'After the best exchange of pieces,', 'swap-make': 'After the best move that avoids the exchange,',
};
const EXPERT_FOOT: Record<ExpertSub, string> = {
  order: 'The right order is the engine’s first choice and worth 2.5 pawns or more; the other order leaves 0.8 or less.',
  retake: 'The engine’s first choice is one of two captures on the same square; the other is 0.8 to 3.5 pawns worse, with the same material after either and for the four moves that follow.',
  'tension-keep': 'A pawn of each side attacks the other. The engine’s first choice is neither a capture nor a check, and every exchange of pawns is 0.7 of a pawn or more worse without losing material.',
  'tension-release': 'A pawn of each side attacks the other. The engine’s first choice is the pawn capture, the opponent takes back, and every move that does not exchange them is 0.7 of a pawn or more worse.',
  'swap-keep': 'Material is level and the mover is 0.5 to 1.9 pawns better. The engine’s first choice is neither a capture nor a check, and every exchange of equal pieces is 0.7 of a pawn or more worse without losing material.',
  'swap-make': 'Material is level and the mover is 0.5 to 1.9 pawns better. The engine’s first choice is an exchange of equal pieces, the opponent takes back, and the best other move is 0.7 of a pawn or more worse.',
};
const expertScore = (cp: number) => (Math.abs(cp) >= 1400 ? (cp > 0 ? 'winning by force' : 'losing by force') : Math.abs(cp) < 30 ? 'level' : `${cp > 0 ? 'better' : 'worse'} by about ${(Math.abs(cp) / 100).toFixed(1)}`);

export interface ItemResult { ok: boolean; firstTry: boolean; hints: number; ms: number }

const sideName = (fen: string) => (fen.split(' ')[1] === 'b' ? 'Black' : 'White');

/**
 * Solve one practice position. The solution comes from engine search; a different move that the
 * engine rates as equally good is accepted rather than marked wrong.
 */
/** the engine's count in words, from the mover's side: "leaves about 0.3", "leaves nothing", "leaves you about 0.4 worse" (or, with `has`, "better by about 0.4 pawns", "level", "worse by about 0.2 pawns") */
function scoreWords(cp: number, has = false): string {
  const x = (Math.abs(cp) / 100).toFixed(1);
  if (has) return cp >= 15 ? `better by about ${x} pawns` : cp <= -15 ? `worse by about ${x} pawns` : 'level';
  return cp >= 15 ? `leaves about ${x}` : cp <= -15 ? `leaves you about ${x} pawns worse` : 'leaves nothing';
}
export function PuzzlePlayer({ puzzle, showTheme, prompt, onResult, onNext, nextLabel = 'Next position' }: {
  puzzle: Puzzle; showTheme: boolean; prompt?: string; onResult: (r: ItemResult) => void; onNext: () => void; nextLabel?: string;
}) {
  const engineOn = useLearner((s) => s.settings.engineInLessons);
  const addNote = useLearner((s) => s.addNote);
  // the move that led to the position, when it is known: the blunder before a tactic, or the threat before a defence
  const lead = useMemo(() => (puzzle.pre ? { fen: puzzle.pre.fen, move: puzzle.pre.blunder } : puzzle.last ?? null), [puzzle]);
  const leadSan = useMemo(() => (lead ? uciLineToSan(lead.fen, [lead.move])[0] : undefined), [lead]);
  const [fen, setFen] = useState(lead ? lead.fen : puzzle.fen);
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const [idx, setIdx] = useState(0);
  const [status, setStatus] = useState<'intro' | 'solving' | 'solved' | 'shown'>(lead ? 'intro' : 'solving');
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState(0);
  const [fb, setFb] = useState<{ type: 'ok' | 'no' | 'alt' | 'info'; title: string; text: string; line?: string[]; lineFen?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  // every move made on the board, in order, so that a finished position can be stepped through; `at` is the entry looked at (null: the last)
  const [played, setPlayed] = useState<ReplayPly[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const ex = useExplorer();
  const t0 = useRef(Date.now());
  // clock drill: seconds shown while solving, and the time of the first move
  const [secs, setSecs] = useState(0);
  const [spent, setSpent] = useState<number | null>(null);
  const reported = useRef(false);
  const ticket = useRef(0);
  const solver = puzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const theme = mainTheme(puzzle);
  const concept = CONCEPT_BY_ID[conceptOf(puzzle)];
  const solutionSan = useMemo(() => uciLineToSan(puzzle.fen, puzzle.solution), [puzzle]);
  const firstMove = puzzle.solution[0];

  // the replay: the position before the opponent's last move when it is known, the position asked about, then the moves made
  const plies = useMemo<ReplayPly[]>(() => {
    const base: ReplayPly[] = lead && leadSan
      ? [{ fen: lead.fen, label: 'Before' }, { fen: puzzle.fen, label: plyLabel(lead.fen, leadSan), from: lead.move.slice(0, 2) as Square, to: lead.move.slice(2, 4) as Square }]
      : [{ fen: puzzle.fen, label: 'Position' }];
    return [...base, ...played];
  }, [lead, leadSan, puzzle, played]);
  const finished = status === 'solved' || status === 'shown';
  const shown = finished && at !== null && plies[at] ? { fen: plies[at].fen, last: plyLast(plies[at]) } : { fen, last };

  // show the opponent's last move first: "what changed?" is the first question of every position
  useEffect(() => {
    if (!lead) return;
    const t = setTimeout(() => {
      setFen(puzzle.fen);
      setLast({ from: lead.move.slice(0, 2) as Square, to: lead.move.slice(2, 4) as Square });
      setStatus('solving'); t0.current = Date.now();
    }, 900);
    return () => clearTimeout(t);
  }, [puzzle, lead]);

  const report = (ok: boolean) => {
    if (reported.current) return;
    reported.current = true;
    onResult({ ok, firstTry: attempts === 0, hints, ms: Date.now() - t0.current });
  };
  const finishSolved = (title: string, text: string, type: 'ok' | 'alt' = 'ok') => { setStatus('solved'); setFb({ type, title, text }); report(true); };

  useEffect(() => {
    if (puzzle.kind !== 'clock' || status !== 'solving' || spent !== null) return;
    const t = setInterval(() => setSecs(Math.floor((Date.now() - t0.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [puzzle, status, spent]);

  const apply = (from: string, uci: string): string => {
    const c = new Chess(from);
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    setFen(c.fen()); setLast({ from: m.from, to: m.to });
    setPlayed((list) => [...list, plyOf(m)]);
    return c.fen();
  };

  const onMove = (bm: BoardMove) => {
    if (ex.active) { ex.play(bm); return; }
    // a finished position stays open: a move from whichever position is shown starts a side line
    if (status === 'solved' || status === 'shown') { ex.start(shown.fen, bm); return; }
    if (status !== 'solving' || busy) return;
    const c = tryChess(fen)!;
    const m = tryMove(c, bm);
    if (!m) return;
    const uci = uciOf(m);
    const expected = puzzle.solution[idx];
    const sameMove = uci === expected || (uci.slice(0, 4) === expected.slice(0, 4) && !expected[4]);
    if (puzzle.kind === 'clock' && spent === null) setSpent(Date.now() - t0.current);
    // a routine position of the clock drill: every move the bank rates with the first choice is right
    if (puzzle.kind === 'clock' && puzzle.flat && !sameMove && puzzle.okMoves?.includes(uci)) {
      apply(fen, uci);
      finishSolved(`${m.san}: one of several`, `The engine rates this move with its first choice, ${solutionSan[0]}. Either was right.`, 'alt');
      return;
    }
    if (sameMove || c.isCheckmate()) {
      const after = apply(fen, uci);
      const done = idx + 1 >= puzzle.solution.length || c.isCheckmate();
      if (done) { finishSolved(c.isCheckmate() ? `${m.san}: checkmate` : `${m.san}: solved`, attempts === 0 && hints === 0 ? 'Found unaided on the first attempt.' : 'Solved. Try to find the next one without help.'); return; }
      setBusy(true); setFb({ type: 'ok', title: `${m.san}: right so far`, text: 'Keep going. The line is not finished.' });
      setTimeout(() => { apply(after, puzzle.solution[idx + 1]); setIdx(idx + 2); setBusy(false); }, 550);
      return;
    }
    setAttempts((a) => a + 1);
    if (!engineOn) { setFb({ type: 'no', title: `${m.san} is not the solution`, text: 'Engine checks are off, so this move could not be examined further. Try again or take a hint.' }); return; }
    const my = ++ticket.current;
    setBusy(true); setFb({ type: 'info', title: `Checking ${m.san}…`, text: 'That is not the expected move, so the engine is checking whether it is just as good.' });
    getEngine().then((e) => judgeMove(e, fen, uci, 13)).then((j) => {
      if (my !== ticket.current) return;
      setBusy(false);
      const bothWin = scoreFor(j.best, solver) > 50000 && scoreFor(j.played, solver) > 50000;
      // every sound move counts: equal within a small margin, or still decisively winning and only a little behind the engine's first choice
      const stillWinning = scoreFor(j.played, solver) >= 400 && j.loss <= 120;
      if (j.loss <= 40 || bothWin || stillWinning) {
        setAttempts((a) => Math.max(0, a - 1));
        apply(fen, uci);
        finishSolved(`${m.san} also works`, j.loss <= 40 || bothWin ? `The engine rates your move as good as the expected ${solutionSan[idx]} (${formatScore(j.played)} against ${formatScore(j.best)}). It counts as solved.` : `Your move also wins clearly (${formatScore(j.played)}). The engine's first choice was ${solutionSan[idx]} (${formatScore(j.best)}). It counts as solved.`, 'alt');
        return;
      }
      const line = uciLineToSan(fen, j.played.pv.slice(0, 5));
      setFb({ type: 'no', title: `${m.san} is not it`, text: `After ${formatLine(fen, line)} the evaluation is ${formatScore(j.played)}; the best move keeps ${formatScore(j.best)}. Look again.`, line, lineFen: fen });
    }).catch(() => { if (my === ticket.current) { setBusy(false); setFb({ type: 'no', title: `${m.san} is not the solution`, text: 'The engine was unavailable, so the move could not be checked further.' }); } });
  };

  const reveal = () => {
    // play the remaining solution on the board
    let f = fen;
    for (let i = idx; i < puzzle.solution.length; i++) f = apply(f, puzzle.solution[i]);
    setStatus('shown');
    setFb({ type: 'info', title: `The solution was ${formatLine(puzzle.fen, solutionSan)}`, text: 'Step through it with “Explore the solution” and ask yourself which feature of the position should have pointed you to it.' });
    report(false);
  };

  const fromSq = firstMove.slice(0, 2);
  const positional = puzzle.kind === 'positional';
  const defence = puzzle.kind === 'defence';
  /** the worse-position drill of the 2000–2200 stage: a defence puzzle in which the mover stays worse after the answer */
  const resist = defence && puzzle.themes.includes('worse-resist');
  const momentum = puzzle.kind === 'momentum';
  const plan = puzzle.kind === 'plan' && !!puzzle.fm;
  const adv = puzzle.kind === 'adv';
  const psac = puzzle.kind === 'psac';
  const hold = puzzle.kind === 'hold';
  const unbal = puzzle.kind === 'unbal';
  const master = puzzle.kind === 'master';
  const expert = puzzle.kind === 'expert';
  const clock = puzzle.kind === 'clock';
  const deep = puzzle.kind === 'deep';
  const first = puzzle.kind === 'first';
  const prevent = puzzle.kind === 'prevent';
  /** the two drills of the first module of the 2200–2400+ stage: a small edge to keep, and compensation to keep */
  const margin = puzzle.kind === 'margin';
  const edge = margin && puzzle.themes[0] === 'small-edge';
  const kept = margin && puzzle.themes[0] === 'kept-comp';
  /** the drill of the second module of the 2200–2400+ stage: the move a short search plays is wrong */
  const shortK = puzzle.kind === 'short';
  const PIECE = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' } as const;
  const planPiece = plan ? ({ p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' } as const)[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p'] : '';
  const HOW: Record<NonNullable<Puzzle['how']>, string> = {
    check: 'The saving move is a **check**: a threat of your own that has to be answered first.', capture: 'The saving move is a **capture**: remove the piece that does the damage.',
    king: 'The saving move is a **king move**: step out of the line of fire.', block: 'The saving move **blocks** the check: put a piece in the way.',
    quiet: 'The saving move is **quiet**: neither a check nor a capture. It defends, blocks or moves the piece in danger.',
  };
  const hintTexts = shortK ? [
    `Play the short search’s move in your head and look for ${solver === 'w' ? 'Black' : 'White'}’s most forcing replies: checks, captures, and threats that have to be answered. A search to depth 8 looks only a few moves ahead on each side, so what it missed lies a little further on than that.`,
    `The long search’s move is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : edge ? [
    `Nothing is to be won here, and nothing is threatened that loses at once. Ask what ${solver === 'w' ? 'Black' : 'White'} would like to do with a free move to make the game level: an exchange, a pawn move that frees a piece, a square for the king. The move you want keeps that from working, or improves your worst piece first.`,
    `The move is **quiet**: it neither takes nor checks. It is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : kept ? [
    `Do not count the material again: it is not coming back. Name what you have for it (a lead in development, an open line, a king that cannot settle, a piece of his that is shut in) and ask which single move of ${solver === 'w' ? 'Black' : 'White'}’s would take that away.`,
    `The move is **quiet**: it neither takes nor checks. It is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : resist ? [
    `Do not look for a win: there is none. Ask what ${solver === 'w' ? 'Black' : 'White'} would do with a free move, and which of your pieces could stop it or make it cost something.`,
    'The move is **quiet**: it neither takes nor checks, and the piece that moves was not under attack.',
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : defence ? [
    `Start with the threat. If it were ${solver === 'w' ? 'Black' : 'White'} to move, what would happen? Then list every way to meet it: capture the attacker, block the line, move the target, defend it, or make a bigger threat of your own.`,
    HOW[puzzle.how ?? 'quiet'],
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : plan ? [
    `The textbook plan for ${solver === 'w' ? 'White' : 'Black'} in this structure, as a generality: ${planOfMover(puzzle)}`,
    puzzle.brk ? 'The move is a pawn move: one of the thematic pawn breaks of the structure.' : `The move is made by a **${planPiece}**${planPiece === 'pawn' ? ', and it is not one of the standard breaks' : ''}. Ask which piece is doing least for the plan, or which move of the opponent’s you would most like to prevent.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : momentum ? [
    puzzle.deficit
      ? 'You are behind in material, so a quiet game favours your opponent. Ask what your compensation consists of, and what the opponent needs one move to do about it: castle, finish development, close a line, exchange your best piece.'
      : 'Your advantage is one of time or position, and it will not wait. Ask what the opponent needs one move to do: castle, finish development, close a line, bring a piece back. The move you want strikes before that.',
    'The move is not played to win material at once. Look for the move that opens a line, keeps a king where it is, or stops the one move that would free the opponent.',
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : psac ? [
    puzzle.themes[0] === 'exchange-sac'
      ? 'A rook goes for a bishop or a knight, and stays gone. Ask which of the opponent’s smaller pieces holds the position together, and what your rooks are doing on the files they have.'
      : 'A pawn goes and stays gone. Ask which of your pieces has no line or no square, and which pawn of yours is in its way.',
    `The move is made by a **${({ p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' } as const)[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**. The material may be given on this move or left to be taken on the next.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : hold ? [
    `You are ahead in material and need nothing more. Ask what ${solver === 'w' ? 'Black' : 'White'} would do if it were his move: his one active idea is the thing to stop.`,
    `The move is quiet, neither a capture nor a check, and it is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : clock ? [
    'Before any move, decide what kind of position this is. Is anything attacked? Is there a capture or a pawn move that changes the structure? Is either king exposed? If the answer is no three times, it is probably routine.',
    puzzle.flat ? 'Several moves here are of the same value. Choose one by asking which improves your worst piece, and play it.' : 'One move here is clearly better than every other, and it is quiet: neither a capture nor a check. Ask what the opponent is about to do.',
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : prevent ? [
    `Give ${solver === 'w' ? 'Black' : 'White'} the move in your head. He has one quiet move, neither a capture nor a check, that would improve his game by a pawn or more. Find it before you look for your own.`,
    `Your move is quiet too, and it is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**. After it, his move is ${puzzle.gone ? 'no longer possible' : 'still possible and no longer good'}.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : first ? [
    'Both moves are good ideas, so the question is only what the opponent does in between. For each order, play your first move in your head and look for his most annoying reply: a move that stops your second move, or one that makes it worse.',
    'A common reason: one of the two moves can be prevented and the other cannot. Play the one that can be prevented while it is still possible. Another: one move takes away the reply that would spoil the other.',
    `The piece that moves first stands on **${fromSq}** (marked on the board).`,
  ] : deep ? [
    'You are not ahead in material before your third move, so do not look for what the first move takes. List the forcing moves: checks, captures, and threats that must be answered. For each, find the reply you would least like to see, and go on from there.',
    `The first move is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**${puzzle.quiet ? ', and it is neither a capture nor a check' : /x/.test(solutionSan[0] ?? '') ? ', and it is a capture' : ', and it gives check'}${puzzle.sacrifice ? '. After your second move you are behind in material' : ''}. The line has ${Math.ceil(puzzle.solution.length / 2)} moves of yours, with one right move at each turn.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : expert ? [
    puzzle.sub === 'order' ? 'The idea has two moves, and both are legal now. Try each order, and in each find the one move the opponent gets in between. The forcing move goes where he would otherwise have a choice.'
      : puzzle.sub === 'retake' ? 'Two of your pieces can take on the same square. Everything else is the same in both lines, so list only what differs: the line that opens, the square that loses its guard, the piece that leaves its post, the exchange that follows.'
        : puzzle.sub === 'tension-keep' || puzzle.sub === 'tension-release' ? 'An exchange of pawns is two moves, yours and his. What would his recapture do for him? And if he took, what would your recapture do for you?'
          : 'Name what your advantage is made of. Is the piece you could exchange part of his problem or part of your advantage, and what would the recapture change?',
    `The move is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**${/x/.test(solutionSan[0] ?? '') ? ', and it is a capture' : /\+/.test(solutionSan[0] ?? '') ? ', and it gives check' : ', and it is neither a capture nor a check'}.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : master ? [
    `This is a position from a real game, and the move is not a recapture and does not save an attacked piece. Ask the questions of the lesson: what does ${solver === 'w' ? 'Black' : 'White'} want to do next, which of your pieces is doing least, and which pawn move would change the position?`,
    `The move is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**${/x/.test(solutionSan[0] ?? '') ? ', and it is a capture' : /\+/.test(solutionSan[0] ?? '') ? ', and it gives check' : ', and it is neither a capture nor a check'}.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : unbal ? [
    `${unlikeText(puzzle.fen)}. Ask what each kind of piece wants. Rooks want open files and exchanges. Bishops and knights want squares where nothing can attack them. A queen wants loose pieces and an open king.`,
    `The move does not change the material. It is made by a **${PIECE[new Chess(puzzle.fen).get(fromSq as Square)?.type ?? 'p']}**.`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ] : [
    positional
      ? 'No forcing move wins here, so ask the positional questions. Which file has no pawns on it? Which enemy pawn has no pawn to defend it? Which square can no enemy pawn attack? Which of your pieces is doing the least?'
      : `Look at forcing moves first: every check, every capture, every direct threat. Which of ${solver === 'w' ? "Black's" : "White's"} pieces are undefended, or lined up with the king?`,
    `The idea is **${themeLabel(theme).toLowerCase()}**${concept ? `: ${concept.blurb}` : '.'}`,
    `The piece that moves stands on **${fromSq}** (marked on the board).`,
  ];
  const hintAnn = status === 'solving' && hints >= 3 && idx === 0 ? [`Y@${fromSq}`] : [];
  const formAnn = plan && status === 'solving' && idx === 0 ? formationSquares(puzzle.fen, puzzle.fm!).map((sq) => `B:${sq}`) : [];
  const ann = hintAnn.length || formAnn.length ? [...formAnn, ...hintAnn] : undefined;
  const facts = useMemo(() => { if (status === 'solving' || status === 'intro') return []; const r = whatChanged(puzzle.fen, solutionSan[0]); return r ? describeChange(r) : []; }, [status, puzzle, solutionSan]);
  const done = status === 'solved' || status === 'shown';
  const attackWhy = useMemo(() => (done && puzzle.kind === 'attack' ? describeAttackMove(puzzle.fen, puzzle.solution[0]) : null), [done, puzzle]);
  // defensive-chess positions: what was threatened, and by which method the saving move meets it
  const defendHow = useMemo(() => {
    if (!(done && defence && puzzle.method && puzzle.line)) return null;
    const pf = puzzle.fen.split(' '); pf[1] = pf[1] === 'w' ? 'b' : 'w'; pf[3] = '-';
    const passed = pf.join(' ');
    const threat = puzzle.threat ? uciLineToSan(passed, puzzle.threatLine ?? [puzzle.threat]) : [];
    return { name: METHOD_NAME[puzzle.method], text: describeDefence(puzzle.fen, puzzle.line, puzzle.method, puzzle.threat), passed, threat, line: uciLineToSan(puzzle.fen, puzzle.line.slice(0, 6)) };
  }, [done, defence, puzzle]);
  const altLine = useMemo(() => ((defence || momentum || plan || adv || psac || hold || unbal || master || expert || clock || deep || first || prevent || margin || shortK) && done && puzzle.alt ? { sans: uciLineToSan(puzzle.fen, [puzzle.alt, ...(puzzle.altLine ?? [])]) } : null), [defence, momentum, plan, adv, psac, hold, unbal, done, puzzle]);
  const momentumLine = useMemo(() => ((momentum || plan || psac || hold || unbal || master || expert || deep || first || prevent || margin || shortK) && done && puzzle.line ? uciLineToSan(puzzle.fen, puzzle.line) : null), [momentum, plan, psac, hold, unbal, done, puzzle]);
  // the short-search drill: the short search's move with the reply to it, and the first choice at each depth
  const shortWhy = useMemo(() => {
    if (!(shortK && done && puzzle.short && puzzle.ladder)) return null;
    const san = (u: string) => uciLineToSan(puzzle.fen, [u])[0] ?? u;
    const runs: { from: number; to: number; move: string }[] = [];
    for (const l of puzzle.ladder) { const last = runs[runs.length - 1]; if (last && last.move === l.move) last.to = l.depth; else runs.push({ from: l.depth, to: l.depth, move: l.move }); }
    return { sans: uciLineToSan(puzzle.fen, [puzzle.short, ...(puzzle.shortLine ?? [])]), runs: runs.map((r) => ({ ...r, san: san(r.move) })) };
  }, [shortK, done, puzzle]);
  // keep-the-advantage positions: what the opponent would play if the mover passed
  const holdThreat = useMemo(() => {
    if (!(hold && done && puzzle.threat)) return null;
    const pf = puzzle.fen.split(' '); pf[1] = pf[1] === 'w' ? 'b' : 'w'; pf[3] = '-';
    const passed = pf.join(' ');
    return { passed, sans: uciLineToSan(passed, [puzzle.threat, ...(puzzle.threatLine ?? [])]) };
  }, [hold, done, puzzle]);
  // "stop his plan" positions: the quiet move the opponent would play if it were his turn
  const preventWant = useMemo(() => {
    if (!(prevent && done && puzzle.want)) return null;
    const pf = puzzle.fen.split(' '); pf[1] = pf[1] === 'w' ? 'b' : 'w'; pf[3] = '-';
    const passed = pf.join(' ');
    return { passed, sans: uciLineToSan(passed, puzzle.wantLine?.length ? puzzle.wantLine : [puzzle.want]) };
  }, [prevent, done, puzzle]);
  // why a positional position was filed under its theme: the same geometry the bank was built with, read off the board
  const why = useMemo(() => (positional && done ? positionalFactsFor(puzzle.fen, firstMove).map((x) => x.text) : []), [positional, done, puzzle, firstMove]);

  return (
    <div className="trainer" data-testid="puzzle" data-puzzle-id={puzzle.id}>
      <div className="trainer-board">
        <div className="board-box">
          <AnnBoard fen={ex.active && ex.fen ? ex.fen : shown.fen} orientation={solver} interactive={ex.active || finished || (status === 'solving' && !busy)} onMove={onMove}
            lastMove={ex.active ? (ex.lastMove as { from: Square; to: Square } | null) : shown.last} ann={ex.active ? undefined : ann} allowDraw ariaLabel="Practice board" />
        </div>
        {finished && !ex.active && <ReplayBar plies={plies} index={at ?? plies.length - 1} onIndex={setAt} hint="Step back to see each position again. A move you make on the board from any of them opens a side line." />}
      </div>
      <div className="trainer-side">
        {ex.active ? (
          <ExplorePanel ex={ex} engine={engineOn} onExit={ex.exit} exitLabel="Back to the puzzle"
            onSave={(f, line) => { addNote({ section: 'tactics', title: `${themeLabel(theme)}: explored line`, note: line, fen: f, line, tags: [theme], source: `practice:${puzzle.id}` }); }} />
        ) : (
          <div className="card">
            <div className="step-kind">
              <span className="chip accent">{sideName(puzzle.fen)} to move</span>
              <span className="row" style={{ gap: 6 }}>
                {(showTheme || done) && puzzle.themes.slice(0, 3).map((t) => <span key={t} className="chip">{themeLabel(t)}</span>)}
                {!showTheme && !done && <span className="chip">Theme hidden</span>}
              </span>
            </div>
            <div className="prompt" data-testid="prompt">
              {status === 'intro' ? 'Watch the last move…' : prompt ? `${leadSan ? `Your opponent just played ${leadSan}. ` : ''}${prompt}` : (puzzle.pre ? `Your opponent just played ${leadSan ?? 'a move'}. What changed, and how do you take advantage?` : defence ? `Find the one move that holds for ${sideName(puzzle.fen)}.` : puzzle.kind === 'positional' ? `Find the best move for ${sideName(puzzle.fen)}. It is a quiet move, not a capture and not a check: look for the move that improves your position most.` : `Find the strongest move for ${sideName(puzzle.fen)}.`)}
            </div>
            {clock && status !== 'intro' && (
              <p className="small" style={{ margin: '0 0 8px' }} data-testid="clock-timer" data-running={spent === null ? 'yes' : 'no'}>
                <b>Clock:</b> {spent === null ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : `stopped at ${Math.round(spent / 1000)} seconds, when you made your first move`}
              </p>
            )}
            {fb && (
              <div className={`feedback ${fb.type} fade-in`} role="status" data-testid="feedback">
                <b className="tag">{fb.title}</b><Rich text={fb.text} />
                {fb.line && fb.lineFen && !done && <div style={{ marginTop: 6 }}><button className="btn sm" onClick={() => ex.startLine(fb.lineFen!, fb.line!)}>See it on the board</button></div>}
              </div>
            )}
            {status === 'solving' && <div style={{ marginTop: 10 }}><HintBar hints={hintTexts} shown={hints} onHint={() => setHints((h) => h + 1)} onReveal={reveal} canReveal={attempts >= 2} /></div>}
            {done && (
              <div className="stack fade-in" style={{ marginTop: 10 }}>
                <p className="small" style={{ margin: 0 }}><b>Line:</b> {formatLine(puzzle.fen, solutionSan)}</p>
                {plan && altLine && (
                  <div className="small" data-testid="plan-why">
                    <p style={{ margin: 0 }}><b>The structure.</b> {formationLead(puzzle.fen, puzzle.fm!)} The textbook plan for {solver === 'w' ? 'White' : 'Black'}: {planOfMover(puzzle)}</p>
                    <p style={{ margin: '6px 0 0' }}>
                      <b>The move.</b> {puzzle.brk ? 'It is one of the structure’s thematic pawn breaks, and this was the moment for it.' : 'It is not a pawn break. Compare it with the plan: it may prepare the plan, stop the opponent’s, or answer something concrete in this position.'} After it the engine has {solver === 'w' ? 'White' : 'Black'} {(puzzle.score ?? 0) >= 40 ? `better by about ${((puzzle.score ?? 0) / 100).toFixed(1)}` : (puzzle.score ?? 0) <= -40 ? `worse by about ${(Math.abs(puzzle.score ?? 0) / 100).toFixed(1)}` : 'about level'}{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}. Its second choice, <span className="san">{altLine.sans[0]}</span>, is about {((puzzle.gap ?? 50) / 100).toFixed(1)} of a pawn worse{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}.
                    </p>
                  </div>
                )}
                {momentum && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="momentum-why">
                    <b>Why only this move:</b> after it the engine has {solver === 'w' ? 'White' : 'Black'} {(puzzle.score ?? 0) >= 40 ? `better by about ${((puzzle.score ?? 0) / 100).toFixed(1)} pawns` : 'level'}{puzzle.deficit ? ', with the material still missing' : ', with material still level'}{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}. Its second choice, <span className="san">{altLine.sans[0]}</span>, is about {((puzzle.gap ?? 80) / 100).toFixed(1)} pawns worse{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}. {puzzle.deficit ? 'Compensation of this kind lasts only as long as the moves that keep it are found.' : 'An advantage of this kind is lost by a move that merely looks sensible.'}
                  </p>
                )}
                {psac && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="psac-why" data-kind={puzzle.themes[0]}>
                    <b>{puzzle.themes[0] === 'exchange-sac' ? 'An exchange sacrifice:' : 'A pawn sacrifice:'}</b> {puzzle.themes[0] === 'exchange-sac' ? 'a rook went for a bishop or knight' : 'a pawn went'}, and five moves into the engine’s line it has not come back{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}. After it the engine has {solver === 'w' ? 'White' : 'Black'} {Math.abs(puzzle.score ?? 0) < 30 ? 'level' : `${(puzzle.score ?? 0) > 0 ? 'better' : 'worse'} by about ${(Math.abs(puzzle.score ?? 0) / 100).toFixed(1)}`}, so what was bought is worth at least what was paid. The best move that keeps the material, <span className="san">{altLine.sans[0]}</span>, is about {((puzzle.gap ?? 40) / 100).toFixed(1)} of a pawn worse{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}. Play through the line and name what the material bought: a file, a square, a piece that cannot be challenged, time.
                  </p>
                )}
                {hold && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="hold-why">
                    <b>Why this move:</b> {deficitText(puzzle.fen).text}, and after the move the engine has {solver === 'w' ? 'White' : 'Black'} better by about {((puzzle.score ?? 0) / 100).toFixed(1)}{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}.
                    {holdThreat && holdThreat.sans.length ? <> If it were {solver === 'w' ? 'Black' : 'White'}’s move, the engine would play {formatLine(holdThreat.passed, holdThreat.sans)}.</> : null}
                    {' '}The second choice, <span className="san">{altLine.sans[0]}</span>, is {(puzzle.gap ?? 0) >= 1400 ? 'far worse' : `about ${((puzzle.gap ?? 100) / 100).toFixed(1)} pawns worse`}{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}. Extra material wins only if the other side gets nothing for it.
                  </p>
                )}
                {first && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="first-why">
                    <b>The two orders:</b> after <span className="san">{solutionSan[0]}</span> the engine has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.score ?? 0)}, and the other move follows in its line{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}.
                    {' '}After <span className="san">{altLine.sans[0]}</span> first, it has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.altScore ?? 0)}{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}.
                    {' '}Why the order matters is not explained here: compare the opponent’s reply in the two lines.
                  </p>
                )}
                {prevent && altLine && preventWant && preventWant.sans.length > 0 && (
                  <p className="small" style={{ margin: 0 }} data-testid="prevent-why" data-kind={puzzle.gone ? 'gone' : 'drop'}>
                    <b>His move:</b> if it were {solver === 'w' ? 'Black' : 'White'}’s turn, the engine would play <span className="san">{preventWant.sans[0]}</span>, a quiet move worth about {((puzzle.wantGain ?? 100) / 100).toFixed(1)} pawns to him, compared with the position as it stands with you to move{preventWant.sans.length > 1 ? <>: {formatLine(preventWant.passed, preventWant.sans)}</> : null}.
                    {' '}After <span className="san">{solutionSan[0]}</span>, {puzzle.gone ? 'that move is no longer possible' : `that move is ${(puzzle.drop ?? 70) >= 400 ? 'more than four' : `about ${((puzzle.drop ?? 70) / 100).toFixed(1)}`} pawns worse for him than his best reply`}, and the engine has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.score ?? 0)}{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}.
                    {' '}After the second choice, <span className="san">{altLine.sans[0]}</span>, he plays it, and the engine has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.altScore ?? 0)}{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}.
                    {' '}How the move stops it is not explained here: compare the two lines.
                  </p>
                )}
                {deep && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="deep-why">
                    <b>The whole line:</b> after <span className="san">{solutionSan[0]}</span> the engine has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.score ?? 0)}{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}.
                    {' '}Its second choice, <span className="san">{altLine.sans[0]}</span>, leaves {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.altScore ?? 0)}{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}.
                    {' '}{puzzle.sacrifice ? 'You were behind in material after your second move, and not' : 'You were not'} ahead in material before your third move.
                    {puzzle.missed?.includes(10) ? ' The engine itself, stopped early in its search (at its depth 10), chose another first move here.' : ''}
                    {' '}Why the line works is not explained here: play through it and name what each move does.
                  </p>
                )}
                {clock && spent !== null && (() => {
                  const s = Math.round(spent / 1000); const right = attempts === 0 && status === 'solved';
                  return puzzle.flat ? (
                    <p className="small" style={{ margin: 0 }} data-testid="clock-why" data-kind="routine">
                      <b>A routine position.</b> The engine’s first choice and {Math.max(0, (puzzle.okMoves?.length ?? 1) - 1)} other moves are within {((puzzle.spread ?? 0) / 100).toFixed(1)} of a pawn of each other. Your first move came after {s} second{s === 1 ? '' : 's'}.
                      {' '}{!right ? 'It was not one of them, so the time is not the lesson here: even in a routine position the move has to pass the blunder check.' : s <= CLOCK_BUDGET.routine ? 'That is the right order of time for a decision like this.' : `Nothing you could have found in that time was worth more than a fraction of a pawn. In a game, a decision like this gets about ${CLOCK_BUDGET.routine} seconds and one question: which move improves my worst piece?`}
                    </p>
                  ) : (
                    <p className="small" style={{ margin: 0 }} data-testid="clock-why" data-kind="critical">
                      <b>A critical position.</b> One quiet move is {(puzzle.gap ?? 0) >= 1400 ? 'far better' : `about ${((puzzle.gap ?? 110) / 100).toFixed(1)} pawns better`} than every other{altLine ? <>; the second choice was <span className="san">{altLine.sans[0]}</span></> : null}. Your first move came after {s} second{s === 1 ? '' : 's'}.
                      {' '}{right ? (s < CLOCK_BUDGET.critical ? 'It was the right one. If you recognised the position, good. If it was the first move you saw, look longer next time: this is the kind of position that punishes a guess.' : 'It was the right one, and this was a position that deserved the time.') : (s < CLOCK_BUDGET.critical ? 'It was not the right one, and it came quickly. This is the kind of position the clock is for.' : 'It was not the right one. The time was spent in the right place; look at the line to see what the search missed.')}
                    </p>
                  );
                })()}
                {expert && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="expert-why" data-kind={puzzle.sub}>
                    <b>{EXPERT_HEAD[puzzle.sub ?? 'retake']}</b> After <span className="san">{solutionSan[0]}</span> the engine has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.score ?? 0)}{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}.
                    {' '}{EXPERT_OTHER[puzzle.sub ?? 'retake']} <span className="san">{altLine.sans[0]}</span>, it has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.altScore ?? 0)}{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}.
                    {' '}The lines are the engine’s, and why one is better is not explained here: compare them and say it in your own words.
                  </p>
                )}
                {master && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="master-why">
                    <b>The move played in the game:</b> <span className="san">{solutionSan[0]}</span>, in {masterWhere(puzzle).replace(/, before .*$/, '')}. After it the engine has {solver === 'w' ? 'White' : 'Black'} {Math.abs(puzzle.score ?? 0) < 30 ? 'level' : `${(puzzle.score ?? 0) > 0 ? 'better' : 'worse'} by about ${(Math.abs(puzzle.score ?? 0) / 100).toFixed(1)}`}{momentumLine && momentumLine.length > 1 ? <>, and its line runs {formatLine(puzzle.fen, momentumLine)}</> : null}.
                    {' '}{(puzzle.gap ?? 0) >= 20
                      ? <>The best other move, <span className="san">{altLine.sans[0]}</span>, is about {((puzzle.gap ?? 0) / 100).toFixed(1)} of a pawn worse{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}.</>
                      : <>The engine rates <span className="san">{altLine.sans[0]}</span> as about equally good{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}.</>}
                    {' '}The engine’s line is its own and is not what was played in the game. Why the move is good is not explained here: compare the lines and say it in your own words.
                  </p>
                )}
                {unbal && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="unbal-why">
                    <b>Unlike material:</b> {unlikeText(puzzle.fen)}. After the move the engine has {solver === 'w' ? 'White' : 'Black'} {Math.abs(puzzle.score ?? 0) < 30 ? 'level' : `${(puzzle.score ?? 0) > 0 ? 'better' : 'worse'} by about ${(Math.abs(puzzle.score ?? 0) / 100).toFixed(1)}`}, and two moves into its line the material is what it was{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}. The second choice, <span className="san">{altLine.sans[0]}</span>, is about {((puzzle.gap ?? 50) / 100).toFixed(1)} pawns worse{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}. Ask which side’s pieces the first move suited, and which side’s the second.
                  </p>
                )}
                {adv && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="adv-why" data-kind={puzzle.themes[0]}>
                    <b>{ADV_WHY[puzzle.themes[0]]?.head ?? 'Why this move:'}</b> {ADV_WHY[puzzle.themes[0]]?.text ?? ''}
                    {puzzle.themes[0] === 'zwischenzug' && puzzle.recapture && puzzle.recapture !== puzzle.alt ? <> The plain recapture, <span className="san">{uciLineToSan(puzzle.fen, [puzzle.recapture])[0]}</span>, is {(puzzle.recaptureLoss ?? 0) >= 1400 ? 'far worse' : `about ${((puzzle.recaptureLoss ?? 150) / 100).toFixed(1)} pawns worse`}.</> : null}
                    {puzzle.themes[0] === 'multi-sac' && puzzle.deficit ? <> Two full moves into the line you were still {puzzle.deficit} {puzzle.deficit === 1 ? 'point' : 'points'} of material behind.</> : null}
                    {' '}{puzzle.themes[0] === 'zwischenzug' && puzzle.recapture && puzzle.recapture === puzzle.alt ? 'The plain recapture' : 'The engine’s second choice'}, <span className="san">{altLine.sans[0]}</span>, is {puzzle.themes[0] === 'zwischenzug' && puzzle.recapture === puzzle.alt ? 'the engine’s second choice and is ' : ''}{(puzzle.gap ?? 0) >= 1400 ? 'far worse' : `about ${((puzzle.gap ?? 150) / 100).toFixed(1)} pawns worse`}{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}.
                  </p>
                )}
                {defence && altLine && <p className="small" style={{ margin: 0 }} data-testid="defence-why"><b>Why only this move:</b> the engine’s second choice, <span className="san">{altLine.sans[0]}</span>, is {(puzzle.gap ?? 0) >= 1500 ? 'lost by force' : `about ${((puzzle.gap ?? 200) / 100).toFixed(1)} pawns worse`}{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}. Every other move is worse still.</p>}
                {shortK && shortWhy && (
                  <p className="small" style={{ margin: 0 }} data-testid="short-why" data-from={puzzle.from}>
                    <b>What the short search missed:</b> a search to depth 8 plays <span className="san">{shortWhy.sans[0]}</span>. Play it and search the position after it to depth 18, and the engine has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.shortScore ?? 0)}{shortWhy.sans.length > 1 ? <>: {formatLine(puzzle.fen, shortWhy.sans)}</> : null}.
                    {' '}After <span className="san">{solutionSan[0]}</span> it has {solver === 'w' ? 'White' : 'Black'} {expertScore(puzzle.score ?? 0)}{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}.
                    {' '}<span data-testid="short-ladder">First choice of a search from this position, with an empty memory each time: {shortWhy.runs.map((r, i) => <span key={r.from}>{i ? ' · ' : ''}{r.from === r.to ? `depth ${r.from}` : r.to === 20 ? `depth ${r.from} and deeper` : `depths ${r.from} to ${r.to}`}: <span className="san">{r.san}</span></span>)}.</span>
                    {' '}Why the short search’s move fails is not explained here: play through the reply to it and name what the search had not yet seen.
                  </p>
                )}
                {edge && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="margin-why" data-kind="small-edge">
                    <b>What the move keeps:</b> after it the engine has {solver === 'w' ? 'White' : 'Black'} better by about {((puzzle.score ?? 0) / 100).toFixed(1)} pawns, with material level{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}. At the end of that line material is still level.
                    {' '}The second choice, <span className="san">{altLine.sans[0]}</span>, {scoreWords(puzzle.altScore ?? 0)}{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}. An edge of this size is not a won game. It is the right to go on asking questions, and it lasts only while the moves are exact.
                  </p>
                )}
                {kept && altLine && (
                  <p className="small" style={{ margin: 0 }} data-testid="margin-why" data-kind="kept-comp">
                    <b>What the move keeps:</b> you were {puzzle.deficit === 1 ? 'a pawn' : `${puzzle.deficit ?? 1} points of material`} behind, and after the move the engine has {solver === 'w' ? 'White' : 'Black'} {scoreWords(puzzle.score ?? 0, true)}{momentumLine && momentumLine.length > 1 ? <>: {formatLine(puzzle.fen, momentumLine)}</> : null}. At the end of that line you are still {puzzle.deficitEnd === 1 ? 'a pawn' : `${puzzle.deficitEnd ?? 1} points`} behind: the material has not come back, and the engine does not mind.
                    {' '}The second choice, <span className="san">{altLine.sans[0]}</span>, is about {((puzzle.gap ?? 60) / 100).toFixed(1)} pawns worse{altLine.sans.length > 1 ? <>: {formatLine(puzzle.fen, altLine.sans)}</> : null}. What the compensation is made of, the program does not say: name it yourself before you go on.
                  </p>
                )}
                {resist && <p className="small" style={{ margin: 0 }} data-testid="resist-why"><b>What the move was for:</b> after it the engine still has you about {(Math.abs(puzzle.score ?? 0) / 100).toFixed(1)} pawns worse. Nothing was won. The game goes on, and the opponent still has to win it.</p>}
                {defendHow && (
                  <div className="small" data-testid="defence-how">
                    <p style={{ margin: 0 }}><b>{defendHow.threat.length ? 'The threat:' : 'The danger:'}</b> {defendHow.threat.length ? <>if it were {solver === 'w' ? 'Black' : 'White'}’s move, the engine would play {formatLine(defendHow.passed, defendHow.threat)}.</> : <>{solver === 'w' ? 'White' : 'Black'} is in check and has to answer it.</>}</p>
                    <p style={{ margin: '6px 0 0' }}><b>{defendHow.name}.</b> {defendHow.text}{defendHow.line.length > 1 ? <> The engine’s line: {formatLine(puzzle.fen, defendHow.line)}.</> : null}</p>
                  </div>
                )}
                {attackWhy && <p className="small" style={{ margin: 0 }} data-testid="attack-why"><b>What kind of move it was:</b> {attackWhy}</p>}
                {why.length > 0 && <div data-testid="positional-why"><div className="tiny muted" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>What this move does (read off the board)</div><ul className="bullets small">{why.map((f, i) => <li key={i}>{f}</li>)}</ul></div>}
                {facts.length > 0 && <div><div className="tiny muted" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>What the first move did (computed from the board)</div><ul className="bullets small">{facts.slice(0, 5).map((f, i) => <li key={i}>{f}</li>)}</ul></div>}
                <div className="row">
                  <button className="btn primary" onClick={onNext} data-testid="next-item">{nextLabel} <Icon name="right" size={16} /></button>
                  <button className="btn sm" onClick={() => ex.startLine(puzzle.fen, solutionSan)}><Icon name="branch" size={14} /> Explore the solution</button>
                  <button className="btn sm" disabled={saved} onClick={() => { addNote({ section: 'tactics', title: `${themeLabel(theme)} (${sideName(puzzle.fen)} to move)`, note: `Solution: ${formatLine(puzzle.fen, solutionSan)}`, fen: puzzle.fen, line: solutionSan.join(' '), tags: puzzle.themes, source: `practice:${puzzle.id}` }); setSaved(true); }}><Icon name="save" size={14} /> {saved ? 'Saved' : 'Save'}</button>
                </div>
              </div>
            )}
          </div>
        )}
        <p className="tiny faint" style={{ margin: 0, overflowWrap: 'anywhere' }}>
          {puzzle.source === 'lichess'
            ? `Position from a real game, imported from the Lichess puzzle database (CC0). The solution comes from that database and was replayed with the rules on import. Lichess puzzle rating ${puzzle.rating}.`
            : clock
              ? `Position from a game the engine played against itself, taken from the fourth-stage drill “One move, or several?”. ${puzzle.flat ? 'At depth 16 the four best moves are within 0.25 of a pawn of each other, and every move within 0.3 of the first counts as right.' : 'Stockfish searches at depths 12, 14 and 18 agree on a quiet move and rate every other move at least 1.1 pawns worse.'} The times the drill compares yours with, ${CLOCK_BUDGET.routine} seconds for a routine position and ${CLOCK_BUDGET.critical} for a critical one, are rules of thumb for a slow game, not measurements.`
            : prevent
              ? 'Position from a new game the engine played against itself. With the move handed to the opponent, the engine’s first choice at depth 16 is a quiet move worth a pawn or more to him that wins no material in three moves. The mover’s first choice at depths 16 and 18 is a quiet move, half a pawn or more ahead of the second, after which the opponent’s move is illegal or 0.7 of a pawn or more worse than his best reply, and it does not appear in the engine’s line for the next four moves. After the second choice the opponent plays it. The rating is given by rule and was not measured on players. Found by a program. Not hand-explained.'
            : first
              ? 'Position from a new game the engine played against itself. At depths 16 and 18 the engine’s first choice is a quiet move, and its line continues with a second quiet move that could also be played at once. Played at once, that second move is between 0.7 and 3 pawns worse. The rating is given by rule and was not measured on players. Found by a program. Not hand-explained.'
            : deep
              ? 'Position from a new game the engine played against itself. At depths 18 and 20 one move is worth 1.5 pawns or more and the next is at least 1.5 pawns behind it. After the engine’s best reply each time, the mover again has a single good move, for three moves or more, and the mover is not ahead in material before the third. The rating is given by rule and was not measured on players. Found by a program. Not hand-explained.'
            : expert
              ? `${puzzle.sub === 'order' ? 'A combination from the practice bank whose second move could also be played first.' : 'Position from a game the engine played against itself.'} ${EXPERT_FOOT[puzzle.sub ?? 'retake']} Found by a program with Stockfish at depth 16. Not hand-explained.`
            : master
              ? `Position from a published game: ${masterWhere(puzzle)}. Stockfish at depth 18 rates the move played as its first choice or within 0.15 of a pawn of it, and at most three moves in the position are within 0.3 of a pawn of the best. The move is not a recapture and does not move a piece out of attack. Not hand-explained.${puzzle.game && MASTER_GAME[puzzle.game.id] ? ` Score of the game: ${MASTER_GAME[puzzle.game.id].source}` : ''}`
            : hold
              ? 'Position from a game the engine played against itself. The mover is one to five points of material ahead. Stockfish searches at depths 12, 14 and 18 agree on a move that is neither a capture nor a check, rate the mover between 1.2 and 7 pawns better after it, and rate the second choice at least a pawn worse. The threat shown is what the engine would play for the other side if the mover passed, where passing would cost a pawn or more. Why the move works is in the lines; the program does not put it into words. Not hand-reviewed.'
            : unbal
              ? 'Position from a game the engine played against itself. The two sides have different kinds of material within two points of each other on the usual count. Stockfish searches at depths 12, 14 and 18 agree on the move, rate the position within 1.5 pawns of level, and rate the second choice at least half a pawn worse at depth 18; two moves into the engine’s line the material has not changed. The reason for the move is not hand-explained. Not hand-reviewed.'
            : psac
              ? 'Position from a game the engine played against itself. Stockfish searches at depths 10, 14 and 18 agree on the move, which gives a pawn or the exchange; two moves into its line the material is gone, and three, four and five moves in the mover is behind by exactly that much (for the exchange, at most one pawn has come back); before the sacrifice material was level within a point; the mover is between 0.3 worse and 3.0 better; and the second choice, which keeps the material, is at least 0.4 of a pawn worse. What the material bought is for you to name: the program does not say. Not hand-reviewed.'
            : adv
              ? 'Position from a game the engine played against itself, started from a sharp opening. Stockfish searches at three depths, the deepest 16, agree on the move and rate every other move at least 1.4 pawns worse. What kind of position it is (a quiet winning move, a move in between, a refutation, a long sacrifice, two only-moves) is read off the board by a program. Not hand-reviewed.'
            : plan
              ? 'Position from a game the engine played against itself, started from an opening that reaches this structure. Stockfish searches at depth 12 and depth 16 agree on one move and rate every other move at least half a pawn worse; the move wins no material and does not answer a threat. The plans quoted are textbook generalities, and the engine’s reason for its move is not hand-explained.'
            : puzzle.kind === 'positional'
              ? 'Quiet position from a game simulated by the engine. Stockfish search rates one move clearly above the rest; the reason is not hand-explained, and it can be concrete as well as positional.'
              : shortK
              ? 'Position from a new game the engine played against itself. A search to depth 8 has one first choice; searches to depths 18 and 20 have another, a pawn or more ahead of their second choice, and the short search’s move is a pawn and a half or more worse when the position after it is searched to depth 18. Every search started with an empty memory. The rating is given by rule and was not measured on players. Found by a program. Not hand-explained.'
              : edge
              ? 'Position from a game the engine played against itself. No queens; each side has a rook or two minor pieces at least; material level by the usual count here and at the end of the engine’s line. Stockfish searches at depths 16 and 18 agree on one move, which neither takes nor checks; after it the mover is between 0.3 and 1.5 pawns better, and every other move is 0.4 of a pawn or more worse and leaves 0.5 or less. Not hand-reviewed.'
              : kept
              ? 'Position from a game the engine played against itself. The mover has been a pawn or more behind for six half-moves and is behind by at least as much at the end of the engine’s line; each side has pieces worth ten points or more besides pawns. Stockfish searches at depths 16 and 18 agree on one move, which neither takes nor checks; after it the mover is between 0.3 of a pawn worse and 1.5 better, and every other move is 0.6 of a pawn or more worse. Not hand-reviewed.'
              : resist
              ? 'Position from a game the engine played against itself. Stockfish searches at depths 16 and 18 agree on one move, which neither takes nor checks; after it the mover is between 0.7 and 3.0 pawns worse, and every other move is a pawn and a half or more worse than that. Not hand-reviewed.'
              : defence && puzzle.method
              ? 'Position from a game the engine played against itself, started from a sharp opening. Stockfish searches at three depths, the deepest 16, agree on one move that holds and rate every other move at least a pawn and a half worse. The method named after the answer is read off the board by a program. Not hand-reviewed.'
              : defence
              ? 'Position from a game simulated by the engine. Stockfish search at depth 16 finds one move that holds the balance and rates every other move at least two pawns worse. Not hand-reviewed.'
              : `${puzzle.source === 'composed' ? 'Composed training position built around one pattern.' : 'Position from a game simulated by the engine.'} Solution verified by Stockfish search; not hand-reviewed. Estimated difficulty ${puzzle.rating}.`}
        </p>
      </div>
    </div>
  );
}
