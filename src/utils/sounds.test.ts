import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ESound as TESound } from './sounds';

/** How long each sound's file plays, in seconds, as the fake decoder reports it. */
const DURATIONS: Record<string, number> = {
  'move-self': 0.2,
  'move-correct': 0.5,
  'move-incorrect': 0.6,
  'capture': 0.3,
};

/** A source node that records when it was started and whether it was stopped. */
class FakeSource {
  buffer: { name: string; duration: number } | null = null;
  startedAt: number | null = null;
  isStopped = false;
  connect = vi.fn();

  start(when: number) {
    this.startedAt = when;
  }

  stop() {
    this.isStopped = true;
  }
}

/** An audio context whose clock and state the test sets. */
class FakeContext {
  state: AudioContextState = 'running';
  currentTime = 0;
  destination = {};
  sources: FakeSource[] = [];
  resume = vi.fn(() => Promise.resolve());

  decodeAudioData(data: { name: string }) {
    return Promise.resolve({ name: data.name, duration: DURATIONS[data.name] ?? 1 });
  }

  createBufferSource() {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }
}

describe('sounds', () => {
  let ctx: FakeContext;
  let ESound: typeof TESound;
  let playSounds: (sounds: readonly TESound[]) => Promise<void>;
  let enableSoundsOnFirstTouch: () => void;
  /** Files that fail to load. */
  let missing: Set<string>;

  /** Lists what each source plays and when it starts. */
  const listStarts = () => ctx.sources.map((source) => [source.buffer?.name, source.startedAt]);

  beforeEach(async () => {
    ctx = new FakeContext();
    missing = new Set();
    // The module keeps its context and decoded files, so each test loads it afresh.
    vi.resetModules();
    vi.stubGlobal(
      'AudioContext',
      vi.fn(function () {
        return ctx;
      }),
    );
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        const name = url.split('/').pop()!.replace('.mp3', '');
        return Promise.resolve({
          ok: !missing.has(name),
          arrayBuffer: () => Promise.resolve({ name }),
        });
      }),
    );
    ({ ESound, playSounds, enableSoundsOnFirstTouch } = await import('./sounds'));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('playSounds', () => {
    it('starts each sound as the one before it ends', async () => {
      ctx.currentTime = 10;
      await playSounds([ESound.MoveSelf, ESound.MoveCorrect]);

      expect(listStarts()).toEqual([
        ['move-self', 10],
        ['move-correct', 10.2],
      ]);
    });

    it('starts a sound over and drops what the earlier call queued after it', async () => {
      await playSounds([ESound.Capture, ESound.MoveIncorrect]);
      const [capture, incorrect] = ctx.sources;

      ctx.currentTime = 0.1;
      await playSounds([ESound.Capture, ESound.MoveCorrect]);

      expect(capture!.isStopped).toBe(true);
      expect(incorrect!.isStopped).toBe(true);
      expect(ctx.sources.slice(2).map((source) => source.isStopped)).toEqual([false, false]);
    });

    it('lets a sound the earlier call queued play on once it has started', async () => {
      await playSounds([ESound.MoveSelf, ESound.MoveCorrect]);
      const [, correct] = ctx.sources;

      ctx.currentTime = 0.3;
      await playSounds([ESound.MoveSelf]);

      expect(correct!.isStopped).toBe(false);
    });

    it('plays nothing until the user has touched the page', async () => {
      ctx.state = 'suspended';
      await playSounds([ESound.MoveSelf]);
      expect(ctx.sources).toHaveLength(0);
    });

    it('skips a sound whose file could not be loaded', async () => {
      missing.add('move-self');
      await playSounds([ESound.MoveSelf, ESound.MoveCorrect]);

      expect(listStarts()).toEqual([['move-correct', 0]]);
    });
  });

  describe('enableSoundsOnFirstTouch', () => {
    /** Listeners the function adds, so each test can take them off again. */
    let added: [string, EventListenerOrEventListenerObject][];

    beforeEach(() => {
      added = [];
      const add = document.addEventListener.bind(document);
      vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
        added.push([type, listener!]);
        add(type, listener, options);
      });
      ctx.state = 'suspended';
    });

    afterEach(() => {
      for (const [type, listener] of added) {
        document.removeEventListener(type, listener, { capture: true });
      }

      vi.restoreAllMocks();
    });

    it.each(['pointerup', 'touchend', 'click', 'keydown'])(
      'makes the audio context and resumes it on %s',
      (type) => {
        enableSoundsOnFirstTouch();
        expect(AudioContext).not.toHaveBeenCalled();

        document.dispatchEvent(new Event(type));

        expect(AudioContext).toHaveBeenCalledOnce();
        expect(ctx.resume).toHaveBeenCalledOnce();
      },
    );

    it('leaves sound off on a touch screen press, which the browser does not count', () => {
      enableSoundsOnFirstTouch();
      document.dispatchEvent(new Event('pointerdown'));
      expect(ctx.resume).not.toHaveBeenCalled();
    });

    it('does nothing more once sound runs', () => {
      enableSoundsOnFirstTouch();
      document.dispatchEvent(new Event('click'));
      ctx.state = 'running';
      ctx.resume.mockClear();

      document.dispatchEvent(new Event('keydown'));
      expect(ctx.resume).not.toHaveBeenCalled();
    });
  });
});
