import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/ui/Button/Button';

import { Menu, MenuItem, MenuTrigger } from './Menu';
import { createMenuHandle } from './Menu.handle';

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

  it('serves many triggers from one menu, with the payload of the one pressed', async () => {
    const onExport = vi.fn();
    const handle = createMenuHandle<string>();
    render(
      <>
        <MenuTrigger
          handle={handle}
          payload="Italian Game"
          trigger={<Button>More for Italian</Button>}
        />
        <MenuTrigger
          handle={handle}
          payload="Sicilian"
          trigger={<Button>More for Sicilian</Button>}
        />
        <Menu handle={handle}>
          {(name) => <MenuItem onClick={() => onExport(name)}>Export {name}</MenuItem>}
        </Menu>
      </>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'More for Sicilian' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Export Sicilian' }));

    expect(onExport).toHaveBeenCalledWith('Sicilian');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });
});
