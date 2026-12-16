import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/ui/Button/Button';

import { Menu, MenuItem } from './Menu';

describe('Menu', () => {
  it('lists its items, runs the chosen one and closes', async () => {
    const onDelete = vi.fn();
    render(
      <Menu trigger={<Button>More actions</Button>}>
        <MenuItem>Export PGN</MenuItem>
        <MenuItem danger onClick={onDelete}>
          Delete chapter
        </MenuItem>
      </Menu>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete chapter' }));
    expect(onDelete).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });
});
