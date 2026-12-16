import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Switch } from './Switch';

describe('Switch', () => {
  it('turns on from a click on its label and reports the change', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Sounds" onCheckedChange={onCheckedChange} />);
    const control = screen.getByRole('switch', { name: 'Sounds' });
    expect(control).not.toBeChecked();
    await userEvent.click(screen.getByText('Sounds'));
    expect(control).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(true, expect.anything());
  });

  it('toggles with the keyboard', async () => {
    render(<Switch aria-label="Sounds" defaultChecked />);
    const control = screen.getByRole('switch', { name: 'Sounds' });
    control.focus();
    await userEvent.keyboard(' ');
    expect(control).not.toBeChecked();
  });

  it('does not toggle while disabled', async () => {
    render(<Switch label="Sounds" disabled />);
    const control = screen.getByRole('switch', { name: 'Sounds' });
    await userEvent.click(control);
    expect(control).not.toBeChecked();
  });

  it('puts its className on the wrapper when it has no label', () => {
    render(<Switch aria-label="Sounds" className="ml-2" />);
    const control = screen.getByRole('switch', { name: 'Sounds' });
    expect(control.parentElement).toHaveClass('ml-2');
  });
});
