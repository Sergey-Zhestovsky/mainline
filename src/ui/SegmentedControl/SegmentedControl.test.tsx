import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { GridIcon, TableIcon } from '@/ui/icons/icons';

import { SegmentedControl } from './SegmentedControl';

const options = [
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
  { value: 'both', label: 'Both' },
];

describe('SegmentedControl', () => {
  it('selects the first option by default and switches on click', async () => {
    const onValueChange = vi.fn();
    render(<SegmentedControl aria-label="Side" options={options} onValueChange={onValueChange} />);
    expect(screen.getByRole('button', { name: 'White' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Both' }));
    expect(screen.getByRole('button', { name: 'Both' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'White' })).toHaveAttribute('aria-pressed', 'false');
    expect(onValueChange).toHaveBeenCalledWith('both');
  });

  it('keeps the selection when the selected option is clicked again', async () => {
    const onValueChange = vi.fn();
    render(
      <SegmentedControl
        aria-label="Side"
        options={options}
        defaultValue="black"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Black' }));
    expect(screen.getByRole('button', { name: 'Black' })).toHaveAttribute('aria-pressed', 'true');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('follows the value prop when controlled', () => {
    render(<SegmentedControl aria-label="Side" options={options} value="both" />);
    expect(screen.getByRole('button', { name: 'Both' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows an icon option, named by its aria-label', () => {
    render(
      <SegmentedControl
        aria-label="View"
        options={[
          { 'value': 'table', 'icon': TableIcon, 'aria-label': 'Table view' },
          { 'value': 'cards', 'icon': GridIcon, 'aria-label': 'Card view' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Table view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Card view' })).toBeInTheDocument();
  });
});
