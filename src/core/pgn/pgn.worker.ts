import { parsePgn } from './pgn';
import type { IPgnWorkerRequest, IPgnWorkerResponse } from './types';

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.addEventListener('message', (event: MessageEvent<IPgnWorkerRequest>) => {
  const { id, pgn } = event.data;
  const response: IPgnWorkerResponse = { id, result: parsePgn(pgn) };
  scope.postMessage(response);
});
