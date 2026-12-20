import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestPersistentStorage } from './persistent-storage';

/** Gives the page a storage manager with these answers, and returns its persist mock. */
const stubStorage = (options: { persisted: boolean; persistError?: Error }) => {
  const persist = vi.fn(async () => {
    if (options.persistError) throw options.persistError;
    return true;
  });

  vi.stubGlobal('navigator', {
    ...navigator,
    storage: { persisted: vi.fn(async () => options.persisted), persist },
  });

  return persist;
};

describe('requestPersistentStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks for persistent storage when it is not granted yet', async () => {
    const persist = stubStorage({ persisted: false });

    await requestPersistentStorage();

    expect(persist).toHaveBeenCalledOnce();
  });

  it('does not ask again once it is granted', async () => {
    const persist = stubStorage({ persisted: true });

    await requestPersistentStorage();

    expect(persist).not.toHaveBeenCalled();
  });

  it('does nothing in a browser without the API', async () => {
    vi.stubGlobal('navigator', { ...navigator, storage: undefined });

    await expect(requestPersistentStorage()).resolves.toBeUndefined();
  });

  it('does not throw when the browser refuses with an error', async () => {
    stubStorage({ persisted: false, persistError: new Error('Not allowed') });

    await expect(requestPersistentStorage()).resolves.toBeUndefined();
  });
});
