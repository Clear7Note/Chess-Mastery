/** Variation tree: every explored move becomes a node, so side-lines are kept and can be revisited. */
import { Chess, tryChess, tryMove, type Move, type Square } from './core';

export interface TreeNode { id: number; parent: number | null; fen: string; san?: string; from?: Square; to?: Square; children: number[]; note?: string }
export interface Tree { nodes: Record<number, TreeNode>; root: number; next: number }

export function newTree(fen: string): Tree { return { nodes: { 0: { id: 0, parent: null, fen, children: [] } }, root: 0, next: 1 }; }

/** Add (or reuse) the child reached by `move` from node `at`. Returns the updated tree and the child id; null if the move is illegal. */
export function addMove(tree: Tree, at: number, move: string | { from: string; to: string; promotion?: string }): { tree: Tree; id: number; move: Move } | null {
  const node = tree.nodes[at];
  const c = node && tryChess(node.fen);
  if (!c) return null;
  const m = tryMove(c, move);
  if (!m) return null;
  const existing = node.children.find((id) => tree.nodes[id].san === m.san);
  if (existing !== undefined) return { tree, id: existing, move: m };
  const id = tree.next;
  const nodes = { ...tree.nodes, [at]: { ...node, children: [...node.children, id] }, [id]: { id, parent: at, fen: c.fen(), san: m.san, from: m.from, to: m.to, children: [] } };
  return { tree: { nodes, root: tree.root, next: id + 1 }, id, move: m };
}

/** Add a whole line; returns the id of the last node reached. */
export function addLine(tree: Tree, at: number, moves: string[]): { tree: Tree; id: number } {
  let t = tree, id = at;
  for (const mv of moves) { const r = addMove(t, id, mv); if (!r) break; t = r.tree; id = r.id; }
  return { tree: t, id };
}

export function pathTo(tree: Tree, id: number): TreeNode[] {
  const out: TreeNode[] = [];
  let n: TreeNode | undefined = tree.nodes[id];
  while (n) { out.unshift(n); n = n.parent === null ? undefined : tree.nodes[n.parent]; }
  return out;
}

export function mainline(tree: Tree, from: number): TreeNode[] {
  const out: TreeNode[] = [];
  let n = tree.nodes[from];
  while (n?.children.length) { n = tree.nodes[n.children[0]]; out.push(n); }
  return out;
}

export function treeFromPgn(pgn: string): { tree: Tree; headers: Record<string, string>; last: number } | null {
  const c = new Chess();
  try { c.loadPgn(pgn, { strict: false }); } catch { return null; }
  const headers = c.getHeaders() as Record<string, string>;
  const history = c.history({ verbose: true });
  const start = history.length ? history[0].before : c.fen();
  let tree = newTree(start), id = 0;
  for (const m of history) { const r = addMove(tree, id, m.san); if (!r) break; tree = r.tree; id = r.id; }
  return { tree, headers, last: id };
}
