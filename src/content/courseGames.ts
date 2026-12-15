/**
 * The published games the lessons are built on, and which lessons follow each. The players and events are those of
 * tests/fixtures/games/published.json, where every score is kept as its source prints it; tests/unit/game-scores.test.ts
 * checks that this list agrees with that file and that each lesson named here follows its game position for position.
 */
export interface CourseGame { id: string; white: string; black: string; event: string; year: number; lessons: string[] }

export const COURSE_GAMES: CourseGame[] = [
  { id: 'opera', white: 'Paul Morphy', black: 'Duke of Brunswick and Count Isouard', event: 'Paris 1858', year: 1858, lessons: ['b4-m1-lasting'] },
  { id: 'lasker-bauer', white: 'Emanuel Lasker', black: 'Johann Bauer', event: 'Amsterdam 1889', year: 1889, lessons: ['b3-m3-pawn-shield', 'b4-m3-sacrifices'] },
  { id: 'marshall-capablanca-1909', white: 'Frank Marshall', black: 'José Raúl Capablanca', event: 'Match, New York 1909', year: 1909, lessons: ['b4-m6-majority', 'b4-m6-transition'] },
  { id: 'rubinstein-lasker', white: 'Akiba Rubinstein', black: 'Emanuel Lasker', event: 'St Petersburg 1909', year: 1909, lessons: ['b3-m5-rook-activity', 'b4-m3-quiet'] },
  { id: 'reti-tartakower', white: 'Richard Réti', black: 'Savielly Tartakower', event: 'Vienna 1910', year: 1910, lessons: ['b2-m1-decoy', 'b2-m1-deflection'] },
  { id: 'winter-capablanca', white: 'William Winter', black: 'José Raúl Capablanca', event: 'Hastings 1919', year: 1919, lessons: ['b4-m1-factors', 'b4-m1-plan'] },
  { id: 'samisch-nimzowitsch-1923', white: 'Friedrich Sämisch', black: 'Aron Nimzowitsch', event: 'Copenhagen 1923', year: 1923, lessons: ['b5-m1-domination'] },
  { id: 'capablanca-tartakower', white: 'José Raúl Capablanca', black: 'Savielly Tartakower', event: 'New York 1924', year: 1924, lessons: ['b3-m5-rook-activity'] },
  { id: 'johner-nimzowitsch-1926', white: 'Paul Johner', black: 'Aron Nimzowitsch', event: 'Dresden 1926', year: 1926, lessons: ['b5-m1-restraint'] },
  { id: 'capablanca-treybal-1929', white: 'José Raúl Capablanca', black: 'Karel Treybal', event: 'Karlsbad 1929', year: 1929, lessons: ['b5-m1-closed'] },
  { id: 'flohr-botvinnik-6', white: 'Salo Flohr', black: 'Mikhail Botvinnik', event: 'Match, game 6, Leningrad 1933', year: 1933, lessons: ['b4-m6-bishop-pair'] },
  { id: 'botvinnik-capablanca-1938', white: 'Mikhail Botvinnik', black: 'José Raúl Capablanca', event: 'AVRO tournament, Rotterdam 1938', year: 1938, lessons: ['b6-m2-imbalance'] },
  { id: 'botvinnik-zagoriansky-1943', white: 'Mikhail Botvinnik', black: 'Evgeny Zagoriansky', event: 'Sverdlovsk 1943', year: 1943, lessons: ['b5-m1-second-front'] },
  { id: 'reshevsky-petrosian', white: 'Samuel Reshevsky', black: 'Tigran Petrosian', event: 'Candidates Tournament, Zurich 1953', year: 1953, lessons: ['b4-m4-exchange'] },
  { id: 'taimanov-najdorf-1953', white: 'Mark Taimanov', black: 'Miguel Najdorf', event: 'Candidates Tournament, Zurich 1953', year: 1953, lessons: ['b5-m1-long-attack'] },
  { id: 'petrosian-unzicker-1960', white: 'Tigran Petrosian', black: 'Wolfgang Unzicker', event: 'West Germany against the Soviet Union, Hamburg 1960', year: 1960, lessons: ['b6-m2-prevent'] },
  { id: 'fischer-petrosian-7', white: 'Bobby Fischer', black: 'Tigran Petrosian', event: 'Candidates final, Buenos Aires 1971, game 7', year: 1971, lessons: ['b4-m1-lasting'] },
  { id: 'fischer-spassky-6', white: 'Bobby Fischer', black: 'Boris Spassky', event: 'World Championship, Reykjavik 1972, game 6', year: 1972, lessons: ['b3-m2-hanging-pawns', 'b4-m5-critical'] },
  { id: 'spassky-fischer-3', white: 'Boris Spassky', black: 'Bobby Fischer', event: 'World Championship, Reykjavik 1972, game 3', year: 1972, lessons: ['b5-m1-concessions'] },
  { id: 'karpov-unzicker-1974', white: 'Anatoly Karpov', black: 'Wolfgang Unzicker', event: 'Olympiad, Nice 1974', year: 1974, lessons: ['b5-m1-stages'] },
  { id: 'kasparov-andersson-1981', white: 'Garry Kasparov', black: 'Ulf Andersson', event: 'Tilburg 1981', year: 1981, lessons: ['b5-m1-initiative'] },
  { id: 'karpov-kasparov-16', white: 'Anatoly Karpov', black: 'Garry Kasparov', event: 'World Championship, Moscow 1985, game 16', year: 1985, lessons: ['b4-m4-pawn', 'b4-m4-restricted'] },
  { id: 'kasparov-shirov-1994', white: 'Garry Kasparov', black: 'Alexei Shirov', event: 'Credit Suisse Masters, Horgen 1994', year: 1994, lessons: ['b6-m2-exchange'] },
  { id: 'kasparov-kramnik-2000-1', white: 'Garry Kasparov', black: 'Vladimir Kramnik', event: 'World Championship match, London 2000, game 1', year: 2000, lessons: ['b7-m2-innovation', 'b7-m3-opponent'] },
  { id: 'kramnik-leko-2004-8', white: 'Vladimir Kramnik', black: 'Peter Leko', event: 'World Championship match, Brissago 2004, game 8', year: 2004, lessons: ['b7-m2-investigate', 'b7-m3-prepare'] },
  { id: 'leko-kramnik-2004-1', white: 'Peter Leko', black: 'Vladimir Kramnik', event: 'World Championship match, Brissago 2004, game 1', year: 2004, lessons: ['b7-m2-rare-endings'] },
  { id: 'kramnik-anand-2008-3', white: 'Vladimir Kramnik', black: 'Viswanathan Anand', event: 'World Championship match, Bonn 2008, game 3', year: 2008, lessons: ['b7-m1-compensation'] },
  { id: 'kramnik-anand-2008-5', white: 'Vladimir Kramnik', black: 'Viswanathan Anand', event: 'World Championship match, Bonn 2008, game 5', year: 2008, lessons: ['b7-m1-compare'] },
  { id: 'carlsen-anand-2013-5', white: 'Magnus Carlsen', black: 'Viswanathan Anand', event: 'World Championship match, Chennai 2013, game 5', year: 2013, lessons: ['b6-m3-model'] },
  { id: 'carlsen-karjakin-2016-10', white: 'Magnus Carlsen', black: 'Sergey Karjakin', event: 'World Championship match, New York 2016, game 10', year: 2016, lessons: ['b7-m1-edge'] },
];
