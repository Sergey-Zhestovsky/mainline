import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { database } from '@/data/repositories';

import { StorageGate } from './StorageGate';

describe('StorageGate', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the app once the database is open', async () => {
    render(<StorageGate>App</StorageGate>);

    expect(await screen.findByText('App')).toBeInTheDocument();
  });

  it('shows the blocked storage page, and not the app, when the database cannot be opened', async () => {
    const error = Object.assign(new Error('No IndexedDB'), { name: 'MissingAPIError' });
    vi.spyOn(database, 'open').mockRejectedValue(error);

    render(<StorageGate>App</StorageGate>);

    expect(await screen.findByText('Site storage is blocked')).toBeInTheDocument();
    expect(screen.queryByText('App')).not.toBeInTheDocument();
  });
});
