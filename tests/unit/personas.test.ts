import { describe, expect, it } from 'vitest';
import type { Analysis, AnalyzeOptions, EngineLine } from '../../src/engine/uci';
import { PERSONAS, defaultPersona, personaMove } from '../../src/features/play/personas';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const line = (multipv: number, move: string, cp?: number, mate?: number): EngineLine => ({ multipv, depth: 8, pv: [move], ...(mate !== undefined ? { mate } : { cp }) });
function fake(lines: EngineLine[], bestmove: string | null) {
  const calls: AnalyzeOptions[] = [];
  return { calls, analyze: async (_fen: string, opts: AnalyzeOptions = {}): Promise<Analysis> => { calls.push(opts); return { lines, bestmove } as Analysis; } };
}

describe('the opponents of Play and Learn', () => {
  it('are listed from weakest to strongest, each held back less than the one before', () => {
    expect(new Set(PERSONAS.map((p) => p.id)).size).toBe(PERSONAS.length);
    expect(PERSONAS.length).toBe(8);
    for (let i = 1; i < PERSONAS.length; i++) {
      const a = PERSONAS[i - 1], b = PERSONAS[i];
      expect(b.skill, b.id).toBeGreaterThan(a.skill);
      expect(b.depth, b.id).toBeGreaterThan(a.depth);
      expect(b.slip, b.id).toBeLessThanOrEqual(a.slip);
      expect(b.from, b.id).toBeGreaterThan(a.from);
    }
    for (const p of PERSONAS) { expect(p.skill).toBeGreaterThanOrEqual(0); expect(p.skill).toBeLessThanOrEqual(20); }
  });

  it('say "roughly" for every rating range, and give the unrestrained engine no rating at all', () => {
    for (const p of PERSONAS.filter((x) => x.id !== 'engine')) expect(p.band, p.id).toMatch(/^roughly \d{3,4}–\d{4}$/);
    expect(PERSONAS.find((p) => p.id === 'engine')!.band).toBe('no human rating');
  });

  it('start a learner on the opponent whose range their rating falls in, and never on the unrestrained engine', () => {
    expect(defaultPersona(null).id).toBe('beginner');
    expect(defaultPersona(undefined).id).toBe('beginner');
    expect(defaultPersona(900).id).toBe('casual');
    expect(defaultPersona(1050).id).toBe('beginner');
    expect(defaultPersona(1399).id).toBe('improver');
    expect(defaultPersona(1400).id).toBe('solid');
    expect(defaultPersona(1650).id).toBe('strong');
    expect(defaultPersona(1900).id).toBe('expert');
    expect(defaultPersona(2000).id).toBe('master');
    expect(defaultPersona(3000).id).toBe('master');
  });

  it('asks the engine for what the opponent is allowed: its skill, its depth, several lines for a slip, a time cap where one is set', async () => {
    const casual = PERSONAS[0], engine = PERSONAS[PERSONAS.length - 1];
    const e = fake([line(1, 'e2e4', 30)], 'e2e4');
    await personaMove(e, casual, START, () => 0.99);
    expect(e.calls[0]).toMatchObject({ depth: casual.depth, skill: casual.skill, multipv: 5 });
    expect(e.calls[0].movetime).toBeUndefined();
    await personaMove(e, engine, START, () => 0.99);
    expect(e.calls[1]).toMatchObject({ depth: engine.depth, skill: 20, multipv: 1, movetime: engine.movetime });
  });

  it('plays the engine’s own choice when it does not slip', async () => {
    const e = fake([line(1, 'e2e4', 40), line(2, 'd2d4', 30)], 'd2d4');
    expect(await personaMove(e, PERSONAS[0], START, () => 0.99)).toBe('d2d4');
  });

  it('slips only among moves at most three and a half pawns worse than the best', async () => {
    const lines = [line(1, 'e2e4', 40), line(2, 'd2d4', 30), line(3, 'g2g4', -200), line(4, 'f2f3', -400)];
    const e = fake(lines, 'e2e4');
    const seen = new Set<string>();
    for (let k = 0; k < 40; k++) { let n = 0; seen.add((await personaMove(e, PERSONAS[0], START, () => (n++ === 0 ? 0 : k / 40)))!); }
    expect([...seen].sort()).toEqual(['d2d4', 'e2e4', 'g2g4']);
  });

  it('never slips past a mate in one, and an opponent with no slip never calls the dice', async () => {
    const e = fake([line(1, 'h5f7', undefined, 1), line(2, 'd2d4', 30)], 'h5f7');
    expect(await personaMove(e, PERSONAS[0], START, () => 0)).toBe('h5f7');
    let rolled = 0;
    await personaMove(fake([line(1, 'e2e4', 40), line(2, 'd2d4', 30)], 'e2e4'), PERSONAS[4], START, () => { rolled++; return 0; });
    expect(rolled).toBe(0);
  });

  it('returns the engine’s move when no lines came back', async () => {
    expect(await personaMove(fake([], 'e2e4'), PERSONAS[2], START)).toBe('e2e4');
  });
});
