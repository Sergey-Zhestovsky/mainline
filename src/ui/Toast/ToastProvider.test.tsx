import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from '@/ui/Button/Button';

import { ToastProvider } from './ToastProvider';
import { useToast } from './useToast';

function Raise({ title, timeout }: { title: string; timeout?: number }) {
  const toast = useToast();
  return (
    <Button onClick={() => toast.show({ tone: 'error', title, description: 'Body', timeout })}>
      Raise {title}
    </Button>
  );
}

describe('Toast', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Base UI hides the close button from assistive tech until the toast is focused or hovered.
  it('shows the title and body, and closes with its close button', async () => {
    render(
      <ToastProvider>
        <Raise title="Chapter could not be read" />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Raise Chapter could not be read' }));
    expect(await screen.findByText('Chapter could not be read')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Dismiss'));
    await waitFor(() =>
      expect(screen.queryByText('Chapter could not be read')).not.toBeInTheDocument(),
    );
  });

  // Fake timers keep the toast open until the test moves the clock, however loaded the machine is.
  it('closes by itself after its timeout', async () => {
    vi.useFakeTimers();
    render(
      <ToastProvider timeout={5000}>
        <Raise title="Saved" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Raise Saved' }));
    expect(screen.getByText('Saved')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4900);
    });
    expect(screen.getByText('Saved')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });
});
