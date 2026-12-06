import { describe, expect, it } from 'vitest';
import { START_FEN } from '../../src/chess/core';
import { addLine, addMove, mainline, newTree, pathTo, treeFromPgn } from '../../src/chess/tree';

describe('variation tree', () => {
  it('adds moves and keeps the path back to the root', () => {
    let t = newTree(START_FEN);
    const a = addMove(t, t.root, 'e4')!; t = a.tree;
    const b = addMove(t, a.id, 'e5')!; t = b.tree;
    expect(pathTo(t, b.id).map((n) => n.san).filter(Boolean)).toEqual(['e4', 'e5']);
  });
  it('rejects an illegal move and leaves the tree unchanged', () => {
    const t = newTree(START_FEN);
    expect(addMove(t, t.root, 'e5')).toBeNull();
    expect(Object.keys(t.nodes)).toHaveLength(1);
  });
  it('keeps alternatives as sibling branches and reuses an existing branch', () => {
    let t = newTree(START_FEN);
    const e4 = addMove(t, t.root, 'e4')!; t = e4.tree;
    const d4 = addMove(t, t.root, 'd4')!; t = d4.tree;
    expect(t.nodes[t.root].children).toHaveLength(2);
    const again = addMove(t, t.root, 'e4')!;
    expect(again.id).toBe(e4.id);
    expect(again.tree.nodes[t.root].children).toHaveLength(2);
  });
  it('adds a whole line and follows the main line', () => {
    const t0 = newTree(START_FEN);
    const { tree, id } = addLine(t0, t0.root, ['e4', 'e5', 'Nf3']);
    expect(pathTo(tree, id)).toHaveLength(4);
    expect(mainline(tree, tree.root).map((n) => n.san).filter(Boolean)).toEqual(['e4', 'e5', 'Nf3']);
  });
  it('imports a PGN with headers', () => {
    const r = treeFromPgn('[White "A"]\n[Black "B"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0')!;
    expect(r.headers.White).toBe('A');
    expect(pathTo(r.tree, r.last).filter((n) => n.san)).toHaveLength(6);
  });
  it('returns null for PGN that is not a legal game', () => expect(treeFromPgn('1. e4 e5 2. Ke3')).toBeNull());
});
