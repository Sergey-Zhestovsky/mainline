import { useState } from 'react';

import { pgnParser } from '@/core/pgn/pgn-parser';
import type {
  ESessionOrder,
  ESessionType,
  ETargetSide,
  ISessionChapter,
} from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { sessionRepository } from '@/data/repositories';
import type { ISavedSessionProgress, TSavedSessionProgress } from '@/data/session/session.types';
import { useSettings } from '@/hooks/useSettings';
import { useTrainingSession } from '@/hooks/useTrainingSession';
import { useToast } from '@/ui/Toast/useToast';
import { ESound, playSounds } from '@/utils/sounds';

/** What the user asked to train, with the choices from the start dropdown. */
export interface IStartSessionRequest {
  /** Train or Learn. */
  type: ESessionType;
  /** The chapters to train, every drill of each unless `drillKeys` picks some. */
  chapters: IChapterRecord[];
  /**
   * The line keys of the drills to train, when not every drill is. A session mixes single drills
   * from one chapter only, so pass one chapter with it.
   */
  drillKeys?: readonly string[];
  /** In sequence or shuffled. */
  order: ESessionOrder;
  /** The side a Both chapter is trained from. */
  sidePick: ETargetSide;
}

/** A start that waits for the user to agree to discard the saved session. */
export interface IPendingStart {
  request: IStartSessionRequest;
  /** The request's chapters with their drills, already parsed. */
  chapters: ISessionChapter[];
  /** How far the saved session got, for the warning. */
  savedProgress: ISavedSessionProgress;
}

/** What useStartSession gives. */
export interface IUseStartSessionResult {
  /**
   * Starts a session and opens Training. When a session is saved, it first sets `pendingStart`,
   * and the page asks whether to discard it.
   */
  requestStart: (request: IStartSessionRequest) => Promise<void>;
  /** The start waiting for the discard warning; null when there is none. */
  pendingStart: IPendingStart | null;
  /** Discards the saved session and starts the pending one. */
  confirmStart: () => void;
  /** Drops the pending start and keeps the saved session. */
  cancelStart: () => void;
}

/** Why a session can't start when the drills picked are no longer in the chapter. */
const DRILLS_GONE_MESSAGE = 'The drills you picked are no longer in it.';

type TChaptersReadResult =
  | { ok: true; chapters: ISessionChapter[] }
  | { ok: false; chapter: IChapterRecord; message: string };

/**
 * Parses each chapter's PGN into its drills, keeping only the drills `drillKeys` names when it is
 * given. Stops at the first chapter that fails, or that has none of the drills left.
 */
const readSessionChapters = async (
  chapters: IChapterRecord[],
  drillKeys?: readonly string[],
): Promise<TChaptersReadResult> => {
  const results = await Promise.all(chapters.map((chapter) => pgnParser.processPgn(chapter.pgn)));
  const keys = drillKeys && new Set(drillKeys);
  const read: ISessionChapter[] = [];

  for (const [index, chapter] of chapters.entries()) {
    const result = results[index]!;
    if (!result.ok) return { ok: false, chapter, message: result.error.message };

    const drills = keys ? result.drills.filter((drill) => keys.has(drill.key)) : result.drills;
    if (drills.length === 0) return { ok: false, chapter, message: DRILLS_GONE_MESSAGE };

    read.push({ id: chapter.id, name: chapter.name, side: chapter.side, drills });
  }

  return { ok: true, chapters: read };
};

/** Explains why a session could not be started, for the toast. */
const describeStartError = (error: unknown) => {
  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.StorageFull) {
    return 'Site storage is full.';
  }

  return 'Something went wrong. Try again.';
};

/**
 * Starts training sessions from whole chapters, or from some drills of one chapter.
 * Parses their PGN first and warns before a saved session is replaced.
 * A chapter that can't be read, or a start that fails, shows a toast.
 */
export function useStartSession(): IUseStartSessionResult {
  const training = useTrainingSession();
  const { settings } = useSettings();
  const toast = useToast();
  const [pendingStart, setPendingStart] = useState<IPendingStart | null>(null);

  // The worker or the storage failed, not the chapter itself.
  const showStartFailed = (error: unknown) => {
    toast.show({
      tone: 'error',
      title: 'The session could not be started',
      description: describeStartError(error),
    });
  };

  const start = async (request: IStartSessionRequest, chapters: ISessionChapter[]) => {
    try {
      await training.start({
        type: request.type,
        chapters: chapters,
        order: request.order,
        sidePick: request.sidePick,
      });
    } catch (error) {
      showStartFailed(error);
      return;
    }

    if (settings.sound) {
      void playSounds([ESound.SessionStart]);
    }
  };

  const requestStart = async (request: IStartSessionRequest) => {
    let read: TChaptersReadResult;

    try {
      read = await readSessionChapters(request.chapters, request.drillKeys);
    } catch (error) {
      showStartFailed(error);
      return;
    }

    if (!read.ok) {
      toast.show({
        tone: 'error',
        title: `"${read.chapter.name}" could not be read.`,
        description: read.message,
      });

      return;
    }

    let savedProgress: TSavedSessionProgress;

    try {
      // Read now rather than from a live query, so a session saved a moment ago is never missed.
      savedProgress = await sessionRepository.readProgress();
    } catch (error) {
      showStartFailed(error);
      return;
    }

    // An unreadable session is deleted anyway, so it needs no warning.
    if (savedProgress === null || savedProgress === 'unreadable') {
      await start(request, read.chapters);
    } else {
      setPendingStart({ request, chapters: read.chapters, savedProgress });
    }
  };

  const confirmStart = () => {
    if (!pendingStart) return;

    setPendingStart(null);
    void start(pendingStart.request, pendingStart.chapters);
  };

  const cancelStart = () => setPendingStart(null);

  return { requestStart, pendingStart, confirmStart, cancelStart };
}
