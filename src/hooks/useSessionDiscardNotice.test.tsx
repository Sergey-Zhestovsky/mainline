import { act, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { database, sessionRepository } from '@/data/repositories';
import { ToastProvider } from '@/ui/Toast/ToastProvider';

import { useSessionDiscardNotice } from './useSessionDiscardNotice';

/** Writes a session row that fails its schema. */
const writeCorruptSession = async () => {
  await database.session.put({ id: 'current' } as never);
};

const wrapper = ({ children }: { children: ReactNode }) => {
  return <ToastProvider>{children}</ToastProvider>;
};

describe('useSessionDiscardNotice', () => {
  beforeEach(async () => {
    await sessionRepository.clear();
  });

  it('deletes a corrupt session as soon as it is seen, and shows the toast once', async () => {
    renderHook(() => useSessionDiscardNotice(), { wrapper });

    await act(() => writeCorruptSession());

    expect(await screen.findByText('Corrupt data')).toBeInTheDocument();
    await waitFor(async () => expect(await database.session.count()).toBe(0));
    expect(screen.getAllByText('Corrupt data')).toHaveLength(1);
  });

  it('shows the toast for a session discarded before it mounted, as by a route loader', async () => {
    await writeCorruptSession();
    await sessionRepository.load();

    renderHook(() => useSessionDiscardNotice(), { wrapper });

    expect(await screen.findByText('Corrupt data')).toBeInTheDocument();
  });
});
