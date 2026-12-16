import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Button } from '@/ui/Button/Button';

import { Popover } from './Popover';

describe('Popover', () => {
  it('opens from its trigger as a named panel and closes with Escape, returning focus', async () => {
    render(
      <Popover aria-label="Settings" trigger={<Button>Settings</Button>}>
        <p>Changes apply at once</p>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Settings' });
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByRole('dialog', { name: 'Settings' })).toHaveTextContent(
      'Changes apply at once',
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it('lets its className override the default padding', async () => {
    render(
      <Popover aria-label="Settings" trigger={<Button>Settings</Button>} className="p-0">
        <p>Changes apply at once</p>
      </Popover>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    const panel = await screen.findByRole('dialog', { name: 'Settings' });
    expect(panel).toHaveClass('p-0');
    expect(panel).not.toHaveClass('p-5');
  });
});
