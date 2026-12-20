import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { parsePgn } from './pgn';
import type { IPgnWorkerRequest } from './types';

type TMessageListener = (event: { data: IPgnWorkerRequest }) => void;

// The worker runs here without a real Worker: `self` is replaced by a fake that records what the
// worker posts back. Bundling and loading the real worker are covered by the end-to-end tests.
describe('pgn.worker', () => {
  const posted: unknown[] = [];
  let send: TMessageListener | undefined;
  /** What the worker posted while it loaded, before any request. */
  let postedOnLoad: unknown[] = [];

  beforeAll(async () => {
    vi.stubGlobal('self', {
      addEventListener: (type: string, listener: TMessageListener) => {
        if (type === 'message') send = listener;
      },
      postMessage: (message: unknown) => posted.push(message),
    });

    await import('./pgn.worker');
    postedOnLoad = [...posted];
  });

  beforeEach(() => {
    posted.length = 0;
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it('listens for messages', () => {
    expect(send).toBeTypeOf('function');
  });

  it('says it is ready once it has loaded', () => {
    expect(postedOnLoad).toEqual([{ ready: true }]);
  });

  it('answers a request with its id and the drills', () => {
    send!({ data: { id: 7, pgn: '1. e4 e5 (1... c5) 2. Nf3 *' } });

    expect(posted).toEqual([{ id: 7, result: parsePgn('1. e4 e5 (1... c5) 2. Nf3 *') }]);
  });

  it('answers a request with its id and the error', () => {
    send!({ data: { id: 8, pgn: '' } });

    expect(posted).toEqual([{ id: 8, result: parsePgn('') }]);
    expect(posted).toMatchObject([{ id: 8, result: { ok: false } }]);
  });

  it('answers each request separately, in the order received', () => {
    send!({ data: { id: 1, pgn: '1. d4 *' } });
    send!({ data: { id: 2, pgn: '1. e4 e5 2. Nf3 )' } });

    expect(posted).toMatchObject([
      { id: 1, result: { ok: true } },
      { id: 2, result: { ok: false } },
    ]);
  });
});
