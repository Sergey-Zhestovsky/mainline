import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ChessBoardPreview } from './ChessBoardPreview';

const FEN = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R';

describe('ChessBoardPreview', () => {
  it('shows the squares at once and the pieces once the browser is idle', async () => {
    const { container } = render(
      <ChessBoardPreview
        fen={FEN}
        lastMove={['g1', 'f3']}
        aria-label="Last position of the drill"
      />,
    );

    expect(screen.getByRole('img', { name: 'Last position of the drill' })).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();

    await waitFor(() => {
      expect(container.querySelector('img')).toHaveAttribute(
        'src',
        expect.stringMatching(/^data:image\/svg\+xml,/),
      );
    });
  });

  it('shows a picture it already built in its first render', async () => {
    const first = render(<ChessBoardPreview fen={FEN} orientation="black" aria-label="Board" />);
    await waitFor(() => expect(first.container.querySelector('img')).not.toBeNull());
    first.unmount();

    const again = render(<ChessBoardPreview fen={FEN} orientation="black" aria-label="Board" />);

    expect(again.container.querySelector('img')).not.toBeNull();
  });

  it('takes the width it is given, and fills its parent without one', () => {
    render(
      <>
        <ChessBoardPreview fen={FEN} size={140} aria-label="Card" />
        <ChessBoardPreview fen={FEN} aria-label="Row" />
      </>,
    );

    expect(screen.getByRole('img', { name: 'Card' })).toHaveStyle({ width: '140px' });
    expect(screen.getByRole('img', { name: 'Row' })).not.toHaveAttribute('style');
  });

  it('leaves its picture out of the accessibility tree, so only its label is read', async () => {
    const { container } = render(<ChessBoardPreview fen={FEN} aria-label="Board" />);
    await waitFor(() => expect(container.querySelector('img')).not.toBeNull());

    expect(container.querySelector('img')).toHaveAttribute('alt', '');
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });
});
