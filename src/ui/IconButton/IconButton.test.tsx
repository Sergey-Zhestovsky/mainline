import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TrashIcon } from '@/ui/icons/icons';

import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('is named by its aria-label and handles clicks', async () => {
    const onClick = vi.fn();
    render(
      <IconButton aria-label="Delete" onClick={onClick}>
        <TrashIcon />
      </IconButton>,
    );
    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
