import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Input } from './Input';

describe('Input', () => {
  it('reports typing and passes other props to the input', async () => {
    const onValueChange = vi.fn();
    render(<Input aria-label="Chapter name" maxLength={60} onValueChange={onValueChange} />);
    const input = screen.getByRole('textbox', { name: 'Chapter name' });
    expect(input).toHaveAttribute('maxlength', '60');
    await userEvent.type(input, 'Najdorf');
    expect(onValueChange).toHaveBeenLastCalledWith('Najdorf', expect.anything());
  });

  it('lets its className override its own classes', () => {
    render(<Input aria-label="Chapter name" className="px-0" />);
    const input = screen.getByRole('textbox', { name: 'Chapter name' });
    expect(input).toHaveClass('px-0');
    expect(input).not.toHaveClass('px-3.5');
  });
});
