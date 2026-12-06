/**
 * Hand-written diagnostic items for areas the practice bank cannot test (endgame knowledge, counting,
 * development). Every claim below is checked by scripts/validate-content.ts against Stockfish.
 * Difficulty values are estimates, used only to steer the adaptive assessment.
 */
import type { CategoryId } from './schema';

export interface DiagChoice {
  id: string; kind: 'choice'; category: CategoryId; concept: string; difficulty: number; fen: string; orient?: 'w' | 'b';
  prompt: string; options: { text: string; correct?: boolean }[]; explain: string;
  /** engine-checkable truth: the result with best play, from White's point of view */
  truth?: 'white-wins' | 'draw' | 'black-wins';
  /** or: a move whose soundness the options are about */
  moveClaim?: { san: string; sound: boolean };
  ann?: string[];
}
export interface DiagMove {
  id: string; kind: 'move'; category: CategoryId; concept: string; difficulty: number; fen: string; orient?: 'w' | 'b';
  prompt: string; accept: string[]; explain: string;
}
export type DiagItem = DiagChoice | DiagMove;

export const DIAGNOSTIC_ITEMS: DiagItem[] = [
  {
    id: 'd-end-mate1', kind: 'move', category: 'endgames', concept: 'endgame.kqk', difficulty: 750,
    fen: 'k7/8/1K6/8/8/8/8/5Q2 w - - 0 1', prompt: 'White to move. Finish the game in one move.', accept: ['Qf8#'],
    explain: 'The king on b6 already takes a7 and b7 away, so the queen only has to give check along the back rank: Qf8 is mate.',
  },
  {
    id: 'd-end-square-win', kind: 'choice', category: 'endgames', concept: 'endgame.square', difficulty: 1050,
    fen: '8/8/8/5k2/P7/8/8/7K w - - 0 1', prompt: 'White to move pushes the a-pawn. Can the black king catch it?', truth: 'white-wins',
    options: [{ text: 'No, the pawn promotes', correct: true }, { text: 'Yes, the king arrives in time' }],
    explain: 'After a5 the “square of the pawn” runs from a5 to d5 to d8 to a8. The king on f5 cannot step into it with one move, so the pawn queens. No calculation of each move is needed: draw the square and look.',
    ann: ['Y:a5,b5,c5,d5,a6,b6,c6,d6,a7,b7,c7,d7,a8,b8,c8,d8', 'G:a4>a5'],
  },
  {
    id: 'd-end-square-draw', kind: 'choice', category: 'endgames', concept: 'endgame.square', difficulty: 1100,
    fen: '8/8/8/4k3/P7/8/8/7K w - - 0 1', prompt: 'The same pawn, but the black king stands one file closer. White to move. Does the pawn promote?', truth: 'draw',
    options: [{ text: 'Yes, it still promotes' }, { text: 'No, the king catches it', correct: true }],
    explain: 'After a5 the king steps to d5 or d6, inside the square of the pawn, and reaches the queening corner in time. One file made the whole difference.',
    ann: ['Y:a5,b5,c5,d5,a6,b6,c6,d6,a7,b7,c7,d7,a8,b8,c8,d8'],
  },
  {
    id: 'd-end-opposition', kind: 'choice', category: 'endgames', concept: 'endgame.opposition', difficulty: 1250,
    fen: '8/8/4k3/8/4K3/4P3/8/8 w - - 0 1', prompt: 'King and pawn against king. It is White to move. What is the result with best play?', truth: 'draw',
    options: [{ text: 'White wins: he is a pawn up with the king in front' }, { text: 'Draw: Black has the opposition', correct: true }, { text: 'It depends on luck' }],
    explain: 'The kings face each other with one square between them and White must move, so Black holds the opposition. Whichever way the white king steps, the black king steps in front of it. With Black to move the same position is lost for Black.',
    ann: ['B:e5', 'Y:d5,e5,f5'],
  },
  {
    id: 'd-eval-count', kind: 'choice', category: 'awareness', concept: 'awareness.counting', difficulty: 950,
    fen: 'r1bqk1nr/ppp2ppp/2np4/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5', prompt: 'White is thinking about taking the pawn with Nxe5. Is that a good idea?', moveClaim: { san: 'Nxe5', sound: false },
    options: [{ text: 'Yes, it wins a pawn' }, { text: 'No, the pawn is defended twice and the knight is lost', correct: true }, { text: 'It is an even trade' }],
    explain: 'Count before capturing. The e5 pawn is attacked once (knight f3) and defended twice (knight c6, pawn d6). After Nxe5 a defender recaptures and White has given a knight, worth about three pawns, for one pawn.',
    ann: ['R:f3>e5', 'B:c6>e5', 'B:d6>e5'],
  },
  {
    id: 'd-eval-develop', kind: 'choice', category: 'openings', concept: 'opening.development', difficulty: 900,
    fen: 'r1bqkbnr/1pp2pp1/p1np3p/4p3/2BPP3/5N2/PPP2PPP/RNBQ1RK1 w kq - 0 6', orient: 'w', prompt: 'Each side has played five moves. Who is ahead in development?',
    options: [{ text: 'White: two minor pieces out and castled, against one black piece', correct: true }, { text: 'Black: more pawns have moved' }, { text: 'It is level' }],
    explain: 'Count pieces that have left their starting squares and whether the king is safe. White has a knight and a bishop out and has castled. Black has one knight out and has spent two moves on pawns at the edge of the board. Pawn moves are not development.',
    ann: ['G@f3', 'G@c4', 'G@g1', 'R@c6', 'Y:a6,h6'],
  },
];
