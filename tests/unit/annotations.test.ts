import { describe, expect, it } from 'vitest';
import { START_FEN, fenAfter } from '../../src/chess/core';
import { TONE_ICON, TONE_MEANING, resolveAnnotations } from '../../src/board/annotations';

describe('annotation language', () => {
  it('resolves arrows, squares and multi-step plans', () => {
    const r = resolveAnnotations(['G:g1>f3', 'R:f7', 'Y:d4,e4', 'P:f1>c4>f7'], START_FEN);
    expect(r.errors).toEqual([]);
    expect(r.prims.filter((p) => p.k === 'arrow')).toHaveLength(3);
    expect(r.prims.some((p) => p.k !== 'arrow' && p.sq === 'f7' && p.tone === 'danger')).toBe(true);
    expect(r.prims.filter((p) => p.k !== 'arrow' && p.tone === 'key')).toHaveLength(2);
  });
  it('computes overlays from the position', () => {
    const fen = fenAfter('1.e4 e5 2.Nf3');
    const mob = resolveAnnotations(['mob:f3'], fen);
    expect(mob.errors).toEqual([]);
    expect(mob.prims.length).toBeGreaterThan(0);
    const file = resolveAnnotations(['file:e'], fen);
    expect(file.prims).toHaveLength(8);
  });
  it('reports specs it cannot resolve', () => {
    const r = resolveAnnotations(['G:z9>e4', 'nonsense'], START_FEN);
    expect(r.errors.length).toBeGreaterThan(0);
  });
  it('every tone has an icon and a stated meaning, so colour is never the only cue', () => {
    for (const tone of ['good', 'danger', 'control', 'key', 'plan'] as const) {
      expect(TONE_ICON[tone]).toBeTruthy();
      expect(TONE_MEANING[tone]).toBeTruthy();
    }
    expect(new Set(Object.values(TONE_ICON)).size).toBe(5);
  });
});
