import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { reduceSession, startSession } from '@/core/training/session';
import {
  ESessionOrder,
  ESessionType,
  ETargetSide,
  type ISession,
  type TSessionEvent,
} from '@/core/training/types';

import { TrainingPanel } from './TrainingPanel';

const COMMENTED = '1. e4 e5 {Black answers in kind.} 2. Nf3 Nc6 *';

/** Starts a session on one or more PGNs, one chapter each, played as White. */
const startChapters = (pgns: string[], type = ESessionType.Train) => {
  const chapters = pgns.map((pgn, index) => {
    const parsed = parsePgn(pgn);
    if (!parsed.ok) throw new Error(parsed.error.message);
    return { id: `c${index}`, name: 'Italian', side: ETargetSide.White, drills: parsed.drills };
  });

  return startSession(
    { type: type, chapters: chapters, sidePick: ETargetSide.White, order: ESessionOrder.Sequence },
    () => 0,
  );
};

const play = (session: ISession, ...events: TSessionEvent[]) =>
  events.reduce(reduceSession, session);
const move = (uci: string): TSessionEvent => ({ type: 'userMove', uci });
const reply: TSessionEvent = { type: 'reply', random: 0 };

/** Renders the panel for a session's current attempt. */
const renderPanel = (session: ISession, showComments = true) => {
  const dispatch = vi.fn();
  const onFinish = vi.fn();

  render(
    <TrainingPanel
      session={session}
      attempt={session.currentAttempt!}
      dispatch={dispatch}
      showComments={showComments}
      onFinish={onFinish}
    />,
  );

  return { dispatch, onFinish };
};

describe('TrainingPanel', () => {
  it('shows the drill, the side, the move and what to do', () => {
    const { dispatch } = renderPanel(startChapters([COMMENTED]));

    expect(screen.getByRole('heading', { name: 'Italian' })).toBeInTheDocument();
    expect(screen.getByText('You play White')).toBeInTheDocument();
    expect(screen.getByText('Move 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Your moveWhite to play.');

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'hint' });
  });

  it('lists only the moves played, with a placeholder for the next one', () => {
    renderPanel(play(startChapters([COMMENTED]), move('e2e4'), reply));

    const moves = screen.getByRole('log', { name: 'Moves' });
    expect(moves).toHaveTextContent('1.e4e52.…');
    expect(moves).not.toHaveTextContent('Nf3');
  });

  it('shows the comment on the app’s move unless comments are off', () => {
    const session = play(startChapters([COMMENTED]), move('e2e4'), reply);
    renderPanel(session);
    expect(screen.getByText('Black · 1...e5')).toBeInTheDocument();
    expect(screen.getByText('Black answers in kind.')).toBeInTheDocument();
  });

  it('hides comments when they are turned off', () => {
    renderPanel(play(startChapters([COMMENTED]), move('e2e4'), reply), false);
    expect(screen.queryByText('Black answers in kind.')).not.toBeInTheDocument();
  });

  it('offers Retry and Learn after a wrong move, and Hint takes the move back first', () => {
    const { dispatch } = renderPanel(play(startChapters([COMMENTED]), move('d2d4')));

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(dispatch).toHaveBeenLastCalledWith({ type: 'retry' });

    fireEvent.click(screen.getByRole('button', { name: 'Learn' }));
    expect(dispatch).toHaveBeenLastCalledWith({ type: 'learn' });

    dispatch.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    expect(dispatch.mock.calls).toEqual([[{ type: 'retry' }], [{ type: 'hint' }]]);
  });

  it('offers Next drill after a drill that is not the last', () => {
    const session = play(
      startChapters([COMMENTED, '1. d4 d5 *']),
      move('e2e4'),
      reply,
      move('g1f3'),
      reply,
    );
    const { dispatch } = renderPanel(session);

    expect(screen.getByRole('status')).toHaveTextContent('Drill complete');
    fireEvent.click(screen.getByRole('button', { name: 'Next drill' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'nextDrill' });
  });

  it('offers Finish session after the last drill', () => {
    const session = play(startChapters([COMMENTED]), move('e2e4'), reply, move('g1f3'), reply);
    const { onFinish } = renderPanel(session);

    expect(screen.getByRole('status')).toHaveTextContent('Session completeAll 1 drill done.');
    fireEvent.click(screen.getByRole('button', { name: 'Finish session' }));
    expect(onFinish).toHaveBeenCalled();
  });

  it('shows no Hint in the learning step', () => {
    const learning = startChapters([COMMENTED], ESessionType.Learn);
    renderPanel(learning);
    expect(screen.queryByRole('button', { name: 'Hint' })).not.toBeInTheDocument();
  });

  it('offers Show again and Skip while practicing', () => {
    const learned = play(
      startChapters([COMMENTED], ESessionType.Learn),
      move('e2e4'),
      reply,
      move('g1f3'),
      reply,
      { type: 'continueLearning' },
    );
    const { dispatch } = renderPanel(learned);

    expect(screen.getByText('Practice 1 of 3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show again' }));
    expect(dispatch).toHaveBeenLastCalledWith({ type: 'showAgain' });
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(dispatch).toHaveBeenLastCalledWith({ type: 'skip' });
  });

  it('offers only Finish session once the last drill is skipped', () => {
    const learned = play(
      startChapters([COMMENTED], ESessionType.Learn),
      move('e2e4'),
      reply,
      move('g1f3'),
      reply,
      { type: 'continueLearning' },
    );
    const done = { ...learned, tasks: learned.tasks.map((task) => ({ ...task, done: true })) };
    const onFinish = vi.fn();

    render(
      <TrainingPanel
        session={done}
        attempt={done.currentAttempt!}
        isSessionDone
        dispatch={vi.fn()}
        showComments
        onFinish={onFinish}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Session completeAll 1 drill done.');
    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Finish session' }));
    expect(onFinish).toHaveBeenCalled();
  });
});
