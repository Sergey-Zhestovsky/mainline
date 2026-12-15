import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TextField } from './TextField';

describe('TextField', () => {
  it('labels the input, describes it with the help text and reports typing', async () => {
    const onValueChange = vi.fn();
    render(
      <TextField
        label="Chapter name"
        description="Shown on the card."
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Chapter name' });
    expect(input).toHaveAccessibleDescription('Shown on the card.');
    await userEvent.type(input, 'Najdorf');
    expect(onValueChange).toHaveBeenLastCalledWith('Najdorf');
  });

  it('marks the field invalid and shows the error instead of the help text', () => {
    render(
      <TextField
        label="Chapter name"
        description="Shown on the card."
        error="Name already exists."
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Chapter name' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Name already exists.')).toBeInTheDocument();
    expect(screen.queryByText('Shown on the card.')).not.toBeInTheDocument();
  });

  it('renders a textarea when multiline', () => {
    render(<TextField label="PGN text" multiline mono />);
    expect(screen.getByRole('textbox', { name: 'PGN text' }).tagName).toBe('TEXTAREA');
  });
});
