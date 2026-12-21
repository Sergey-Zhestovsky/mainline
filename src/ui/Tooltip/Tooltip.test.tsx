import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Tooltip, TooltipTrigger } from './Tooltip';
import { createTooltipHandle } from './Tooltip.handle';

describe('Tooltip', () => {
  /** Renders one shared tooltip and a trigger for each name, passing the name as payload. */
  const renderShared = () => {
    const handle = createTooltipHandle<string>();

    render(
      <>
        <TooltipTrigger handle={handle} payload="Italian Game">
          Italian
        </TooltipTrigger>
        <TooltipTrigger handle={handle} payload="Sicilian">
          Sicilian
        </TooltipTrigger>
        <Tooltip handle={handle}>{(name) => <p>Picture of {name}</p>}</Tooltip>
      </>,
    );
  };

  it("opens one tooltip from any trigger, with that trigger's payload", async () => {
    renderShared();

    await userEvent.hover(screen.getByText('Sicilian'));

    expect(await screen.findByText('Picture of Sicilian')).toBeInTheDocument();
    expect(screen.queryByText('Picture of Italian Game')).not.toBeInTheDocument();
  });

  it('closes when the pointer leaves its trigger', async () => {
    renderShared();
    const trigger = screen.getByText('Italian');

    await userEvent.hover(trigger);
    expect(await screen.findByText('Picture of Italian Game')).toBeInTheDocument();
    await userEvent.unhover(trigger);

    await waitFor(() => {
      expect(screen.queryByText('Picture of Italian Game')).not.toBeInTheDocument();
    });
  });
});
