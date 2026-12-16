import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('toggles from a click on its label and reports the change', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Italian Game" onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole('checkbox', { name: 'Italian Game' });
    expect(box).not.toBeChecked();
    await userEvent.click(screen.getByText('Italian Game'));
    expect(box).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(true, expect.anything());
  });

  it('toggles with the Space key', async () => {
    render(<Checkbox label="Italian Game" />);
    const box = screen.getByRole('checkbox', { name: 'Italian Game' });
    box.focus();
    await userEvent.keyboard(' ');
    expect(box).toBeChecked();
  });

  it('does not toggle while disabled', async () => {
    render(<Checkbox label="Italian Game" disabled />);
    const box = screen.getByRole('checkbox', { name: 'Italian Game' });
    await userEvent.click(box);
    expect(box).not.toBeChecked();
  });

  it('puts its className on the wrapper when it has no label', () => {
    render(<Checkbox aria-label="Italian Game" className="ml-2" />);
    const box = screen.getByRole('checkbox', { name: 'Italian Game' });
    expect(box.parentElement).toHaveClass('ml-2');
  });
});
