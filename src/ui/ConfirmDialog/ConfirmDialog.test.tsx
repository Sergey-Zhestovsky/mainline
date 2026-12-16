import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/ui/Button/Button';

import { ConfirmDialog } from './ConfirmDialog';

const renderDialog = (onConfirm = vi.fn(), closeOnOutsideClick = false) => {
  render(
    <ConfirmDialog
      closeOnOutsideClick={closeOnOutsideClick}
      title="Delete this drill?"
      confirmLabel="Delete drill"
      onConfirm={onConfirm}
      trigger={<Button>Delete</Button>}
    >
      The line is removed from the chapter.
    </ConfirmDialog>,
  );
  return onConfirm;
};

describe('ConfirmDialog', () => {
  it('is an alert dialog named by its title and described by its body', async () => {
    renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this drill?' });
    expect(dialog).toHaveAccessibleDescription('The line is removed from the chapter.');
  });

  it('calls onConfirm and closes when confirmed', async () => {
    const onConfirm = renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete drill' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });

  it('closes without confirming on Cancel', async () => {
    const onConfirm = renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('ignores a click outside by default', async () => {
    renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await screen.findByRole('alertdialog');
    await userEvent.click(document.body);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('closes without confirming on a click outside when allowed', async () => {
    const onConfirm = renderDialog(vi.fn(), true);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await screen.findByRole('alertdialog');
    await userEvent.click(document.body);
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
