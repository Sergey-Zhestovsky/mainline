import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';

import { Board } from '@/components/Board/Board';
import { parsePgn } from '@/core/pgn/pgn';
import { ESide, type IDrill } from '@/core/pgn/types';
import { isLearnDone } from '@/core/training/attempt';
import { LEARN_PRACTICE_RUNS } from '@/core/training/constants';
import { canStartLearning } from '@/core/training/session';
import {
  EAttemptPhase,
  EHintLevel,
  ELearnStep,
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type IAttempt,
  type ISession,
  type ISessionChapter,
  type ISessionStartInput,
  type TSessionAction,
} from '@/core/training/types';
import {
  buildHintView,
  buildSessionProgress,
  findMoveComments,
  type IHintView,
  type IMoveComment,
} from '@/core/training/view';
import { useTrainingSession } from '@/hooks/useTrainingSession';
import { Button } from '@/ui/Button/Button';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { SideChip } from '@/ui/SideChip/SideChip';
import { cn } from '@/utils/cn';

export const Route = createFileRoute('/board-test')({
  component: BoardTestPage,
});

// A hardcoded chapter until chapters come from storage: the Italian with the Evans Gambit.
const CHAPTER_PGN = `[Event "?"]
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

// Promotions from a set position: a capture, a check, underpromotions to a rook and a knight,
// and Black promoting in reply. Every piece of the picker is right somewhere.
const PROMOTION_PGN = `[FEN "r3k3/1P4P1/8/8/8/8/1p6/R3K3 w - - 0 1"]
[SetUp "1"]

