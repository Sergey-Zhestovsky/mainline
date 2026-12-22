import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ESound, playSounds } from './sounds';

describe('sounds', () => {
  /** The file of each sound started, in order. */
  let started: string[];
  /** The audio elements started, in order. */
  let elements: HTMLMediaElement[];

  beforeEach(() => {
    started = [];
    elements = [];
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      started.push(this.src.split('/').pop()!);
      elements.push(this);
      return Promise.resolve();
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('playSounds', () => {
    it('starts each sound once the one before it ends', () => {
      playSounds([ESound.MoveSelf, ESound.MoveCorrect]);
      expect(started).toEqual(['move-self.mp3']);

      elements[0]!.dispatchEvent(new Event('ended'));
      expect(started).toEqual(['move-self.mp3', 'move-correct.mp3']);
    });

    it('drops the sounds an earlier call queued when a later call starts the same sound', () => {
      playSounds([ESound.Capture, ESound.MoveIncorrect]);
      playSounds([ESound.Capture, ESound.MoveCorrect]);

      elements[1]!.dispatchEvent(new Event('ended'));
      expect(started).toEqual(['capture.mp3', 'capture.mp3', 'move-correct.mp3']);
    });

    it('skips the rest when the browser refuses to play', async () => {
      vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error('NotAllowed'));
      playSounds([ESound.Capture, ESound.MoveIncorrect]);
      await Promise.resolve();

      elements.length = 0;
      playSounds([ESound.Capture]);
      // The refused call left no listener behind, so this ending starts nothing more.
      elements[0]!.dispatchEvent(new Event('ended'));
      expect(started).toEqual(['capture.mp3']);
    });
  });
});
