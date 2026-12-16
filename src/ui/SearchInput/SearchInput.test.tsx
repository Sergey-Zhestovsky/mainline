import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { SearchInput } from './SearchInput';

describe('SearchInput', () => {
  it('shows the clear button only while it has a value', async () => {
    render(<SearchInput aria-label="Search chapters" />);
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search chapters' }), 'Sic');
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
  });

  it('clears the value, reports it and puts focus back in the field', async () => {
    const onValueChange = vi.fn();
    render(
      <SearchInput
        aria-label="Search chapters"
        defaultValue="Sicilian"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    const input = screen.getByRole('searchbox', { name: 'Search chapters' });
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith('');
  });

  it('passes other props and its ref to the input, and still refocuses it after a clear', async () => {
    const onKeyDown = vi.fn();
    const ref = createRef<HTMLInputElement>();
    render(
      <SearchInput
        aria-label="Search chapters"
        defaultValue="Sicilian"
        maxLength={40}
        onKeyDown={onKeyDown}
        ref={ref}
      />,
    );
    const input = screen.getByRole('searchbox', { name: 'Search chapters' });
    expect(ref.current).toBe(input);
    expect(input).toHaveAttribute('maxlength', '40');
    await userEvent.type(input, '{Enter}');
    expect(onKeyDown).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input).toHaveFocus();
  });
});
