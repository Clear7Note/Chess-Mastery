import { afterAll, describe, expect, it } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { HINT_POLICY, findUnverifiedMoves, positionBrief, validateVariations } from '../../server/tutorCore';
import { TutorError, TutorRequest, runTutor } from '../../server/tutor';
import { closeEngine } from '../../server/engine';
import { fenAfter } from '../../src/chess/core';

const ITALIAN = fenAfter('1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6');

describe('coach guard rails (no model involved)', () => {
  it('flags illegal lines proposed by a model instead of passing them on', () => {
    const v = validateVariations(ITALIAN, [
      { label: 'Legal', moves: ['Ng5', 'd5', 'exd5'] },
      { label: 'Illegal', moves: ['Ng5', 'Qxg5', 'Rxa8'] },
      { label: 'Empty', moves: [] },
    ]);
    expect(v[0].valid).toBe(true);
    expect(v[1].valid).toBe(false);
    expect(v[1].error).toContain('Qxg5');
    expect(v[2].valid).toBe(false);
  });
  it('finds moves in prose that were never checked and are not legal here', () => {
    const text = 'Play Ng5 and after d5 you could try Qxf7# at once, or castle with O-O.';
    const un = findUnverifiedMoves(text, ITALIAN, [['Ng5', 'd5']]);
    expect(un).toContain('Qxf7#');
    expect(un).not.toContain('Ng5');
    expect(un).not.toContain('O-O');
  });
  it('builds its position facts from the board', () => {
    const brief = positionBrief('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4');
    expect(brief).toContain('Side to move: White');
    expect(brief).toMatch(/Material/);
  });
  it('has a policy for every hint level, and the first three forbid naming the move', () => {
    for (const lvl of [0, 1, 2, 3, 4]) expect(HINT_POLICY[lvl]).toBeTruthy();
    expect(HINT_POLICY[1]).toMatch(/Do NOT name the move/);
    expect(HINT_POLICY[2]).toMatch(/Do NOT name the move/);
    expect(HINT_POLICY[4]).toMatch(/full answer/);
  });
  it('validates requests', () => {
    expect(TutorRequest.safeParse({ fen: ITALIAN, question: 'Why?' }).success).toBe(true);
    expect(TutorRequest.safeParse({ fen: ITALIAN, question: '' }).success).toBe(false);
    expect(TutorRequest.safeParse({ fen: ITALIAN, question: 'x', hintLevel: 9 }).success).toBe(false);
  });
});

/**
 * A scripted stand-in for the Claude client. It lets the request pipeline run end to end (tool loop,
 * rule checks, hint policy) without a network call. It is test scaffolding only: the application has
 * no canned-answer mode, and without credentials the server answers 503.
 */
function scriptedClient(responses: object[]) {
  const calls: any[] = [];
  let i = 0;
  const client = { beta: { messages: { create: async (params: any) => { calls.push(JSON.parse(JSON.stringify(params))); return responses[Math.min(i++, responses.length - 1)]; } } } };
  return { client: client as unknown as Anthropic, calls };
}
const final = (obj: object) => ({ stop_reason: 'end_turn', model: 'scripted-test-model', content: [{ type: 'text', text: JSON.stringify(obj) }] });
const toolUse = (moves: string[]) => ({ stop_reason: 'tool_use', model: 'scripted-test-model', content: [{ type: 'tool_use', id: 'tu_1', name: 'analyze_line', input: { moves } }] });

describe('coach pipeline with a scripted client', () => {
  afterAll(() => closeEngine?.());

  it('sends computed facts and engine lines, runs the tool on the real rules, and checks the answer', async () => {
    const { client, calls } = scriptedClient([
      toolUse(['Ng5', 'd5', 'exd5']),
      final({
        reply: 'The knight move Ng5 attacks f7 a second time. Later Qxf7# might appear.',
        variations: [{ label: 'Main line', moves: ['Ng5', 'd5', 'exd5'] }, { label: 'Broken', moves: ['Ng5', 'Ke7', 'Qd8'] }],
        question: 'What is attacked twice?', focusSquares: ['f7', 'zz', 'g5'],
      }),
    ]);
    const out = await runTutor({ fen: ITALIAN, question: 'What should White look at?', hintLevel: 0, depth: 'quick' }, client);
    // first request carries code-computed facts and the hint policy
    const firstUser = JSON.stringify(calls[0].messages.at(-1));
    expect(firstUser).toContain('FACTS COMPUTED BY CODE');
    expect(firstUser).toContain('ENGINE (Stockfish');
    expect(calls[0].tools[0].name).toBe('analyze_line');
    // second request carries the tool result computed from the real position
    const toolResult = JSON.stringify(calls[1].messages.at(-1));
    expect(toolResult).toContain('tool_result');
    expect(toolResult).toContain('legal');
    // output checks
    expect(out.model).toBe('scripted-test-model');
    expect(out.variations.find((v) => v.label === 'Main line')!.valid).toBe(true);
    expect(out.variations.find((v) => v.label === 'Broken')!.valid).toBe(false);
    expect(out.unverified).toContain('Qxf7#');
    expect(out.focusSquares).toEqual(['f7', 'g5']);
  }, 60000);

  it('withholds playable lines at hint levels 1 to 3 whatever the model returns', async () => {
    const { client, calls } = scriptedClient([final({ reply: 'Look at f7.', variations: [{ label: 'Answer', moves: ['Ng5'] }], question: 'Which pawn has one protector?', focusSquares: ['f7'] })]);
    const out = await runTutor({ fen: ITALIAN, question: 'Tell me the move', solving: true, hintLevel: 2, depth: 'quick' }, client);
    expect(out.variations).toEqual([]);
    expect(JSON.stringify(calls[0].messages.at(-1))).toContain('HINT LEVEL 2 of 4');
  }, 60000);

  it('rejects an illegal position before any model call', async () => {
    const { client, calls } = scriptedClient([final({ reply: '', variations: [], question: '', focusSquares: [] })]);
    await expect(runTutor({ fen: '4k3/8/8/8/8/8/8/4RK2 w - - 0 1', question: 'Hi' }, client)).rejects.toMatchObject({ status: 400 });
    expect(calls).toHaveLength(0);
  });

  it('reports a refusal and a malformed answer as errors, never as coaching text', async () => {
    const refusal = scriptedClient([{ stop_reason: 'refusal', model: 'm', content: [] }]);
    await expect(runTutor({ fen: ITALIAN, question: 'Hi', depth: 'quick' }, refusal.client)).rejects.toBeInstanceOf(TutorError);
    const garbage = scriptedClient([{ stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: 'not json' }] }]);
    await expect(runTutor({ fen: ITALIAN, question: 'Hi', depth: 'quick' }, garbage.client)).rejects.toMatchObject({ status: 502 });
  }, 60000);
});
