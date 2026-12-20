import type { Page } from '@playwright/test';

/** The object store calls a fault can break. */
export type TIdbOperation = 'add' | 'put' | 'delete' | 'clear' | 'get' | 'getAll';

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
    /** While true, every message to the PGN worker ends in the worker's error event. */
    __isPgnWorkerBroken: boolean;
    /** Holds each message to the PGN worker back for this many ms. */
    __pgnWorkerDelayMs: number;
  }
}

const IDB_OPERATIONS: TIdbOperation[] = ['add', 'put', 'delete', 'clear', 'get', 'getAll'];

/**
 * Installs, before the app's scripts run, the hooks that the faults below switch on and off. All
 * faults start off, so the app loads and seeds normally.
 *
 * - Object store calls throw a DOMException while a matching fault is set. IndexedDB reports a
 *   full disk the same way, as a `QuotaExceededError`, and the app only looks at the name.
 * - The PGN worker is wrapped, so a test can make it fail or answer late without reloading.
 */
export const installFaultHooks = async (page: Page) => {
  await page.addInitScript((operations: TIdbOperation[]) => {
    window.__idbFaults = [];
    window.__isPgnWorkerBroken = false;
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
      private readonly worker: Worker;

      constructor(url: string | URL, options?: WorkerOptions) {
        super();
        this.worker = new NativeWorker(url, options);
        this.worker.addEventListener('message', (event) => {
          this.dispatchEvent(new MessageEvent('message', { data: event.data as unknown }));
        });
        this.worker.addEventListener('error', () => this.dispatchEvent(new Event('error')));
      }

      postMessage(message: unknown) {
        if (window.__isPgnWorkerBroken) {
          setTimeout(() => this.dispatchEvent(new Event('error')), 0);
          return;
        }

        setTimeout(() => this.worker.postMessage(message), window.__pgnWorkerDelayMs);
      }

      terminate() {
        this.worker.terminate();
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

/** Breaks or mends the PGN worker: while broken, each parse ends in the worker's error event. */
export const breakPgnWorker = async (page: Page, isBroken = true) => {
  await page.evaluate((value) => {
    window.__isPgnWorkerBroken = value;
  }, isBroken);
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
    window.__isPgnWorkerBroken = false;
    window.__pgnWorkerDelayMs = 0;
  });
};
