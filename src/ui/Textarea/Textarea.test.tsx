import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Textarea } from './Textarea';

describe('Textarea', () => {
  it('renders a textarea with 3 rows by default and reports typing', async () => {
    const onValueChange = vi.fn();
    render(<Textarea aria-label="PGN" onValueChange={onValueChange} />);
    const textarea = screen.getByRole('textbox', { name: 'PGN' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('rows', '3');
    await userEvent.type(textarea, '1. e4');
    expect(onValueChange).toHaveBeenLastCalledWith('1. e4', expect.anything());
  });
});
