/** Browsers to check in order. Edge and Opera also name Chrome, and Chrome also names Safari. */
const BROWSERS = [
  { name: 'Edge', pattern: /Edg\/(\d+)/ },
  { name: 'Opera', pattern: /OPR\/(\d+)/ },
  { name: 'Firefox', pattern: /Firefox\/(\d+)/ },
  { name: 'Chrome', pattern: /Chrome\/(\d+)/ },
  { name: 'Safari', pattern: /Version\/(\d+).*Safari/ },
];

/** Systems to look for, in order. Android also names Linux, and iOS also names Mac OS. */
const SYSTEMS = [
  { name: 'Windows', pattern: /Windows/ },
  { name: 'Android', pattern: /Android/ },
  { name: 'iOS', pattern: /iPhone|iPad|iPod/ },
  { name: 'ChromeOS', pattern: /CrOS/ },
  { name: 'macOS', pattern: /Macintosh|Mac OS X/ },
  { name: 'Linux', pattern: /Linux/ },
];

/** Names the browser and its major version from a user agent string, such as "Chrome 131". */
export const describeBrowser = (userAgent: string) => {
  for (const browser of BROWSERS) {
    const match = browser.pattern.exec(userAgent);
    if (match) return `${browser.name} ${match[1]}`;
  }

  return 'Unknown browser';
};

/** Names the operating system from a user agent string, such as "Windows". */
export const describeSystem = (userAgent: string) => {
  return SYSTEMS.find((system) => system.pattern.test(userAgent))?.name ?? 'Unknown system';
};

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Gives the error's name, message and stack, or the thrown value as text if it isn't an Error. */
const describeError = (error: unknown) => {
  if (!(error instanceof Error)) return String(error);

  const head = `${error.name}: ${error.message}`;
  const stack = error.stack?.trimEnd() ?? '';

  // Chrome starts the stack with the name and message; Firefox and Safari list only the calls.
  if (stack.startsWith(head)) return stack;
  return stack ? `${head}\n${stack}` : head;
};

/** How many causes deep the details go, so a chain that loops back on itself still ends. */
const MAX_CAUSES = 5;

/**
 * Reads what caused an error. Dexie keeps the IndexedDB error in `inner` rather than `cause`,
 * and that is often the part that explains a storage failure.
 */
const getCause = (error: unknown): unknown => {
  if (!(error instanceof Error)) return undefined;
  return error.cause ?? (error as { inner?: unknown }).inner;
};

/** Gives the error, then each error that caused it, with their stacks. */
const describeErrorChain = (error: unknown) => {
  const parts = [describeError(error)];
  const seen = new Set<unknown>([error]);
  let cause = getCause(error);

  while (cause !== undefined && cause !== null && !seen.has(cause) && parts.length <= MAX_CAUSES) {
    parts.push(`Caused by: ${describeError(cause)}`);
    seen.add(cause);
    cause = getCause(cause);
  }

  return parts.join('\n');
};

/**
 * Writes what a bug report needs: the error with its stack and the errors that caused it, then
 * the app version and commit, the browser, the system and the time it happened.
 */
export const formatErrorDetails = (error: unknown, userAgent: string, time: Date) => {
  const device = [
    `Mainline ${__APP_VERSION__} (${__APP_COMMIT__})`,
    describeBrowser(userAgent),
    describeSystem(userAgent),
    timeFormat.format(time),
  ];

  return `${describeErrorChain(error)}\n\n${device.join(' · ')}`;
};
