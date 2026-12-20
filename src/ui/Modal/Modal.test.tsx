import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Button } from '@/ui/Button/Button';

import { Modal, ModalClose } from './Modal';

const renderModal = (disablePointerDismissal?: boolean) => {
  return render(
    <Modal
      title="Modal title"
      disablePointerDismissal={disablePointerDismissal}
      trigger={<Button>Open</Button>}
      footer={
        <ModalClose>
          <Button>Cancel</Button>
        </ModalClose>
      }
    >
      <p>Body</p>
    </Modal>,
  );
};

describe('Modal', () => {
  it('leaves out the footer when it renders nothing', async () => {
    render(
      <Modal open title="Modal title" footer={false}>
        <p>Body</p>
      </Modal>,
    );

    const dialog = await screen.findByRole('dialog', { name: 'Modal title' });
    expect(dialog.querySelector('.border-t')).toBeNull();
  });

  it('opens from its trigger as a dialog named by its title', async () => {
    renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(await screen.findByRole('dialog', { name: 'Modal title' })).toHaveTextContent('Body');
  });

  it('closes with the close button, a footer close button and Escape', async () => {
    renderModal();
    const open = screen.getByRole('button', { name: 'Open' });

    for (const close of [
      () => userEvent.click(screen.getByRole('button', { name: 'Close' })),
      () => userEvent.click(screen.getByRole('button', { name: 'Cancel' })),
      () => userEvent.keyboard('{Escape}'),
    ]) {
      await userEvent.click(open);
      await screen.findByRole('dialog');
      await close();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    }
  });

  it('closes on a click outside unless pointer dismissal is off', async () => {
    const { unmount } = renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await screen.findByRole('dialog');
    await userEvent.click(document.body);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    unmount();

    renderModal(true);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await screen.findByRole('dialog');
    await userEvent.click(document.body);
    // Long enough for the close above to have finished, had this one closed too.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByRole('dialog')).not.toHaveAttribute('data-closed');
  });
});
