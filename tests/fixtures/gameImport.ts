/**
 * Stand-ins for the answers of the two sites' public game APIs, in the shapes their documentation describes.
 * The players and games are invented.
 */
export const LICHESS_PGN = `[Event "Rated blitz game"]
[Site "https://lichess.org/AbCd1234"]
[Date "2026.11.30"]
[White "study_player"]
[Black "river_knight"]
[Result "1-0"]
[UTCDate "2026.11.30"]
[UTCTime "18:02:11"]
[WhiteElo "1312"]
[BlackElo "1298"]
[WhiteRatingDiff "+6"]
[BlackRatingDiff "-6"]
[Variant "Standard"]
[TimeControl "300+3"]
[ECO "C50"]
[Opening "Italian Game: Giuoco Pianissimo"]
[Termination "Normal"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. Nc3 d6 6. Bg5 h6 7. Bh4 g5 8. Bg3 Bg4 9. h3 Bh5 10. Qd2 Qd7 11. O-O-O O-O-O 1-0


[Event "Rated rapid game"]
[Site "https://lichess.org/WxYz5678"]
[Date "2026.11.29"]
[White "quiet_bishop"]
[Black "Study_Player"]
[Result "1/2-1/2"]
[UTCDate "2026.11.29"]
[UTCTime "09:40:00"]
[WhiteElo "1340"]
[BlackElo "1306"]
[Variant "Standard"]
[TimeControl "600+0"]
[ECO "B10"]
[Opening "Caro-Kann Defense"]
[Termination "Normal"]

1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6 6. Bf4 Bg4 7. Qb3 Qd7 8. Nd2 e6 1/2-1/2


[Event "Casual Chess960 game"]
[Site "https://lichess.org/Nine6000"]
[Date "2026.11.28"]
[White "study_player"]
[Black "someone_else"]
[Result "0-1"]
[Variant "Chess960"]
[TimeControl "300+0"]
[FEN "bnrqkbnr/pppppppp/8/8/8/8/PPPPPPPP/BNRQKBNR w KQkq - 0 1"]
[SetUp "1"]

1. e4 e5 2. Nf3 0-1


[Event "Rated bullet game"]
[Site "https://lichess.org/Abort001"]
[Date "2026.11.27"]
[White "study_player"]
[Black "left_early"]
[Result "*"]
[Variant "Standard"]
[TimeControl "60+0"]

1. e4 *
`;

const cc = (n: number, white: string, black: string, result: string, moves: string, extra = '') => `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.12.0${n}"]
[Round "-"]
[White "${white}"]
[Black "${black}"]
[Result "${result}"]
[CurrentPosition "8/8/8/8/8/8/8/8 w - - 0 1"]
[Timezone "UTC"]
[ECO "C44"]
[ECOUrl "https://www.chess.com/openings/Scotch-Game"]
[UTCDate "2026.12.0${n}"]
[UTCTime "20:1${n}:00"]
[WhiteElo "1105"]
[BlackElo "1123"]
[TimeControl "600"]
[Termination "${white} won by resignation"]
[StartTime "20:1${n}:00"]
[EndDate "2026.12.0${n}"]
[EndTime "20:2${n}:00"]
[Link "https://www.chess.com/game/live/90000000${n}"]
${extra}
${moves} ${result}
`;
const CLOCKED = '1. e4 {[%clk 0:09:59.9]} 1... e5 {[%clk 0:09:58.2]} 2. Nf3 {[%clk 0:09:55]} 2... Nc6 {[%clk 0:09:54.1]} 3. d4 {[%clk 0:09:50]} 3... exd4 {[%clk 0:09:49]} 4. Nxd4 {[%clk 0:09:44.3]} 4... Nf6 {[%clk 0:09:40]}';

export const CHESSCOM_ARCHIVES = (base: string, user: string) => ({ archives: [`${base}/pub/player/${user}/games/2026/10`, `${base}/pub/player/${user}/games/2026/11`, `${base}/pub/player/${user}/games/2026/12`] });
export const CHESSCOM_MONTHS: Record<string, { games: Record<string, unknown>[] }> = {
  '2026/12': { games: [
    { url: 'https://www.chess.com/game/live/900000001', pgn: cc(1, 'Study_Player', 'pawn_storm', '1-0', CLOCKED), time_control: '600', end_time: 1796156400, rated: true, time_class: 'rapid', rules: 'chess', white: { username: 'Study_Player', rating: 1105, result: 'win' }, black: { username: 'pawn_storm', rating: 1123, result: 'resigned' } },
    { url: 'https://www.chess.com/game/live/900000002', pgn: cc(2, 'far_rook', 'Study_Player', '0-1', CLOCKED), time_control: '600', end_time: 1796242800, rated: true, time_class: 'rapid', rules: 'chess', white: { username: 'far_rook', rating: 1090, result: 'checkmated' }, black: { username: 'Study_Player', rating: 1113, result: 'win' } },
    { url: 'https://www.chess.com/game/live/900000003', pgn: cc(3, 'Study_Player', 'nine_sixty', '1-0', '1. e4 e5', '[Variant "Chess960"]\n[SetUp "1"]\n[FEN "bnrqkbnr/pppppppp/8/8/8/8/PPPPPPPP/BNRQKBNR w KQkq - 0 1"]'), time_control: '600', end_time: 1796329200, rated: false, time_class: 'rapid', rules: 'chess960', white: { username: 'Study_Player' }, black: { username: 'nine_sixty' } },
  ] },
  '2026/11': { games: [
    { url: 'https://www.chess.com/game/daily/800000004', pgn: cc(4, 'slow_mover', 'Study_Player', '1/2-1/2', '1. d4 d5 2. c4 e6 3. Nc3 Nf6').replace('[TimeControl "600"]', '[TimeControl "1/86400"]'), time_control: '1/86400', end_time: 1793000000, rated: true, time_class: 'daily', rules: 'chess', white: { username: 'slow_mover' }, black: { username: 'Study_Player' } },
  ] },
  '2026/10': { games: [
    { url: 'https://www.chess.com/game/live/700000005', pgn: cc(5, 'Study_Player', 'old_game', '0-1', '1. e4 c5 2. Nf3 d6'), time_control: '180+2', end_time: 1790000000, rated: true, time_class: 'blitz', rules: 'chess', white: { username: 'Study_Player' }, black: { username: 'old_game' } },
  ] },
};
