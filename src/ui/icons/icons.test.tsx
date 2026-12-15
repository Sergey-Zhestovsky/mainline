import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayIcon } from './icons';

describe('icons', () => {
  it('renders a decorative 18px icon in the current color by default', () => {
    const { container } = render(<PlayIcon />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '18');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
  });

  it('takes a size and passes other props through', () => {
    const { container } = render(<PlayIcon size={24} className="text-accent" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '24');
    expect(svg).toHaveClass('text-accent');
  });
});
