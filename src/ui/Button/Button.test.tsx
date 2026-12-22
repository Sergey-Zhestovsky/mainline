import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { PlayIcon } from '@/ui/icons/icons';

import { Button } from './Button';

describe('Button', () => {
  it('renders a non-submitting button and handles clicks', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Train</Button>);
    const button = screen.getByRole('button', { name: 'Train' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('puts the icon before the label and keeps the label as the name', () => {
    render(<Button icon={PlayIcon}>Start</Button>);
    const button = screen.getByRole('button', { name: 'Start' });
    expect(button.firstElementChild?.tagName).toBe('svg');
  });

  it('draws the large size with bigger text and icon', () => {
    render(
      <Button size="large" icon={PlayIcon}>
        Next drill
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Next drill' });
    expect(button).toHaveClass('text-body-lg/[1.5]');
    expect(button.firstElementChild).toHaveAttribute('width', '20');
  });

  it('ignores clicks while disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button tone="danger" disabled onClick={onClick}>
        Delete
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
