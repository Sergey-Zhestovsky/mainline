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

/** One audio element per sound, made on first use. */
const players = new Map<ESound, HTMLAudioElement>();

/** What each audio element plays next when it ends, from the call that last started it. */
const followUps = new Map<HTMLAudioElement, () => void>();

/** Gets the audio element of a sound, and starts loading its file the first time. */
const getPlayer = (sound: ESound) => {
  let player = players.get(sound);

  if (!player) {
    player = new Audio(`${import.meta.env.BASE_URL}sounds/${sound}.mp3`);
    player.preload = 'auto';
    players.set(sound, player);
  }

  return player;
};

/** Starts loading every sound, so the first one plays without a delay. */
export const preloadSounds = () => {
  for (const sound of Object.values(ESound)) {
    getPlayer(sound);
  }
};

/**
 * Removes the sounds an earlier call queued to play after this audio element ends. Given
 * `playRest`, removes them only if they are still that call's.
 */
const dropFollowUp = (player: HTMLAudioElement, playRest?: () => void) => {
  const queued = followUps.get(player);
  if (!queued || (playRest && queued !== playRest)) return;

  player.removeEventListener('ended', queued);
  followUps.delete(player);
};

/**
 * Plays sounds one after another, each from its start once the one before it ends. A sound still
 * playing from an earlier call starts over, and the sounds queued after it by that call are
 * dropped. A browser may refuse to play before the user has touched the page; the rest of the
 * sounds are then skipped.
 */
export const playSounds = (sounds: readonly ESound[]) => {
  const [first, ...rest] = sounds;
  if (!first) return;

  const player = getPlayer(first);
  dropFollowUp(player);

  const playRest = () => {
    followUps.delete(player);
    playSounds(rest);
  };

  if (rest.length > 0) {
    player.addEventListener('ended', playRest, { once: true });
    followUps.set(player, playRest);
  }

  player.currentTime = 0;
  // The refusal comes later, when a newer call may have queued its own sounds. Drop only ours.
  player.play()?.catch(() => dropFollowUp(player, playRest));
};
