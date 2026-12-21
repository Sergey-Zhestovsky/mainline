/**
 * How many finished pictures stay cached. A list shows about 30 boards at a time, so this keeps
 * about 10 screens' worth: rows scrolled back into view show their pictures at once.
 */
const CACHE_SIZE = 300;
/** How long one batch may run, in ms, when the browser gives no idle deadline. */
const FALLBACK_BUDGET_MS = 8;
/** How long a picture may wait for idle time, in ms, before it is built anyway. */
const IDLE_TIMEOUT_MS = 300;

interface IJob {
  key: string;
  build: () => string;
  onDone: (source: string) => void;
  isCancelled: boolean;
}

/** Finished pictures by key, oldest first, so the oldest is dropped when it is full. */
const cache = new Map<string, string>();
const queue: IJob[] = [];
let isScheduled = false;

/** Keeps a finished picture, dropping the one used least recently when the cache is full. */
const keepSource = (key: string, source: string) => {
  cache.delete(key);
  cache.set(key, source);

  if (cache.size > CACHE_SIZE) {
    cache.delete(cache.keys().next().value!);
  }
};

/** Builds queued pictures until the batch's time runs out, then asks for more time. */
const runBatch = (timeRemaining: () => number) => {
  isScheduled = false;

  while (queue.length > 0 && timeRemaining() > 1) {
    const job = queue.shift()!;
    if (job.isCancelled) continue;

    const source = readCachedSource(job.key) ?? job.build();
    keepSource(job.key, source);
    job.onDone(source);
  }

  if (queue.length > 0) {
    scheduleBatch();
  }
};

/** Asks for idle time, or for the next task where the browser has no idle callbacks. */
const scheduleBatch = () => {
  if (isScheduled) return;
  isScheduled = true;

  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(
      (deadline) => {
        // A deadline that timed out has no idle time left. It still gets one short batch.
        const start = performance.now();
        runBatch(() => {
          if (!deadline.didTimeout) return deadline.timeRemaining();
          return FALLBACK_BUDGET_MS - (performance.now() - start);
        });
      },
      { timeout: IDLE_TIMEOUT_MS },
    );
  } else {
    setTimeout(() => {
      const start = performance.now();
      runBatch(() => FALLBACK_BUDGET_MS - (performance.now() - start));
    });
  }
};

/** Reads a finished picture, marking it as just used. */
export const readCachedSource = (key: string) => {
  const source = cache.get(key);
  if (source !== undefined) keepSource(key, source);
  return source;
};

/**
 * Builds a picture when the browser is idle, so a list shows first and its pictures follow.
 * Returns a function that cancels the job, such as when its board leaves the page.
 */
export const requestSource = (
  key: string,
  build: () => string,
  onDone: (source: string) => void,
) => {
  const job: IJob = { key, build, onDone, isCancelled: false };
  queue.push(job);
  scheduleBatch();

  return () => {
    job.isCancelled = true;
  };
};
