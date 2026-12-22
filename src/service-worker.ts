import { registerSW } from 'virtual:pwa-register';

/** The sessionStorage key that holds when the page last reloaded for a missing file. */
const STALE_RELOAD_KEY = 'mainline.staleReloadAt';

/** How long after such a reload another missing file shows the error instead of reloading. */
const STALE_RELOAD_GAP_MS = 10_000;

/**
 * Checks if the page may reload for a missing file, and notes the reload if so. A second miss soon
 * after means the reload didn't help, so the error shows instead of a reload loop.
 */
const claimStaleReload = () => {
  try {
    const last = Number(sessionStorage.getItem(STALE_RELOAD_KEY));
    if (Date.now() - last < STALE_RELOAD_GAP_MS) return false;

    sessionStorage.setItem(STALE_RELOAD_KEY, String(Date.now()));
    return true;
  } catch {
    // Without sessionStorage there is no guard against a loop, so let the error show.
    return false;
  }
};

/**
 * Asks the browser to look for a new version each time the tab comes back into view. The app never
 * navigates, so without this a tab left open would only see a new version after a reload.
 */
const checkForUpdatesOnReturn = (registration: ServiceWorkerRegistration) => {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;

    // Offline, the check fails. The next return to the tab tries again.
    registration.update().catch(() => {});
  });
};

/**
 * Registers the service worker that keeps the app working offline. A new version installs in the
 * background and takes over at once, and the page then reloads, so it never mixes files of two
 * versions. The training session is saved after every move, so it resumes at the same move.
 *
 * Also reloads once when a lazily loaded file is missing, as in a tab opened before a new version
 * was deployed, whether or not a service worker runs.
 */
export const registerServiceWorker = () => {
  window.addEventListener('vite:preloadError', (event) => {
    if (!claimStaleReload()) return;

    event.preventDefault();
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW: (_url, registration) => {
      if (registration) checkForUpdatesOnReturn(registration);
    },
  });
};
