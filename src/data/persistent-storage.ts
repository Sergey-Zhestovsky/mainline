/**
 * Asks the browser to keep the site's storage when the disk runs low, so saved chapters are not
 * deleted without the user knowing. Chrome answers on its own, Firefox asks the user, and an
 * older browser has no such API. The answer is not shown anywhere, and this never throws.
 */
export const requestPersistentStorage = async (): Promise<void> => {
  const storage = globalThis.navigator?.storage;
  if (!storage?.persist || !storage.persisted) return;

  try {
    // Asked only while not yet granted, so Firefox doesn't prompt again.
    if (await storage.persisted()) return;
    await storage.persist();
  } catch {
    // Storage still works without it.
  }
};
