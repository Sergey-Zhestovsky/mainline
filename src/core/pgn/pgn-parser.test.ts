import { afterEach, describe, expect, it, vi } from 'vitest';

import { PgnParser } from './pgn-parser';
import type { IPgnWorkerRequest, TPgnResult } from './types';

const RESULT: TPgnResult = { ok: true, drills: [], name: null };

/** Stands in for a web worker: records what it is sent and answers when told to. */
class FakeWorker extends EventTarget {
  static instances: FakeWorker[] = [];

  readonly posted: IPgnWorkerRequest[] = [];
  isTerminated = false;

  constructor() {
    super();
    FakeWorker.instances.push(this);
  }

  postMessage(request: IPgnWorkerRequest) {
    this.posted.push(request);
  }

  terminate() {
    this.isTerminated = true;
  }

  /** Posts what the worker posts once it has loaded. */
  load() {
    this.dispatchEvent(new MessageEvent('message', { data: { ready: true } }));
  }

  /** Answers the request with the given id. */
  answer(id: number, result: TPgnResult) {
    this.dispatchEvent(new MessageEvent('message', { data: { id, result } }));
  }

  /** Fails as a worker does when it can't load, or crashes after loading. */
  crash() {
    this.dispatchEvent(new Event('error'));
  }
}

describe('PgnParser', () => {
  afterEach(() => {
    FakeWorker.instances = [];
    vi.unstubAllGlobals();
  });

  it('parses on the main thread where there are no workers', async () => {
    const result = await new PgnParser().processPgn('1. e4 e5 *');

    expect(result).toMatchObject({ ok: true, drills: [{ plies: [{ san: 'e4' }, { san: 'e5' }] }] });
  });

  it('parses on the main thread when the browser refuses to start a worker', async () => {
    vi.stubGlobal(
      'Worker',
      vi.fn(() => {
        throw new DOMException('Blocked', 'SecurityError');
      }),
    );

    const result = await new PgnParser().processPgn('1. e4 e5 *');

    expect(result.ok).toBe(true);
  });

  it('sends the PGN to the worker and gives back its answer', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const parser = new PgnParser();

    const parsing = parser.processPgn('1. e4 *');
    const [worker] = FakeWorker.instances;
    expect(worker!.posted).toEqual([{ id: 0, pgn: '1. e4 *' }]);

    worker!.answer(0, RESULT);
    await expect(parsing).resolves.toBe(RESULT);
  });

  it('fails the waiting parses when the worker crashes, and starts a new one for the next', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const parser = new PgnParser();

    const parsing = parser.processPgn('1. e4 *');
    FakeWorker.instances[0]!.load();
    FakeWorker.instances[0]!.crash();

    await expect(parsing).rejects.toThrow('The PGN worker stopped.');
    expect(FakeWorker.instances[0]!.isTerminated).toBe(true);

    void parser.processPgn('1. d4 *');
    expect(FakeWorker.instances).toHaveLength(2);
  });

  it('parses the waiting PGNs on the main thread when the worker fails to load', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const parser = new PgnParser();

    const parsing = parser.processPgn('1. e4 e5 *');
    FakeWorker.instances[0]!.crash();

    await expect(parsing).resolves.toMatchObject({
      ok: true,
      drills: [{ key: expect.any(String) }],
    });
    expect(FakeWorker.instances[0]!.isTerminated).toBe(true);
  });

  it('keeps parsing on the main thread after the worker failed to load', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const parser = new PgnParser();
    const first = parser.processPgn('1. e4 *');
    FakeWorker.instances[0]!.crash();
    await first;

    const result = await parser.processPgn('1. d4 d5 *');

    expect(result.ok).toBe(true);
    expect(FakeWorker.instances).toHaveLength(1);
  });

  it('counts an answer as proof the worker loaded', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const parser = new PgnParser();
    const first = parser.processPgn('1. e4 *');
    const [worker] = FakeWorker.instances;
    worker!.answer(0, RESULT);
    await first;

    const second = parser.processPgn('1. d4 *');
    worker!.crash();

    await expect(second).rejects.toThrow('The PGN worker stopped.');
  });

  it('stops the worker and fails the waiting parses', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const parser = new PgnParser();

    const parsing = parser.processPgn('1. e4 *');
    parser.stop();

    await expect(parsing).rejects.toThrow('The PGN parser was stopped.');
    expect(FakeWorker.instances[0]!.isTerminated).toBe(true);
  });
});
