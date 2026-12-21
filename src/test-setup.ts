import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import '@testing-library/jest-dom/vitest';

// jsdom has no layout, so it has no ResizeObserver. This one never reports a change.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Vitest globals are off, so Testing Library can't register its own cleanup. Unmount here instead.
afterEach(() => {
  cleanup();
});
