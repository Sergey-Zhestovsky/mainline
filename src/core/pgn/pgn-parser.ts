import type { IPgnWorkerRequest, TPgnResult, TPgnWorkerMessage } from './types';

/** A parse waiting for the worker's answer. */
interface IPendingParse {
  /** The PGN sent, kept so the parse can run on the main thread if the worker fails to load. */
  pgn: string;
  resolve: (result: TPgnResult) => void;
  reject: (error: unknown) => void;
}

/**
 * Parses PGN in a web worker, so even a huge file never blocks the page. Where the browser has no
 * workers, won't start one, or the worker fails to load, it parses on the main thread instead.
 */
export class PgnParser {
  /** Undefined until started. Null when parsing runs on the main thread. */
  private worker: Worker | null | undefined;
  private nextParseId = 0;
  private readonly pendingParses = new Map<number, IPendingParse>();

  constructor() {
    this.start();
  }

  /** Parses a PGN on the main thread, loading the parser on first use. */
  private async parseOnMainThread(pgn: string): Promise<TPgnResult> {
    const { parsePgn } = await import('./pgn');
    return parsePgn(pgn);
  }

  /** Parses the PGNs still waiting for the worker on the main thread instead. */
  private parsePendingOnMainThread() {
    for (const parse of this.pendingParses.values()) {
      this.parseOnMainThread(parse.pgn).then(parse.resolve, parse.reject);
    }

    this.pendingParses.clear();
  }

  /** Creates the worker. Returns null if the browser has no workers or won't start one. */
  private createWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null;

    try {
      const worker = new Worker(new URL('./pgn.worker.ts', import.meta.url), {
        type: 'module',
      });

      // Set by the worker's first message. From then on, the worker is known to load.
      let isLoaded = false;

      worker.addEventListener('message', (event: MessageEvent<TPgnWorkerMessage>) => {
        isLoaded = true;
        if ('ready' in event.data) return;

        this.pendingParses.get(event.data.id)?.resolve(event.data.result);
        this.pendingParses.delete(event.data.id);
      });

      worker.addEventListener('error', () => {
        worker.terminate();
        // A worker already replaced or stopped has nothing waiting on it.
        if (this.worker !== worker) return;

        // It crashed while parsing, perhaps on the PGN itself. Parsing it on the main thread
        // could block the page, so the waiting parses fail. The next one starts a new worker.
        if (isLoaded) {
          this.worker = undefined;
          this.rejectPending(new Error('The PGN worker stopped.'));
          return;
        }

        // It never loaded, so a new one would fail too. Parse on the main thread from now on.
        this.worker = null;
        this.parsePendingOnMainThread();
      });

      return worker;
    } catch {
      return null;
    }
  }

  private rejectPending(error: Error) {
    for (const parse of this.pendingParses.values()) parse.reject(error);
    this.pendingParses.clear();
  }

  /** Starts the worker. processPgn() calls it, so calling it first is only a head start. */
  start() {
    if (this.worker === undefined) {
      this.worker = this.createWorker();
    }
  }

  /** Stops the worker. Parses still waiting fail, and the next one starts a new worker. */
  stop() {
    this.worker?.terminate();
    this.worker = undefined;
    this.rejectPending(new Error('The PGN parser was stopped.'));
  }

  /** Parses a PGN into its drills, or the error that explains why it can't be read. */
  async processPgn(pgn: string): Promise<TPgnResult> {
    this.start();

    if (!this.worker) {
      return this.parseOnMainThread(pgn);
    }

    const request: IPgnWorkerRequest = { id: this.nextParseId++, pgn };
    const result = new Promise<TPgnResult>((resolve, reject) => {
      this.pendingParses.set(request.id, { pgn, resolve, reject });
    });

    this.worker.postMessage(request);
    return result;
  }
}

export const pgnParser = new PgnParser();
