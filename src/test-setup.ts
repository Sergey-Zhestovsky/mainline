import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import '@testing-library/jest-dom/vitest';

// Vitest globals are off, so Testing Library can't register its own cleanup. Unmount here instead.
afterEach(() => {
  cleanup();
});
