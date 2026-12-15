import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Slider } from './Slider';

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

describe('Slider', () => {
  it('is named, shows the formatted value and steps with the arrow keys', async () => {
    const onValueChange = vi.fn();
    render(
      <Slider
        aria-label="Reply delay"
        min={0}
        max={2000}
        step={100}
        defaultValue={500}
        formatValue={seconds}
        onValueChange={onValueChange}
      />,
    );
    const slider = screen.getByRole('slider', { name: 'Reply delay' });
    expect(screen.getByText('0.5 s')).toBeInTheDocument();
    slider.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenLastCalledWith(600, expect.anything());
    expect(screen.getByText('0.6 s')).toBeInTheDocument();
  });
});
