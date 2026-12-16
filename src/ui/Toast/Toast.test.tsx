import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Button } from '@/ui/Button/Button';

import { ToastProvider } from './Toast';
import { EToastTone } from './Toast.types';
import { useToast } from './useToast';

function Raise({ title, timeout }: { title: string; timeout?: number }) {
  const toast = useToast();
  return (
    <Button
      onClick={() => toast.show({ tone: EToastTone.Error, title, description: 'Body', timeout })}
    >
      Raise {title}
    </Button>
  );
}

describe('Toast', () => {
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

  it('closes by itself after its timeout', async () => {
    render(
      <ToastProvider timeout={50}>
        <Raise title="Saved" />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Raise Saved' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    await waitFor(() => expect(screen.queryByText('Saved')).not.toBeInTheDocument());
  });
});
