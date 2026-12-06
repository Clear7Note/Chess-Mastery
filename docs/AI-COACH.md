# The AI coach

The coach is Claude, called from the app's server through the official Anthropic SDK. This page covers setup, what it costs to run, how it is kept honest, and what has and has not been tested.

## Status

**The integration is complete in code and has not been exercised against the live Claude API.** The environment this was built in had no Claude API credentials, so no real request has been sent. What was tested instead:

- the full request pipeline with a scripted stand-in client: context building, the tool loop, rule checks on returned lines, hint-level enforcement (unit tests in `tests/unit/tutor.test.ts`);
- error handling for refusals and malformed output;
- the "not configured" state in the browser and the 503 answer from the API (browser tests).

The first live session may show small problems, most likely in request parameters. The server reports API errors in plain words, and `tutor.ts` is short.

## Set up

On the machine that runs the server:

```bash
ant auth login   # or set ANTHROPIC_API_KEY
```

- `ant auth login` opens a browser sign-in for a Claude Console account (separate from a claude.ai login). There is no key to create or store.
- Or copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY=...`. `.env` is ignored by git. Do not put the key anywhere in `src/`: anything there is shipped to browsers.
- If you use Claude Code and it warns that its own `/login` is expiring or has ended, run `/login` there before continuing. Otherwise Claude Code can switch to the `ant` sign-in without asking, which sends that conversation to the Console organization and bills it.

Restart the server, open **AI Coach** in the app and press **Test the connection**. That check asks the API for the model's details. It is free and sends no chess data.

Settings, all optional, in `.env`:

| Variable | Default | Meaning |
|---|---|---|
| `CHESS_TUTOR_MODEL` | `claude-opus-5-5` | Model id |
| `CHESS_TUTOR_EFFORT` | `medium` | Reasoning effort: `low`, `medium`, `high` |
| `CHESS_TUTOR_RATE_LIMIT` | `30` | Questions per client per five minutes |
| `CHESS_TUTOR_DISABLED` | `0` | `1` switches the coach off even when credentials exist |

## Cost

Each question is one conversation with Claude, usually with one to three tool calls, so a few model requests. You pay your Claude API account per token. The rate limit above is the only spending control in the app. If you put this on the public internet, add authentication in front of `/api/tutor` first: anyone who can reach it can spend your credits.

## How it is kept honest

A language model on its own will state illegal moves and wrong evaluations with confidence. The design assumes that and works around it.

1. **Facts first.** Before the model sees the question, the server computes facts from the position with ordinary code: material, every piece's square, loose pieces, pins, immediate threats, development, and Stockfish's top lines. The model is told to treat these as ground truth.
2. **A tool for checking.** The model has one tool, `analyze_line`. It plays a list of moves with the real rules and returns whether they are legal and what Stockfish thinks of the result. The instructions require it to check a line before claiming anything about it.
3. **Everything returned is re-checked.** Every variation in the answer is replayed with the rules on the server. Illegal lines are flagged and never offered as playable. Legal lines get an engine evaluation attached.
4. **Unverified moves are flagged.** Moves mentioned in the prose that are neither legal in the position nor part of a checked line are listed to the learner as "could not be verified".
5. **Hint levels are enforced by the server.** While the learner is solving, levels 1 to 3 strip playable lines from the answer whatever the model returned.
6. **No fallback text.** Without credentials, or when the API fails, the learner sees the error. Nothing is generated locally to look like a coach.
7. **Labelled.** Coach answers show the model name and are marked as AI-generated. Lesson text, which was machine-validated ahead of time, is kept visibly separate from live AI output.

The learner's question and lesson text are passed as data, and the instructions say so. That reduces, and does not remove, the chance that pasted text steers the model.

## What is sent to Anthropic

The position, the moves that led to it, the lesson title and current step text if any, the learner's rating if they entered one, the question, and the earlier turns of the same coach conversation. No name, email or other profile field is sent.

## Where the code is

- `server/tutorCore.ts`: position facts, line validation, unverified-move detection, hint policy. No network.
- `server/tutor.ts`: the Claude request, the tool loop, output parsing, error messages.
- `src/features/coach/`: the coach page, the dock inside lessons, and the client for `/api`.
