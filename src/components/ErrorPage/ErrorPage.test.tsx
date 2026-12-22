import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';

import { ErrorPage } from './ErrorPage';

describe('ErrorPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('after a crash', () => {
    it('says the data is safe and offers Reload', () => {
      render(<ErrorPage error={new Error('Disk on fire')} />);

      expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent('so reloading is safe');
      expect(screen.getByRole('alert')).not.toHaveTextContent('Disk on fire');
      expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    });

    it('shows the error and the app version in the details', () => {
      render(<ErrorPage error={new Error('Disk on fire')} />);

      const details = screen.getByText(/Error: Disk on fire/);
      expect(details).toHaveTextContent(`Mainline ${__APP_VERSION__} (${__APP_COMMIT__})`);
    });

    it('copies the details, and says so', async () => {
      const user = userEvent.setup();
      const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
      render(<ErrorPage error={new Error('Disk on fire')} />);

      await user.click(screen.getByRole('button', { name: 'Copy' }));

      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Error: Disk on fire'));
      expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    });

    it('links to a new GitHub issue', () => {
      render(<ErrorPage error={new Error('Disk on fire')} />);

      expect(screen.getByRole('link', { name: 'report the problem on GitHub' })).toHaveAttribute(
        'href',
        expect.stringMatching(/github\.com\/.+\/issues\/new$/),
      );
    });
  });

  describe('when site storage is blocked', () => {
    const blocked = new RepositoryError(ERepositoryErrorCode.Unavailable, 'No IndexedDB');

    it('asks to allow site storage, without details to report', () => {
      render(<ErrorPage error={blocked} />);

      expect(screen.getByRole('heading', { name: 'Site storage is blocked' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
      expect(screen.queryByText('Error details')).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /GitHub/ })).not.toBeInTheDocument();
    });
  });
});
