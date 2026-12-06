import { describe, expect, it } from 'vitest';
import { convertLichessRow, passesFilter } from '../../src/content/lichessImport';
import { playLine } from '../../src/chess/core';

// Rows in the published column order. The positions are built here so the test does not depend on a download:
// FEN is the position before the opponent's move, Moves starts with that move.
const SCHOLAR = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'; // after ...Nf6?? White mates
const row = (id: string, fen: string, moves: string, rating: number, themes: string, pop = 95, plays = 5000) => `${id},${fen},${moves},${rating},80,${pop},${plays},${themes},https://lichess.org/xxxx#7,Italian_Game`;
const BEFORE = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';

describe('Lichess puzzle import', () => {
  it('turns a row into a puzzle that starts after the opponent’s move', () => {
    const r = convertLichessRow(row('abc12', BEFORE, 'g8f6 h5f7', 620, 'mate mateIn1 opening oneMove'));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.puzzle.id).toBe('li-abc12');
    expect(r.puzzle.fen.split(' ').slice(0, 2).join(' ')).toBe(SCHOLAR.split(' ').slice(0, 2).join(' '));
    expect(r.puzzle.solution).toEqual(['h5f7']);
    expect(r.puzzle.themes).toEqual(['mate', 'mate-in-1']);
    expect(r.puzzle.lastMove).toBe('g8f6');
    expect(playLine(r.puzzle.fen, r.puzzle.solution).ok).toBe(true);
  });
  it('rejects rows whose moves do not replay', () => {
    expect(convertLichessRow(row('bad01', BEFORE, 'g8f6 h5h8', 900, 'mateIn1')).ok).toBe(false);
    expect(convertLichessRow(row('bad02', 'not/a/fen w - - 0 1', 'e2e4 e7e5', 900, 'fork')).ok).toBe(false);
  });
  it('skips the header and rows without a supported theme', () => {
    expect(convertLichessRow('PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags').ok).toBe(false);
    expect(convertLichessRow(row('th001', BEFORE, 'g8f6 h5f7', 620, 'crushing middlegame')).ok).toBe(false);
  });
  it('filters by rating, popularity and theme before the rules check', () => {
    const f = { min: 600, max: 1500, minPopularity: 85, minPlays: 500 };
    expect(passesFilter(row('a', BEFORE, 'g8f6 h5f7', 620, 'mateIn1'), f)).toBe(true);
    expect(passesFilter(row('a', BEFORE, 'g8f6 h5f7', 2100, 'mateIn1'), f)).toBe(false);
    expect(passesFilter(row('a', BEFORE, 'g8f6 h5f7', 620, 'mateIn1', 40), f)).toBe(false);
    expect(passesFilter(row('a', BEFORE, 'g8f6 h5f7', 620, 'mateIn1'), { ...f, themes: ['fork'] })).toBe(false);
  });
});