1. bxa8=Q+ {A capture that promotes, with check.} (1. b8=R+ {An underpromotion to a rook,
also with check.} Rxb8 2. g8=Q+ Kd7) 1... Kf7 2. g8=N {The knight: a queen would do too,
but this line wants the knight.} (2. g8=Q+ Ke7) 2... bxa1=N {Black captures and underpromotes to a knight.}
(2... b1=N {Black underpromotes to a knight.}) (2... b1=Q+ 3. Kd2) 3. Kd2 *`;

/** Parses a hardcoded chapter, played from both sides. */
const parseChapter = (id: string, name: string, pgn: string): ISessionChapter => {
  const parsed = parsePgn(pgn);
  if (!parsed.ok) throw new Error(`Test chapter ${name}: ${parsed.error.message}`);
  return { id: id, name: name, side: ETargetSide.Both, drills: parsed.drills };
};

const CHAPTERS = {
  italian: parseChapter('italian', 'Italian Game', CHAPTER_PGN),
  promotion: parseChapter('promotion', 'Promotions', PROMOTION_PGN),
};

type TChapterId = keyof typeof CHAPTERS;

const CHAPTER_OPTIONS = [
  { value: 'italian', label: 'Italian' },
  { value: 'promotion', label: 'Promotions' },
] as const satisfies readonly { value: TChapterId; label: string }[];

const SIDE_OPTIONS = [
  { value: ETargetSide.White, label: 'White' },
  { value: ETargetSide.Black, label: 'Black' },
  { value: ETargetSide.Both, label: 'Both' },
] as const;

const ORDER_OPTIONS = [
  { value: ESessionOrder.Sequence, label: 'In order' },
  { value: ESessionOrder.Shuffle, label: 'Shuffle' },
] as const;

const TYPE_OPTIONS = [
  { value: ESessionType.Train, label: 'Train' },
  { value: ESessionType.Learn, label: 'Learn' },
] as const;

const STATUS: Record<EAttemptPhase, string> = {
  [EAttemptPhase.UserToMove]: 'Your move.',
  [EAttemptPhase.AppToMove]: 'Opponent is moving…',
  [EAttemptPhase.Wrong]: 'Wrong move. Click the board or Retry.',
  [EAttemptPhase.Complete]: 'Drill complete.',
};

/** Finds the drill of the first candidate task. The candidates share every move played so far. */
const getCurrentDrill = (session: ISession): IDrill => {
  return session.tasks[session.currentAttempt!.candidateTasks[0]!]!.drill;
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

interface IAttemptPanelProps {
  session: ISession;
  dispatch: (action: TSessionAction) => void;
}

/** Shows the author's comment under the move it belongs to, such as "White · 6.Be3". */
function MoveCommentNote({ comment }: { comment: IMoveComment }) {
  const side = comment.side === ESide.White ? 'White' : 'Black';
  const dots = comment.side === ESide.White ? '.' : '...';

  return (
    <div className="flex flex-col gap-1 rounded-xl bg-sunken px-4 py-3.5">
      <p className="text-caption text-muted">
        {side} · {comment.moveNumber}
        {dots}
        {comment.san}
      </p>
      <p className="text-body">{comment.text}</p>
    </div>
  );
}

/** Words the hint: the piece first, then the whole move. */
const describeHint = (hint: IHintView) => {
  if (hint.level === EHintLevel.Piece) {
    return `Move the ${hint.piece}. Click Hint again to see the full move.`;
  }

  return `Play ${hint.san}.`;
};

/** Names the next run of a drill being learned, for the button that starts it. */
const nameNextRun = ({ learn }: IAttempt) => {
  if (learn?.step !== ELearnStep.Practice) return 'Start practice';
  return learn.completedRuns === LEARN_PRACTICE_RUNS - 1 ? 'Final practice' : 'Practice again';
};

/** Words what the user is to do now, for the status line. */
const describeStatus = (attempt: IAttempt, hint: IHintView | null) => {
  const { learn, phase } = attempt;
  const runs = LEARN_PRACTICE_RUNS;

  if (phase === EAttemptPhase.Wrong) return STATUS[phase];

  if (learn?.step === ELearnStep.Learning) {
    if (phase === EAttemptPhase.Complete) return 'Learning step done. Now practice the line.';
    return `Learning step. Play the arrow move. Every move of yours is shown; then you practice the line ${runs} times.`;
  }

  if (learn && !isLearnDone(attempt)) {
    if (phase === EAttemptPhase.Complete) return `Practice ${learn.completedRuns} of ${runs} done.`;
    if (hint) return describeHint(hint);
    return `Practice ${learn.completedRuns + 1} of ${runs}. Play the line from memory. Wrong moves and hints don't reset the count.`;
  }

  return hint ? describeHint(hint) : STATUS[phase];
};

