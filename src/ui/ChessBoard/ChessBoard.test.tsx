import type { Api } from '@lichess-org/chessground/api';
import type { Key } from '@lichess-org/chessground/types';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ChessBoard } from './ChessBoard';

// Passes every call through, keeping the last instance so tests can read its state.
const { apis } = vi.hoisted(() => ({ apis: [] as Api[] }));

vi.mock('@lichess-org/chessground', async (importOriginal) => {
  const original = await importOriginal<typeof import('@lichess-org/chessground')>();

  return {
    ...original,
    Chessground: (...args: Parameters<typeof original.Chessground>) => {
      const api = original.Chessground(...args);
      apis.push(api);
      return api;
    },
  };
});

const lastApi = () => apis.at(-1);

describe('ChessBoard', () => {
  it('shows the start position by default', () => {
    const { container } = render(<ChessBoard />);

    expect(container.querySelectorAll('cg-board piece')).toHaveLength(32);
    expect(container.querySelector('.cg-wrap')).toHaveClass('orientation-white');
  });

  it('shows the position it is given', () => {
    const { container } = render(<ChessBoard fen="4k3/8/8/8/8/8/8/4K3 w - - 0 1" />);

    expect(container.querySelectorAll('cg-board piece')).toHaveLength(2);
    expect(container.querySelector('piece.king.white')).toBeInTheDocument();
    expect(container.querySelector('piece.king.black')).toBeInTheDocument();
  });

  it('replaces the position when it changes, with the overlays given alongside', async () => {
    const { container, rerender } = render(<ChessBoard />);
    expect(container.querySelectorAll('cg-board piece')).toHaveLength(32);

    rerender(<ChessBoard fen="4k3/8/8/8/8/8/8/4K3 w - - 0 1" lastMove={['e2', 'e4']} />);

    // The new pieces animate in over a few frames.
    await waitFor(() => {
      expect(container.querySelectorAll('cg-board piece')).toHaveLength(2);
    });
    expect(container.querySelectorAll('square.last-move')).toHaveLength(2);
  });

  it('turns to the side it is given', () => {
    const { container, rerender } = render(<ChessBoard orientation="black" />);
    expect(container.querySelector('.cg-wrap')).toHaveClass('orientation-black');

    rerender(<ChessBoard orientation="white" />);
    expect(container.querySelector('.cg-wrap')).toHaveClass('orientation-white');
  });

  // chessground draws square overlays on the next animation frame.
  it('marks the last move, the selected square and its legal moves', async () => {
    const { container } = render(
      <ChessBoard
        lastMove={['g1', 'f3']}
        selected="h7"
        destinations={new Map([['h7', ['h6', 'h5']]])}
      />,
    );

    await waitFor(() => {
      expect(container.querySelectorAll('square.last-move')).toHaveLength(2);
    });
    expect(container.querySelectorAll('square.selected')).toHaveLength(1);
    expect(container.querySelectorAll('square.move-dest')).toHaveLength(2);
  });

  it('hides the legal-move dots when asked, and shows them again', async () => {
    const destinations = new Map([['h7', ['h6', 'h5']]]) satisfies Map<Key, Key[]>;
    const { container, rerender } = render(
      <ChessBoard selected="h7" destinations={destinations} showDestinations={false} />,
    );

    await waitFor(() => {
      expect(container.querySelectorAll('square.selected')).toHaveLength(1);
    });
    expect(container.querySelectorAll('square.move-dest')).toHaveLength(0);

    rerender(<ChessBoard selected="h7" destinations={destinations} />);
    await waitFor(() => {
      expect(container.querySelectorAll('square.move-dest')).toHaveLength(2);
    });
  });

  it('sets how long pieces slide, and turns sliding off at 0', () => {
    const { rerender } = render(<ChessBoard />);
    expect(lastApi()?.state.animation).toMatchObject({ enabled: true, duration: 200 });

    rerender(<ChessBoard animationMs={100} />);
    expect(lastApi()?.state.animation).toMatchObject({ enabled: true, duration: 100 });

    rerender(<ChessBoard animationMs={0} />);
    expect(lastApi()?.state.animation.enabled).toBe(false);
  });

  it('turns sliding off under reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
    }));
    render(<ChessBoard animationMs={300} />);

    expect(lastApi()?.state.animation.enabled).toBe(false);
    vi.unstubAllGlobals();
  });

  it('measures the board again at the start of each press', () => {
    const { container } = render(<ChessBoard />);
    const clear = vi.spyOn(lastApi()!.state.dom.bounds, 'clear');

    fireEvent.pointerDown(container.querySelector('cg-board')!);

    expect(clear).toHaveBeenCalledOnce();
  });

  it('colors the squares it is given', async () => {
    const { container } = render(
      <ChessBoard
        marks={
          new Map([
            ['b8', 'ok'],
            ['a6', 'bad'],
            ['e7', 'hint'],
            ['h6', 'drop'],
          ])
        }
      />,
    );

    await waitFor(() => {
      expect(container.querySelectorAll('square.ok')).toHaveLength(1);
    });

    for (const mark of ['bad', 'hint', 'drop']) {
      expect(container.querySelectorAll(`square.${mark}`)).toHaveLength(1);
    }
  });

  it('shows a badge for each result and annotation', () => {
    const { container } = render(
      <ChessBoard
        badges={[
          { square: 'c6', kind: 'ok' },
          { square: 'a6', kind: 'bad' },
          { square: 'f3', kind: 'interesting' },
        ]}
      />,
    );

    expect(container.querySelector('.mn-board-badge-ok svg')).toBeInTheDocument();
    expect(container.querySelector('.mn-board-badge-bad svg')).toBeInTheDocument();
    expect(container.querySelector('.mn-board-badge-interesting')).toHaveTextContent('!?');
  });

  it('puts badges on their squares from either side', () => {
    const { container, rerender } = render(
      <ChessBoard badges={[{ square: 'a1', kind: 'good' }]} />,
    );
    const badgeSquare = () => container.querySelector<HTMLElement>('.mn-board-badge-square');

    expect(badgeSquare()).toHaveStyle({ left: '0%', top: '87.5%' });

    rerender(<ChessBoard orientation="black" badges={[{ square: 'a1', kind: 'good' }]} />);
    expect(badgeSquare()).toHaveStyle({ left: '87.5%', top: '0%' });
  });

  it('drops the pointer cursor only while no piece may move', () => {
    const { container, rerender } = render(<ChessBoard movableColor="white" />);
    const board = container.querySelector('.mn-board');
    expect(board).not.toHaveClass('mn-board-locked');
    expect(board).toHaveClass('mn-board-pickable-white');

    rerender(<ChessBoard movableColor="none" />);
    expect(board).toHaveClass('mn-board-locked');
    expect(board?.className).not.toContain('mn-board-pickable');
  });

  it('shows rank and file coordinates', () => {
    const { container } = render(<ChessBoard />);

    expect(container.querySelectorAll('coords.ranks coord')).toHaveLength(8);
    expect(container.querySelectorAll('coords.files coord')).toHaveLength(8);
  });

  describe('promotion picker', () => {
    const PROMOTING = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';

    it('offers the four pieces, queen first, and sends the one picked', async () => {
      const onPromote = vi.fn();
      render(
        <ChessBoard
          fen={PROMOTING}
          promotion={{ square: 'a8', color: 'white' }}
          onPromote={onPromote}
        />,
      );

      const picker = await screen.findByRole('dialog', { name: 'Promote to' });
      const names = [...picker.querySelectorAll('button')].map((button) => button.ariaLabel);
      expect(names).toEqual(['Queen', 'Knight', 'Rook', 'Bishop']);
      expect(picker.querySelector('.mn-board-promotion-piece.knight.white')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Knight' }));
      expect(onPromote).toHaveBeenCalledWith('knight');
    });

    it('closes without a piece on Escape', async () => {
      const onPromote = vi.fn();
      render(
        <ChessBoard
          fen={PROMOTING}
          promotion={{ square: 'a8', color: 'white' }}
          onPromote={onPromote}
        />,
      );

      await screen.findByRole('dialog', { name: 'Promote to' });
      await userEvent.keyboard('{Escape}');
      expect(onPromote).toHaveBeenCalledWith(null);
    });

    it('shows nothing without a pawn to promote', () => {
      render(<ChessBoard fen={PROMOTING} />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
