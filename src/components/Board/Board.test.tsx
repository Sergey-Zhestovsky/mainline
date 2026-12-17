import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { ESide } from '@/core/pgn/types';
import { reduceAttempt, startAttempt } from '@/core/training/attempt';

import { Board } from './Board';

const parsed = parsePgn('1. e4 e5 2. Nf3 *');
if (!parsed.ok) throw new Error(parsed.error.message);
const DRILL = parsed.drills[0]!;

const start = startAttempt(DRILL, ESide.White);
const correct = reduceAttempt(start, { type: 'userMove', uci: 'e2e4' });
const wrong = reduceAttempt(start, { type: 'userMove', uci: 'd2d4' });

describe('Board', () => {
  it('turns the board to the user side', () => {
    const { container } = render(
      <Board attempt={startAttempt(DRILL, ESide.Black)} onEvent={vi.fn()} />,
    );

    expect(container.querySelector('.cg-wrap')).toHaveClass('orientation-black');
  });

  it('marks a correct move green with a tick', async () => {
    const { container } = render(<Board attempt={correct} onEvent={vi.fn()} />);

    await waitFor(() => {
      expect(container.querySelectorAll('square.ok')).toHaveLength(2);
    });
    expect(container.querySelector('.mn-board-badge-ok')).toBeInTheDocument();
  });

  it('marks a wrong move red with a cross, and undoes it on a board click', async () => {
    const onEvent = vi.fn();
    const { container } = render(<Board attempt={wrong} onEvent={onEvent} />);

    await waitFor(() => {
      expect(container.querySelectorAll('square.bad')).toHaveLength(2);
    });
    expect(container.querySelector('.mn-board-badge-bad')).toBeInTheDocument();

    fireEvent.click(container.querySelector('cg-board')!);
    expect(onEvent).toHaveBeenCalledWith({ type: 'retry' });
  });

  it('sends nothing on a board click when no move is wrong', () => {
    const onEvent = vi.fn();
    const { container } = render(<Board attempt={start} onEvent={onEvent} />);

    fireEvent.click(container.querySelector('cg-board')!);
    expect(onEvent).not.toHaveBeenCalled();
  });
});