/** Shows where the session stands, the end-of-drill buttons and the line to play. */
function AttemptPanel({ session, dispatch }: IAttemptPanelProps) {
  const attempt = session.currentAttempt;
  const progress = buildSessionProgress(session);
  if (!attempt || !progress) return null;

  const comments = findMoveComments(session);
  const hint = buildHintView(attempt);
  const { learn, phase } = attempt;
  const isLearning = learn?.step === ELearnStep.Learning;
  const isPracticing = learn?.step === ELearnStep.Practice && !isLearnDone(attempt);
  const isDrillDone = phase === EAttemptPhase.Complete && isLearnDone(attempt);
  const isLastTask = session.tasks.every((task) => task.done);
  const lines = progress.lineCount > 1 ? ` · ${progress.lineCount} lines possible` : '';
  const { minMoveCount, maxMoveCount } = progress;
  const moveCount =
    minMoveCount === maxMoveCount ? `${maxMoveCount}` : `${minMoveCount}–${maxMoveCount}`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-title-sm">
        Drill {progress.drillNumber} of {progress.drillCount}
        {progress.chapterName && ` · ${progress.chapterName}`}
        {lines}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-caption">You play</span>
        <SideChip side={progress.side} />
        <span className="rounded-full bg-chip px-2.5 py-1.25 text-caption">
          Move {progress.moveNumber} of {moveCount}
        </span>
      </div>
      <p role="status" className="text-body">
        {describeStatus(attempt, hint)}
      </p>
      {comments.map((comment) => (
        <MoveCommentNote key={`${comment.moveNumber}${comment.side}`} comment={comment} />
      ))}
      <div className="flex flex-wrap gap-2">
        {phase === EAttemptPhase.UserToMove && !isLearning && (
          <Button
            variant="secondary"
            disabled={hint?.level === EHintLevel.Arrow}
            onClick={() => dispatch({ type: 'hint' })}
          >
            Hint
          </Button>
        )}
        {canStartLearning(session) && (
          <Button variant="secondary" onClick={() => dispatch({ type: 'learn' })}>
            Learn
          </Button>
        )}
        {phase === EAttemptPhase.Wrong && (
          <Button variant="secondary" onClick={() => dispatch({ type: 'retry' })}>
            Retry
          </Button>
        )}
        {isPracticing && (
          <>
            <Button variant="secondary" onClick={() => dispatch({ type: 'showAgain' })}>
              Show again
            </Button>
            <Button variant="secondary" onClick={() => dispatch({ type: 'skip' })}>
              Skip
            </Button>
          </>
        )}
        {phase === EAttemptPhase.Complete && !isLearnDone(attempt) && (
          <Button onClick={() => dispatch({ type: 'continueLearning' })}>
            {nameNextRun(attempt)}
          </Button>
        )}
        {isDrillDone && (
          <>
            <Button variant="secondary" onClick={() => dispatch({ type: 'retryDrill' })}>
              Retry drill
            </Button>
            <Button onClick={() => dispatch({ type: 'nextDrill' })}>
              {isLastTask ? 'Finish' : 'Next drill'}
            </Button>
          </>
        )}
      </div>
      <DrillMoves drill={getCurrentDrill(session)} played={attempt.played.length} />
    </div>
  );
}

/** Runs one session. A new input starts a new one. */
function TrainingSession({
  input,
  onRestart,
}: {
  input: ISessionStartInput;
  onRestart: () => void;
}) {
  const { session, dispatch } = useTrainingSession(input);

  if (!session.currentAttempt) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="status" className="text-body">
          Session complete: {session.tasks.length} drills played.
        </p>
        <Button onClick={onRestart}>Start again</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <div className="w-full max-w-240">
        <Board attempt={session.currentAttempt} onAction={dispatch} />
      </div>
      <div className="md:w-64">
        <AttemptPanel session={session} dispatch={dispatch} />
      </div>
    </div>
  );
}

function BoardTestPage() {
  const [chapterId, setChapterId] = useState<TChapterId>('italian');
  const [sidePick, setSidePick] = useState(ETargetSide.White);
  const [order, setOrder] = useState(ESessionOrder.Sequence);
  const [type, setType] = useState(ESessionType.Train);
  // Start again mounts a fresh session through the key.
  const [run, setRun] = useState(0);

  // A chapter, type, side or order change starts a new session.
  const input = useMemo((): ISessionStartInput => {
    return { type: type, chapters: [CHAPTERS[chapterId]], sidePick: sidePick, order: order };
  }, [chapterId, type, sidePick, order]);

  return (
    <div className="mx-auto flex max-w-300 flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-4">
        <SegmentedControl
          options={CHAPTER_OPTIONS}
          value={chapterId}
          onValueChange={setChapterId}
          aria-label="Chapter"
        />
        <SegmentedControl
          options={TYPE_OPTIONS}
          value={type}
          onValueChange={setType}
          aria-label="Session type"
        />
        <SegmentedControl
          options={SIDE_OPTIONS}
          value={sidePick}
          onValueChange={setSidePick}
          aria-label="Side to play"
        />
        <SegmentedControl
          options={ORDER_OPTIONS}
          value={order}
          onValueChange={setOrder}
          aria-label="Order"
        />
      </div>
      <TrainingSession key={run} input={input} onRestart={() => setRun((count) => count + 1)} />
    </div>
  );
}
