import { render, screen } from '@testing-library/react';
import { Component, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { parsePgn } from '@/core/pgn/pgn';
import { startSession } from '@/core/training/session';
import { ESessionOrder, ESessionType, ETargetSide } from '@/core/training/types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { DEFAULT_SETTINGS } from '@/data/settings/settings.schema';
import { usePlayTrainingSession } from '@/hooks/usePlayTrainingSession';
import { SettingsContext } from '@/hooks/useSettings';
import { ToastProvider } from '@/ui/Toast/ToastProvider';

import { TrainingSession } from './TrainingSession';

vi.mock('@/hooks/usePlayTrainingSession', () => ({ usePlayTrainingSession: vi.fn() }));

vi.mock('@/hooks/useTrainingSession', () => ({
  useTrainingSession: () => ({ start: vi.fn(), end: vi.fn() }),
}));

vi.mock('@/utils/sounds', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/sounds')>()),
  playSounds: vi.fn(),
  preloadSounds: vi.fn(),
}));

const parsed = parsePgn('1. e4 e5 2. Nf3 *');
if (!parsed.ok) throw new Error(parsed.error.message);

const SESSION = startSession(
  {
    type: ESessionType.Train,
    chapters: [{ id: 'chapter', name: 'Chapter', side: ETargetSide.White, drills: parsed.drills }],
    sidePick: ETargetSide.White,
    order: ESessionOrder.Sequence,
  },
  () => 0,
);

const SETTINGS = {
  settings: DEFAULT_SETTINGS,
  setSettings: () => Promise.resolve(DEFAULT_SETTINGS),
};

interface IErrorCatcherProps {
  /** What may throw. */
  children?: ReactNode;
  /** Gets the error thrown. */
  onError: (error: unknown) => void;
}

/** Keeps the error the component throws, so a test can check it. */
class ErrorCatcher extends Component<IErrorCatcherProps> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  override render() {
    return this.state.hasError ? null : this.props.children;
  }
}

/** Makes the session's saves fail with this error, or work with null. */
const mockSaveError = (saveError: RepositoryError | null) => {
  vi.mocked(usePlayTrainingSession).mockReturnValue({
    session: SESSION,
    dispatch: vi.fn(),
    saveError,
    isTakenOver: saveError?.code === ERepositoryErrorCode.SessionConflict,
  });
};

/** Renders the session with toasts. An error it throws goes to `onError`. */
const renderSession = (onError: (error: unknown) => void = () => {}) => {
  const tree = () => (
    <ToastProvider>
      <ErrorCatcher onError={onError}>
        <SettingsContext value={SETTINGS}>
          <TrainingSession initial={SESSION} />
        </SettingsContext>
      </ErrorCatcher>
    </ToastProvider>
  );

  const { rerender } = render(tree());
  return { rerender: () => rerender(tree()) };
};

describe('TrainingSession', () => {
  describe('failed saves', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('says once that storage is full while saves keep failing', async () => {
      mockSaveError(null);
      const { rerender } = renderSession();

      mockSaveError(new RepositoryError(ERepositoryErrorCode.StorageFull, 'Full.'));
      rerender();
      expect(await screen.findByText('Storage is full')).toBeInTheDocument();
      expect(
        screen.getByText('Export a backup and delete chapters you no longer need.'),
      ).toBeInTheDocument();

      // The hook keeps the same error while saves fail the same way.
      rerender();
      expect(screen.getAllByText('Storage is full')).toHaveLength(1);
    });

    it('says so again when saves fail after one that worked', async () => {
      mockSaveError(new RepositoryError(ERepositoryErrorCode.Unknown, 'Boom.'));
      const { rerender } = renderSession();
      expect(await screen.findByText('The session could not be saved')).toBeInTheDocument();
      expect(screen.getByText('Something went wrong. Try again.')).toBeInTheDocument();

      mockSaveError(null);
      rerender();
      mockSaveError(new RepositoryError(ERepositoryErrorCode.Unknown, 'Boom.'));
      rerender();

      expect(await screen.findAllByText('The session could not be saved')).toHaveLength(2);
    });

    it('shows the error page when site storage is gone, with no toast', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const onError = vi.fn();
      mockSaveError(new RepositoryError(ERepositoryErrorCode.Unavailable, 'Gone.'));

      renderSession(onError);

      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: ERepositoryErrorCode.Unavailable }),
      );
      expect(screen.queryByText('The session could not be saved')).not.toBeInTheDocument();
    });

    it('says the session goes on in another tab, with no toast', () => {
      mockSaveError(new RepositoryError(ERepositoryErrorCode.SessionConflict, 'Conflict.'));

      renderSession();

      expect(screen.getByText('Session open in another tab')).toBeInTheDocument();
      expect(screen.queryByText('The session could not be saved')).not.toBeInTheDocument();
    });
  });
});
