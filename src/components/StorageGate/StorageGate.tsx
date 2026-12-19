import type { ReactNode } from 'react';

import { ErrorPage } from '@/components/ErrorPage/ErrorPage';
import { useOpenDatabase } from '@/hooks/useOpenDatabase';

export interface IStorageGateProps {
  /** The app, shown once the database is open. */
  children: ReactNode;
}

/**
 * Opens the database before anything else renders. If it cannot be opened, as when site storage
 * is blocked, shows a full page about it instead, and nothing else loads.
 */
export function StorageGate({ children }: IStorageGateProps) {
  const state = useOpenDatabase();

  if (state.status === 'failed') return <ErrorPage error={state.error} />;
  if (state.status === 'opening') return null;
  return children;
}
