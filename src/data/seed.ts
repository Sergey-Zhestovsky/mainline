import { ETargetSide } from '@/core/training/types';

import type { IChapterRecord } from './chapter/chapter.types';

// The Italian Game with the Evans Gambit and its main declines.
const SEED_PGN = `[Event "?"]
[Site "?"]
[Date "????.??.??"]
[Round "?"]
[White "?"]
[Black "?"]
[Result "*"]

1. e4 {White takes the center and frees the queen and bishop.} e5 {Black claims an
equal share of the center.} 2. Nf3 {Develops with an attack on e5.} Nc6 {Defends
e5 and develops.} 3. Bc4 {The Italian: the bishop aims at f7, the weakest point in
Black's camp.} Nf6 {The Two Knights: Black counterattacks e4 at once.} (3... Bc5
{The Giuoco Piano. Both bishops now eye the opponent's f-pawn.} 4. b4 {The Evans
Gambit. White gives a pawn to gain time for c3 and d4.} Bxb4 {Accepting is the
main line.} (4... Bb6 {The Evans Declined: the bishop stays on its diagonal.} 5. a4
{Threatening a5 to trap the bishop.} a6 6. a5 Ba7 7. c3 Nf6) (4... Nxb4 $6 {Taking
with the knight leaves White a tempo up after c3.} 5. c3 Nc6 $1 {Back to safety,
away from d5 and a6.} 6. d4 exd4 7. cxd4 Bb6 {White has a broad center for the
pawn.}) (4... Be7 {A quiet way to decline.} 5. a3 Nf6 6. d3 d6) (4... d5 $6 {Black
strikes back in the center, but it costs a pawn.} 5. exd5 Nxb4 6. O-O) 5. c3 {The
point of the gambit: the bishop is hit and d4 comes next.} Ba5 {The most popular
retreat; the bishop pins c3 for now.} 6. d4 d6 7. Qb3 {Pressure on f7 and b7 at
once.} Qe7 {Guards f7 and keeps b7 covered.}) 4. d3 {A quiet line: White keeps the
center closed and develops.} Bc5 (4... Bc5 5. O-O d6 {Both sides finish their
development before the middlegame plans begin.}) *`;

/**
 * The chapter a new database starts with, so there is something to train before the first
 * import. A finished row, minus its id and times: the name as it is saved, its key, and the drill
 * count and line keys the PGN pipeline gives for SEED_PGN. Tests check all of them still match.
 */
export const SEED_CHAPTER: Omit<IChapterRecord, 'id' | 'createdAt' | 'updatedAt'> = {
  name: 'Italian Game: Evans Gambit',
  nameKey: 'italian game: evans gambit',
  side: ETargetSide.White,
  pgn: SEED_PGN,
  drillCount: 6,
  lineKeys: [
    'b52180f70db536b1',
    'b0d6e64887a6b426',
    'f327a779af99d1c6',
    '351f37277ee5a6c3',
    'd05289cc5cce901c',
    'c00bf372145cae2f',
  ],
};
