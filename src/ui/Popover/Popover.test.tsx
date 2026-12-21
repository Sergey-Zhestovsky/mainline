import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/ui/Button/Button';

import { Popover, PopoverTrigger } from './Popover';
import { createPopoverHandle } from './Popover.handle';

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

  describe('with a handle', () => {
    /** Renders one shared panel and a trigger for each name, passing the name as payload. */
    const renderShared = (onClick = vi.fn()) => {
      const handle = createPopoverHandle<string>();

      render(
        <>
          <PopoverTrigger
            handle={handle}
            payload="Italian Game"
            trigger={<Button>Train Italian</Button>}
          />
          <PopoverTrigger
            handle={handle}
            payload="Sicilian"
            trigger={<Button>Train Sicilian</Button>}
          />
          <PopoverTrigger
            handle={handle}
            payload="London"
            opens={false}
            onClick={onClick}
            trigger={<Button>Train London</Button>}
          />
          <Popover aria-label="Start a session" handle={handle}>
            {(name) => <p>Start {name}</p>}
          </Popover>
        </>,
      );
    };

    it("opens one panel from any trigger, with that trigger's payload", async () => {
      renderShared();
      const sicilian = screen.getByRole('button', { name: 'Train Sicilian' });

      await userEvent.click(sicilian);

      expect(sicilian).toHaveAttribute('aria-expanded', 'true');
      expect(await screen.findByRole('dialog', { name: 'Start a session' })).toHaveTextContent(
        'Start Sicilian',
      );
      expect(screen.getAllByRole('dialog')).toHaveLength(1);
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(sicilian).toHaveFocus();

      await userEvent.click(screen.getByRole('button', { name: 'Train Italian' }));

      expect(await screen.findByRole('dialog')).toHaveTextContent('Start Italian Game');
    });

    it('only calls onClick when its trigger does not open the panel', async () => {
      const onClick = vi.fn();
      renderShared(onClick);

      await userEvent.click(screen.getByRole('button', { name: 'Train London' }));

      expect(onClick).toHaveBeenCalledOnce();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
