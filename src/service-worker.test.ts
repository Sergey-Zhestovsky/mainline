import { registerSW } from 'virtual:pwa-register';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { registerServiceWorker } from './service-worker';

vi.mock('virtual:pwa-register', () => ({ registerSW: vi.fn() }));

/** The listeners registerServiceWorker() adds, by event type. */
let listeners: Map<string, EventListener>;

/**
 * Fires a missing-file error the way Vite does, and tells whether the page reloads. It reloads
 * exactly when it cancels the event: jsdom can't watch `location.reload()` itself.
 */
const isReloadedOnPreloadError = () => {
  const event = new Event('vite:preloadError', { cancelable: true });
  listeners.get('vite:preloadError')?.(event);
  return event.defaultPrevented;
};

/** Hands the service worker's registration to the app, as the plugin does once it registers. */
const finishRegistration = (update: () => Promise<void>) => {
  const options = vi.mocked(registerSW).mock.calls[0]?.[0];
  options?.onRegisteredSW?.('/sw.js', { update } as unknown as ServiceWorkerRegistration);
};

/** Brings the tab into view, or sends it to the background. */
const changeVisibility = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  listeners.get('visibilitychange')?.(new Event('visibilitychange'));
};

describe('registerServiceWorker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-23T10:00:00Z') });
    sessionStorage.clear();
    listeners = new Map();

    // Keeps the listeners here, so the ones from earlier tests don't fire too.
    const keepListener = (type: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === 'function') listeners.set(type, listener);
    };

    vi.spyOn(window, 'addEventListener').mockImplementation(keepListener);
    vi.spyOn(document, 'addEventListener').mockImplementation(keepListener);

    registerServiceWorker();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.mocked(registerSW).mockClear();
  });

  it('registers the service worker at once', () => {
    expect(registerSW).toHaveBeenCalledWith(expect.objectContaining({ immediate: true }));
  });

  describe('a missing file', () => {
    it('reloads the page', () => {
      expect(isReloadedOnPreloadError()).toBe(true);
    });

    it('shows the error when another file is missing soon after the reload', () => {
      isReloadedOnPreloadError();
      vi.advanceTimersByTime(9_999);

      expect(isReloadedOnPreloadError()).toBe(false);
    });

    it('reloads again once some time has passed', () => {
      isReloadedOnPreloadError();
      vi.advanceTimersByTime(10_000);

      expect(isReloadedOnPreloadError()).toBe(true);
    });

    it('shows the error when sessionStorage is blocked, as nothing could stop a loop', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Blocked.');
      });

      expect(isReloadedOnPreloadError()).toBe(false);
    });
  });

  describe('updates', () => {
    it('looks for a new version when the tab comes back into view', () => {
      const update = vi.fn(() => Promise.resolve());
      finishRegistration(update);

      changeVisibility('hidden');
      expect(update).not.toHaveBeenCalled();

      changeVisibility('visible');
      expect(update).toHaveBeenCalledOnce();
    });

    it('lets the check fail quietly when offline', async () => {
      vi.useRealTimers();
      const unhandled = vi.fn();
      process.on('unhandledRejection', unhandled);

      // A plain function, not vi.fn(): a mock handles the promises it returns, which hides a miss.
      let checks = 0;
      finishRegistration(() => {
        checks += 1;
        return Promise.reject(new Error('Offline.'));
      });

      changeVisibility('visible');
      // Node reports a rejection nobody handled before it runs the next timer.
      await new Promise((resolve) => setTimeout(resolve, 0));
      process.off('unhandledRejection', unhandled);

      expect(checks).toBe(1);
      expect(unhandled).not.toHaveBeenCalled();
    });
  });
});
