/** The app's sounds. Each value is a file name in `public/sounds/`, without `.mp3`. */
export enum ESound {
  /** A new session starts. */
  SessionStart = 'session-start',
  /** The user plays a move. */
  MoveSelf = 'move-self',
  /** The app plays a move. */
  MoveOpponent = 'move-opponent',
  /** Either side takes a piece, en passant included. */
  Capture = 'capture',
  /** Either side castles. */
  Castle = 'castle',
  /** Either side gives check. Plays instead of the capture or castle sound. */
  Check = 'move-check',
  /** The user's move is in the line. */
  MoveCorrect = 'move-correct',
  /** The user's move is not in the line. */
  MoveIncorrect = 'move-incorrect',
  /** A drill is played to its end. */
  DrillDone = 'result-good',
}

/** A sound set to start at a time on the audio context's clock. */
interface IScheduledSound {
  source: AudioBufferSourceNode;
  /** When it starts, in seconds on the context's clock. */
  startsAt: number;
}

/**
 * The context every sound plays through. Made on first use. Sounds are decoded and played with
 * Web Audio rather than audio elements: Safari won't play an audio element from the offline cache,
 * and on iOS each audio element must first be started by a tap.
 */
let context: AudioContext | null = null;
/** Each sound's decoded file, or null when it could not be loaded. Loaded once. */
const buffers = new Map<ESound, Promise<AudioBuffer | null>>();
/** For each sound, what the call that last played it scheduled from it on. */
const chains = new Map<ESound, IScheduledSound[]>();

/** Resumes the context. A browser lets it run only once the user has touched the page. */
const resumeContext = () => {
  if (!context || context.state === 'running') return;
  context.resume().catch(() => undefined);
};

/**
 * Gets the audio context, and makes it on first use. Until the user touches the page it is
 * suspended; enableSoundsOnFirstTouch resumes it.
 */
const getContext = () => {
  context ??= new AudioContext();
  return context;
};

/**
 * The events a browser counts as the user's touch, when it lets sound start. A press counts only
 * from a mouse, so on a touch screen it's the release, the touch end or the click.
 */
const TOUCH_EVENTS = ['pointerup', 'touchend', 'click', 'keydown'] as const;

/**
 * Turns sound on at the user's first tap, click or key, as browsers require, by making the audio
 * context and resuming it inside that event. Call once at startup, so the tap that starts a
 * session already counts.
 */
export const enableSoundsOnFirstTouch = () => {
  const unlock = () => {
    getContext();
    resumeContext();
  };

  for (const type of TOUCH_EVENTS) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
};

/** Loads and decodes a sound's file, once. A file that fails to load gives null. */
const loadSound = async (sound: ESound) => {
  let buffer = buffers.get(sound);

  if (!buffer) {
    buffer = fetch(`${import.meta.env.BASE_URL}sounds/${sound}.mp3`)
      .then((response) => {
        if (!response.ok) throw new Error(`Sound not found: ${sound}.`);
        return response.arrayBuffer();
      })
      .then((data) => getContext().decodeAudioData(data))
      .catch(() => null);
    buffers.set(sound, buffer);
  }

  return buffer;
};

/** Starts loading every sound, so the first one plays without a delay. */
export const preloadSounds = () => {
  for (const sound of Object.values(ESound)) {
    void loadSound(sound);
  }
};

/**
 * Stops what an earlier call scheduled from this sound on: the sound itself, if it still plays,
 * and the sounds after it that haven't started yet.
 */
const stopChain = (sound: ESound, now: number) => {
  const chain = chains.get(sound);
  if (!chain) return;

  chains.delete(sound);
  const [first, ...rest] = chain;
  first?.source.stop();

  for (const scheduled of rest) {
    if (scheduled.startsAt > now) {
      scheduled.source.stop();
    }
  }
};

/**
 * Plays sounds one after another, each starting as the one before it ends. A sound still playing
 * from an earlier call starts over, and the sounds that call queued after it are dropped. Before
 * the user has touched the page the browser keeps the sound off, so nothing plays. A sound whose
 * file could not be loaded is skipped.
 */
export const playSounds = async (sounds: readonly ESound[]) => {
  if (sounds.length === 0) return;

  const ctx = getContext();
  resumeContext();
  const loaded = await Promise.all(sounds.map(loadSound));
  if (ctx.state !== 'running') return;

  let startsAt = ctx.currentTime;
  const scheduled: IScheduledSound[] = [];

  for (const buffer of loaded) {
    if (!buffer) continue;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(startsAt);
    scheduled.push({ source, startsAt });
    startsAt += buffer.duration;
  }

  const first = sounds.find((_, index) => loaded[index]);
  if (!first) return;

  stopChain(first, ctx.currentTime);
  chains.set(first, scheduled);
};
