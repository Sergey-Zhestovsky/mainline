import { parsePgn } from './pgn';
import type { IPgnWorkerReady, IPgnWorkerRequest, IPgnWorkerResponse } from './types';

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.addEventListener('message', (event: MessageEvent<IPgnWorkerRequest>) => {
  const { id, pgn } = event.data;
  const response: IPgnWorkerResponse = { id, result: parsePgn(pgn) };
  scope.postMessage(response);
});

// Tells the page the worker loaded, so a later failure is known to be a crash, not a failed load.
const ready: IPgnWorkerReady = { ready: true };
scope.postMessage(ready);
