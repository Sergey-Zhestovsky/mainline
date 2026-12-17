import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';

import { Board } from '@/components/Board/Board';
import { parsePgn } from '@/core/pgn/pgn';
import { ESide, type IDrill } from '@/core/pgn/types';
import { EAttemptPhase } from '@/core/training/types';
import { useDrillAttempt } from '@/hooks/useDrillAttempt';
import { Button } from '@/ui/Button/Button';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { cn } from '@/utils/cn';

export const Route = createFileRoute('/board-test')({
  component: BoardTestPage,
});

// A hardcoded drill until drills come from the user's chapters. It castles, to check that a king
// dropped on its rook's square counts as castling.
const DRILL_PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 d6 *';
const parsed = parsePgn(DRILL_PGN);
if (!parsed.ok || !parsed.drills[0]) throw new Error('The test drill does not parse.');
const DRILL = parsed.drills[0];

const SIDE_OPTIONS = [
  { value: ESide.White, label: 'White' },
  { value: ESide.Black, label: 'Black' },
] as const;

const STATUS: Record<EAttemptPhase, string> = {
  [EAttemptPhase.UserToMove]: 'Your move.',
  [EAttemptPhase.AppToMove]: 'Opponent is moving…',
  [EAttemptPhase.Wrong]: 'Wrong move. Click the board or Retry.',
  [EAttemptPhase.Complete]: 'Drill complete.',
};

/** Lists the drill's moves with their numbers: played ones in green, the next one highlighted. */
function DrillMoves({ drill, played }: { drill: IDrill; played: number }) {
  // The FEN's last field is the number of the first move. A drill that starts with Black's move
  // counts as if White's move came before it.
  const firstNumber = Number(drill.startFen.split(' ')[5]) || 1;
  const offset = drill.plies[0]?.color === ESide.Black ? 1 : 0;

  return (
    <ol aria-label="Drill moves" className="flex flex-wrap content-start gap-1 text-pgn">
      {drill.plies.map((ply, index) => {
        const moveNumber = firstNumber + Math.floor((index + offset) / 2);
        const isWhite = ply.color === ESide.White;
        let label = '';
        if (isWhite) label = `${moveNumber}.`;
        else if (index === 0) label = `${moveNumber}...`;

        return (
          <li
            key={index}
            className={cn(
              'rounded-sm px-1',
              index < played && 'text-ok-text',
              index === played && 'bg-accent font-semibold text-on-accent',
            )}
          >
            {label && <span className="mr-0.5 text-muted">{label}</span>}
            {ply.san}
          </li>
        );
      })}
    </ol>
  );
}

function BoardTestPage() {
  const [side, setSide] = useState(ESide.White);
  const { attempt, dispatch } = useDrillAttempt(DRILL, side);

  return (
    <div className="mx-auto flex max-w-300 flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-4">
        <SegmentedControl
          options={SIDE_OPTIONS}
          value={side}
          onValueChange={setSide}
          aria-label="Side to play"
        />
        <p role="status" className="text-body">
          {STATUS[attempt.phase]}
        </p>
        {attempt.phase === EAttemptPhase.Wrong && (
          <Button variant="secondary" onClick={() => dispatch({ type: 'retry' })}>
            Retry
          </Button>
        )}
        {attempt.phase === EAttemptPhase.Complete && (
          <Button onClick={() => dispatch({ type: 'restart' })}>Retry drill</Button>
        )}
      </div>
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="w-full max-w-240">
          <Board attempt={attempt} onEvent={dispatch} />
        </div>
        <div className="md:w-56">
          <DrillMoves drill={DRILL} played={attempt.played.length} />
        </div>
      </div>
    </div>
  );
}
