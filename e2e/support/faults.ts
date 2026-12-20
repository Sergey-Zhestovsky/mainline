import type { Page } from '@playwright/test';

/** The object store calls a fault can break. */
export type TIdbOperation = 'add' | 'put' | 'delete' | 'clear' | 'get' | 'getAll';

/**
 * How the PGN worker fails.
 * - `load`: its script can't be fetched, so it sends an error and never a message.
 * - `crash`: it dies while parsing, after it has loaded.
 */
export type TPgnWorkerFault = 'none' | 'load' | 'crash';

/** A store call that throws until the fault is cleared. */
export interface IIdbFault {
  /** The object store, such as `chapters` or `meta`. */
  store: string;
  /** The call that fails. */
  operation: TIdbOperation;
  /** The DOMException name it throws, such as `QuotaExceededError` or `UnknownError`. */
  errorName: string;
}

declare global {
  // Extends the browser's own interface, so it keeps its name.
  // eslint-disable-next-line @typescript-eslint/naming-convention
  interface Window {
    /** The store calls that fail right now. */
    __idbFaults: IIdbFault[];
    /** How PGN workers fail. A worker created while it is `load` never loads. */
    __pgnWorkerFault: TPgnWorkerFault;
    /** Holds each message to the PGN worker back for this many ms. */
    __pgnWorkerDelayMs: number;
  }
}

const IDB_OPERATIONS: TIdbOperation[] = ['add', 'put', 'delete', 'clear', 'get', 'getAll'];

/**
 * Installs the hooks that the faults below switch on and off, before the app's scripts run. All
 * faults start off, so the app loads and seeds normally.
 *
 * - Object store calls throw a DOMException while a matching fault is set. IndexedDB reports a
 *   full disk the same way, as a `QuotaExceededError`, and the app only looks at the name.
 * - The PGN worker is wrapped, so a test can make it fail or answer late without reloading.
 */
export const installFaultHooks = async (page: Page) => {
  await page.addInitScript((operations: TIdbOperation[]) => {
    window.__idbFaults = [];
    window.__pgnWorkerFault = 'none';
    window.__pgnWorkerDelayMs = 0;

    const prototype = IDBObjectStore.prototype as unknown as Record<
      string,
      (...args: unknown[]) => IDBRequest
    >;

    for (const operation of operations) {
      const original = prototype[operation]!;

      prototype[operation] = function (this: IDBObjectStore, ...args: unknown[]) {
        const fault = window.__idbFaults.find((item) => {
          return item.store === this.name && item.operation === operation;
        });

        if (fault) throw new DOMException(`Injected ${fault.errorName}`, fault.errorName);
        return original.apply(this, args);
      };
    }

    const NativeWorker = window.Worker;

    class FaultyWorker extends EventTarget {
      private readonly worker: Worker | null = null;
      /** Settles when the real worker sends its first message. */
      private readonly loaded: Promise<void>;
      private hasFailed = false;

      constructor(url: string | URL, options?: WorkerOptions) {
        super();

        if (window.__pgnWorkerFault === 'load') {
          this.loaded = new Promise(() => undefined);
          this.fail();
          return;
        }

        const worker = new NativeWorker(url, options);
        let markLoaded: () => void = () => undefined;
        this.loaded = new Promise((resolve) => (markLoaded = resolve));
        this.worker = worker;

        worker.addEventListener('message', (event) => {
          markLoaded();
          this.dispatchEvent(new MessageEvent('message', { data: event.data as unknown }));
        });
        worker.addEventListener('error', () => this.fail());
      }

      /** Fires the error event once, as a dead worker does. */
      private fail() {
        if (this.hasFailed) return;

        this.hasFailed = true;
        setTimeout(() => this.dispatchEvent(new Event('error')), 0);
      }

      postMessage(message: unknown) {
        const worker = this.worker;
        if (!worker) return;

        if (window.__pgnWorkerFault === 'crash') {
          void this.loaded.then(() => this.fail());
          return;
        }

        setTimeout(() => worker.postMessage(message), window.__pgnWorkerDelayMs);
      }

      terminate() {
        this.worker?.terminate();
      }
    }

    window.Worker = FaultyWorker as unknown as typeof Worker;
  }, IDB_OPERATIONS);
};

/** Makes a store call throw until clearFaults() runs. */
export const failIdb = async (page: Page, fault: IIdbFault) => {
  await page.evaluate((item) => window.__idbFaults.push(item), fault);
};

/** Makes every write to the store fail as if the disk were full. */
export const fillStorage = async (page: Page, store: string) => {
  for (const operation of ['add', 'put'] as const) {
    await failIdb(page, { store, operation, errorName: 'QuotaExceededError' });
  }
};

/**
 * Makes the PGN worker fail. `load` affects workers created from now on, so set it before the
 * first parse. `crash` also affects the running worker, once it has loaded.
 */
export const failPgnWorker = async (page: Page, fault: Exclude<TPgnWorkerFault, 'none'>) => {
  await page.evaluate((value) => {
    window.__pgnWorkerFault = value;
  }, fault);
};

/** Holds each message to the PGN worker back, so a parse is still running when the test acts. */
export const delayPgnWorker = async (page: Page, ms: number) => {
  await page.evaluate((value) => {
    window.__pgnWorkerDelayMs = value;
  }, ms);
};

/** Switches every fault off. */
export const clearFaults = async (page: Page) => {
  await page.evaluate(() => {
    window.__idbFaults = [];
    window.__pgnWorkerFault = 'none';
    window.__pgnWorkerDelayMs = 0;
  });
};

/**
 * Makes a store call throw on the next page load only, as from the start of the app. Later loads
 * work again, as when a user reloads after a passing failure. Call it before the load.
 */
export const failIdbOnNextLoad = async (page: Page, fault: IIdbFault) => {
  await page.addInitScript((item) => {
    // Kept in sessionStorage, which outlives a reload, so only the first load fails.
    const key = '__idbFaultUsed';
    if (sessionStorage.getItem(key)) return;

    sessionStorage.setItem(key, 'true');
    window.__idbFaults.push(item);
  }, fault);
};

/** Takes IndexedDB away from the page from the next load on, as a browser that blocks it does. */
export const removeIndexedDb = async (page: Page) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true });
  });
};
