import { describe, expect, it } from 'vitest';

import { describeBrowser, describeSystem, formatErrorDetails } from './error-details';

const CHROME_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const EDGE_WINDOWS = `${CHROME_WINDOWS} Edg/131.0.0.0`;
const FIREFOX_LINUX = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';
const SAFARI_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const CHROME_ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

/** 20 Dec 2026, 13:42 in local time. */
const TIME = new Date(2026, 11, 20, 13, 42);

const DEVICE_LINE = `Mainline ${__APP_VERSION__} (${__APP_COMMIT__}) · Chrome 131 · Windows · 20 Dec 2026, 13:42`;

/** Makes an error with a stack of the given text. */
const makeError = (message: string, stack: string | undefined) => {
  const error = new TypeError(message);
  error.stack = stack;
  return error;
};

describe('error-details', () => {
  describe('describeBrowser', () => {
    it.each([
      [CHROME_WINDOWS, 'Chrome 131'],
      [EDGE_WINDOWS, 'Edge 131'],
      [FIREFOX_LINUX, 'Firefox 133'],
      [SAFARI_MAC, 'Safari 18'],
      [SAFARI_IPHONE, 'Safari 18'],
      [CHROME_ANDROID, 'Chrome 131'],
    ])('names the browser in %s', (userAgent, name) => {
      expect(describeBrowser(userAgent)).toBe(name);
    });

    it('says so when it knows no browser in the string', () => {
      expect(describeBrowser('curl/8.0')).toBe('Unknown browser');
    });
  });

  describe('describeSystem', () => {
    it.each([
      [CHROME_WINDOWS, 'Windows'],
      [FIREFOX_LINUX, 'Linux'],
      [SAFARI_MAC, 'macOS'],
      [SAFARI_IPHONE, 'iOS'],
      [CHROME_ANDROID, 'Android'],
    ])('names the system in %s', (userAgent, name) => {
      expect(describeSystem(userAgent)).toBe(name);
    });

    it('says so when it knows no system in the string', () => {
      expect(describeSystem('curl/8.0')).toBe('Unknown system');
    });
  });

  describe('formatErrorDetails', () => {
    it('gives a stack that already starts with the error as it is, then the device', () => {
      const stack = "TypeError: Cannot read 'moves'\n    at DrillPlayer (DrillPlayer.tsx:142:18)";
      const error = makeError("Cannot read 'moves'", stack);

      expect(formatErrorDetails(error, CHROME_WINDOWS, TIME)).toBe(`${stack}\n\n${DEVICE_LINE}`);
    });

    it('puts the error above a stack that lists only the calls', () => {
      const error = makeError("Cannot read 'moves'", 'DrillPlayer@DrillPlayer.tsx:142:18\n');

      expect(formatErrorDetails(error, CHROME_WINDOWS, TIME)).toBe(
        `TypeError: Cannot read 'moves'\nDrillPlayer@DrillPlayer.tsx:142:18\n\n${DEVICE_LINE}`,
      );
    });

    it('gives only the error when there is no stack', () => {
      const error = makeError("Cannot read 'moves'", undefined);

      expect(formatErrorDetails(error, CHROME_WINDOWS, TIME)).toBe(
        `TypeError: Cannot read 'moves'\n\n${DEVICE_LINE}`,
      );
    });

    it('lists each error that caused it, with its stack', () => {
      const storage = makeError('Internal error opening backing store', undefined);
      storage.name = 'UnknownError';
      const repository = new Error('The data could not be read or saved.', { cause: storage });
      repository.stack = 'Error: The data could not be read or saved.\n    at save (repo.ts:9:3)';
      const crash = new Error('Saving the session failed.', { cause: repository });
      crash.stack = undefined;

      expect(formatErrorDetails(crash, CHROME_WINDOWS, TIME)).toBe(
        [
          'Error: Saving the session failed.',
          'Caused by: Error: The data could not be read or saved.',
          '    at save (repo.ts:9:3)',
          'Caused by: UnknownError: Internal error opening backing store',
          '',
          DEVICE_LINE,
        ].join('\n'),
      );
    });

    it("follows Dexie's inner error when there is no cause", () => {
      const inner = makeError('Quota exceeded', undefined);
      inner.name = 'QuotaExceededError';
      const dexie = Object.assign(makeError('Write failed', undefined), { inner });

      expect(formatErrorDetails(dexie, CHROME_WINDOWS, TIME)).toBe(
        `TypeError: Write failed\nCaused by: QuotaExceededError: Quota exceeded\n\n${DEVICE_LINE}`,
      );
    });

    it('stops at a cause that loops back to an error already listed', () => {
      const first = makeError('First', undefined);
      const second = makeError('Second', undefined);
      first.cause = second;
      second.cause = first;

      expect(formatErrorDetails(first, CHROME_WINDOWS, TIME)).toBe(
        `TypeError: First\nCaused by: TypeError: Second\n\n${DEVICE_LINE}`,
      );
    });

    it('writes a thrown value that is not an Error as text', () => {
      expect(formatErrorDetails('Disk on fire', CHROME_WINDOWS, TIME)).toBe(
        `Disk on fire\n\n${DEVICE_LINE}`,
      );
    });
  });
});
