import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { reduceSession, startSession } from '@/core/training/session';
import { ESessionOrder, ESessionType, ETargetSide } from '@/core/training/types';
import { ESound, playSounds } from '@/utils/sounds';

import { Board } from './Board';

vi.mock('@/utils/sounds', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/sounds')>()),
  playSounds: vi.fn(),
  preloadSounds: vi.fn(),
}));

const parsed = parsePgn('1. e4 e5 2. Nf3 *');
if (!parsed.ok) throw new Error(parsed.error.message);

/** Starts a session on the one drill, from one side. */
const startDrill = (side: ETargetSide) => {
  const chapter = { id: 'chapter', name: 'Chapter', side, drills: parsed.drills };
  return startSession(
    {
      type: ESessionType.Train,
      chapters: [chapter],
      sidePick: side,
      order: ESessionOrder.Sequence,
    },
    () => 0,
  );
};

const start = startDrill(ETargetSide.White);
const correct = reduceSession(start, { type: 'userMove', uci: 'e2e4' });
const wrong = reduceSession(start, { type: 'userMove', uci: 'd2d4' });

describe('Board', () => {
  beforeEach(() => {
    vi.mocked(playSounds).mockClear();
  });

  it('plays a sound for a move when sounds are on, but not for the first position', () => {
    const { rerender } = render(
      <Board attempt={start.currentAttempt!} onAction={vi.fn()} playSounds />,
    );
    expect(playSounds).not.toHaveBeenCalled();

    rerender(<Board attempt={correct.currentAttempt!} onAction={vi.fn()} playSounds />);
    expect(playSounds).toHaveBeenCalledWith([ESound.MoveSelf, ESound.MoveCorrect]);
  });

  it('plays no sound when sounds are off or the board is locked', () => {
    const { rerender } = render(<Board attempt={start.currentAttempt!} onAction={vi.fn()} />);
    rerender(<Board attempt={correct.currentAttempt!} onAction={vi.fn()} />);
    rerender(<Board attempt={wrong.currentAttempt!} onAction={vi.fn()} playSounds isLocked />);
    expect(playSounds).not.toHaveBeenCalled();
  });

  it('turns the board to the user side', () => {
    const { container } = render(
      <Board
        attempt={startDrill(ETargetSide.Black).currentAttempt!}

        onAction={vi.fn()}
      />,
    );

    expect(container.querySelector('.cg-wrap')).toHaveClass('orientation-black');
  });

  it('marks a correct move green with a tick', async () => {
    const { container } = render(<Board attempt={correct.currentAttempt!} onAction={vi.fn()} />);

    await waitFor(() => {
      expect(container.querySelectorAll('square.ok')).toHaveLength(2);
    });
    expect(container.querySelector('.mn-board-badge-ok')).toBeInTheDocument();
  });

  it('marks a wrong move red with a cross, and undoes it on a board click', async () => {
    const onAction = vi.fn();
    const { container } = render(<Board attempt={wrong.currentAttempt!} onAction={onAction} />);

    await waitFor(() => {
      expect(container.querySelectorAll('square.bad')).toHaveLength(2);
    });
    expect(container.querySelector('.mn-board-badge-bad')).toBeInTheDocument();

    const board = container.querySelector('cg-board')!;
    fireEvent.pointerDown(board);
    fireEvent.click(board);
    expect(onAction).toHaveBeenCalledWith({ type: 'retry' });
  });

  it('keeps a wrong move made by clicking squares, though the click ends after it lands', () => {
    const onAction = vi.fn();
    const { container, rerender } = render(
      <Board attempt={start.currentAttempt!} onAction={onAction} />,
    );
    const board = container.querySelector('cg-board')!;

    fireEvent.pointerDown(board);
    rerender(<Board attempt={wrong.currentAttempt!} onAction={onAction} />);
    fireEvent.click(board);

    expect(onAction).not.toHaveBeenCalled();
  });

  it('marks the piece of a hint, then draws its move as an arrow', async () => {
    const piece = reduceSession(start, { type: 'hint' });
    const { container, rerender } = render(
      <Board attempt={piece.currentAttempt!} onAction={vi.fn()} />,
    );

    await waitFor(() => {
      expect(container.querySelector('square.hint')).toBeInTheDocument();
    });
    expect(container.querySelector('.cg-shapes line')).not.toBeInTheDocument();

    const arrow = reduceSession(piece, { type: 'hint' });
    rerender(<Board attempt={arrow.currentAttempt!} onAction={vi.fn()} />);

    await waitFor(() => {
      expect(container.querySelector('.cg-shapes line')).toBeInTheDocument();
    });
  });

  it('draws the move to learn as an arrow in the learn color, without the hint mark', async () => {
    const chapter = {
      id: 'chapter',
      name: 'Chapter',
      side: ETargetSide.White,
      drills: parsed.drills,
    };
    const learning = startSession(
      {
        type: ESessionType.Learn,
        chapters: [chapter],
        sidePick: ETargetSide.White,
        order: ESessionOrder.Sequence,
      },
      () => 0,
    );
    const { container } = render(<Board attempt={learning.currentAttempt!} onAction={vi.fn()} />);

    await waitFor(() => {
      expect(container.querySelector('.cg-shapes line')).toHaveAttribute('stroke', '#fcb22b');
    });
    expect(container.querySelector('square.hint')).not.toBeInTheDocument();
  });

  it('lets no piece move and undoes no wrong move while locked', () => {
    const onAction = vi.fn();
    const { container } = render(
      <Board attempt={wrong.currentAttempt!} onAction={onAction} isLocked />,
    );

    const board = container.querySelector('cg-board')!;
    fireEvent.pointerDown(board);
    fireEvent.click(board);
    expect(onAction).not.toHaveBeenCalled();
    expect(container.querySelector('.mn-board')).toHaveClass('mn-board-locked');
  });

  it('sends nothing on a board click when no move is wrong', () => {
    const onAction = vi.fn();
    const { container } = render(<Board attempt={start.currentAttempt!} onAction={onAction} />);

    const board = container.querySelector('cg-board')!;
    fireEvent.pointerDown(board);
    fireEvent.click(board);
    expect(onAction).not.toHaveBeenCalled();
  });
});
