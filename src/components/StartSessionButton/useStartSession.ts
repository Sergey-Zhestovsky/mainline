import { useState } from 'react';

import { pgnParser } from '@/core/pgn/pgn-parser';
import type {
  ESessionOrder,
  ESessionType,
  ETargetSide,
  ISessionChapter,
} from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { sessionRepository } from '@/data/repositories';
import type { ISavedSessionProgress } from '@/data/session/session.types';
import { useTrainingSession } from '@/hooks/useTrainingSession';
import { useToast } from '@/ui/Toast/useToast';

/** What the user asked to train, with the choices from the start dropdown. */
export interface IStartSessionRequest {
  /** Train or Learn. */
  type: ESessionType;
  /** The chapters to train, every drill of each. */
  chapters: IChapterRecord[];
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

type TChaptersReadResult =
  | { ok: true; chapters: ISessionChapter[] }
  | { ok: false; chapter: IChapterRecord; message: string };

/** Parses each chapter's PGN into its drills; stops at the first one that fails. */
const readSessionChapters = async (chapters: IChapterRecord[]): Promise<TChaptersReadResult> => {
  const results = await Promise.all(chapters.map((chapter) => pgnParser.processPgn(chapter.pgn)));
  const read: ISessionChapter[] = [];

  for (const [index, chapter] of chapters.entries()) {
    const result = results[index]!;
    if (!result.ok) return { ok: false, chapter, message: result.error.message };
    read.push({ id: chapter.id, name: chapter.name, side: chapter.side, drills: result.drills });
  }

  return { ok: true, chapters: read };
};

/**
 * Starts training sessions from whole chapters. Parses their PGN first and warns before a saved
 * session is replaced. A chapter that can't be read shows a toast; so does a failed save, from
 * useTrainingSession.
 */
export function useStartSession(): IUseStartSessionResult {
  const training = useTrainingSession();
  const toast = useToast();
  const [pendingStart, setPendingStart] = useState<IPendingStart | null>(null);

  const start = (request: IStartSessionRequest, chapters: ISessionChapter[]) => {
    return training.start({
      type: request.type,
      chapters,
      order: request.order,
      sidePick: request.sidePick,
    });
  };

  const requestStart = async (request: IStartSessionRequest) => {
    const read = await readSessionChapters(request.chapters);

    if (!read.ok) {
      toast.show({
        tone: 'error',
        title: `"${read.chapter.name}" could not be read.`,
        description: read.message,
      });

      return;
    }

    // Read now rather than from a live query, so a session saved a moment ago is never missed.
    const savedProgress = await sessionRepository.readProgress();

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
