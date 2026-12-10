# Published game scores

`published.json` holds the scores of the nine classical games the course uses, as printed by the source named
beside each one (read on 2026-12-10). A game score is a record of facts; the wording and notes of the sources are
not copied here.

`tests/unit/game-scores.test.ts` checks that the model games are move for move the published scores, and that
every position a lesson takes from one of these games really occurs in it.

One score needs a remark. For Fischer–Petrosian (1971, game 7) some game collections give Black's last move as
33...Nxb4. The score printed at the time gives 33...Nxf4, and so does a correction published by ChessBase
(https://en.chessbase.com/post/historical-riddle-fischer-petrosian-game-7-1971/1). The course follows 33...Nxf4.
