import type { IPgnWorkerRequest, IPgnWorkerResponse, TPgnResult } from '@/core/pgn/types';

/** A parse waiting for the worker's answer. */
interface IPendingParse {
  resolve: (result: TPgnResult) => void;
  reject: (error: unknown) => void;
}

/**
 * Parses PGN in a web worker, so even a huge file never blocks the page. Where the browser has no
 * workers or won't start one, it parses on the main thread instead.
 */
export class PgnParser {
  /** Undefined until started; null when no worker could be started. */
  private worker: Worker | null | undefined;
  private nextParseId = 0;
  private readonly pendingParses = new Map<number, IPendingParse>();

  /** Creates the worker. Returns null if the browser has no workers or won't start one. */
  private createWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null;

    try {
      const worker = new Worker(new URL('../../core/pgn/pgn.worker.ts', import.meta.url), {
        type: 'module',
      });

      worker.addEventListener('message', (event: MessageEvent<IPgnWorkerResponse>) => {
        this.pendingParses.get(event.data.id)?.resolve(event.data.result);
        this.pendingParses.delete(event.data.id);
      });

      // The worker failed to load or crashed. Drop it, so the next parse starts a new one
      // instead of waiting forever.
      worker.addEventListener('error', () => {
        worker.terminate();
        this.worker = undefined;
        this.rejectPending(new Error('The PGN worker stopped.'));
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

  /** Stops the worker. Parses still waiting fail; the next one starts a new worker. */
  stop() {
    this.worker?.terminate();
    this.worker = undefined;
    this.rejectPending(new Error('The PGN parser was stopped.'));
  }

  /** Parses a PGN into its drills, or the error that explains why it can't be read. */
  async processPgn(pgn: string): Promise<TPgnResult> {
    this.start();

    if (!this.worker) {
      const { parsePgn } = await import('@/core/pgn/pgn');
      return parsePgn(pgn);
    }

    const request: IPgnWorkerRequest = { id: this.nextParseId++, pgn };
    const result = new Promise<TPgnResult>((resolve, reject) => {
      this.pendingParses.set(request.id, { resolve, reject });
    });

    this.worker.postMessage(request);
    return result;
  }
}

export const pgnParser = new PgnParser();
