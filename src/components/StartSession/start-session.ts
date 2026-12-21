import { createContext } from 'react';

import { type ESessionType, ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import type { TPopoverHandle } from '@/ui/Popover/Popover.handle';

/** What a Train or Learn button starts. */
export interface ISessionTarget {
  /** Train or Learn. */
  type: ESessionType;
  /** The chapters the session will train, every drill of each unless `drillKeys` picks some. */
  chapters: IChapterRecord[];
  /** The line keys of the drills to train, when not every drill is. Pass one chapter with it. */
  drillKeys?: readonly string[];
}

/** What a page's `StartSessionProvider` gives its `StartSessionTrigger`s. */
export interface IStartSessionContext {
  /** Opens the page's start dropdown for a target. */
  handle: TPopoverHandle<ISessionTarget>;
  /** Starts a session at once, for a target with nothing to choose. */
  startNow: (target: ISessionTarget) => void;
}

export const StartSessionContext = createContext<IStartSessionContext | null>(null);

/**
 * Finds what the start dropdown asks for a target: the order for several drills, and the side
 * for a Both chapter. With neither, a press starts the session at once.
 */
export const getSessionChoices = (target: ISessionTarget) => {
  const drillCount =
    target.drillKeys?.length ??
    target.chapters.reduce((sum, chapter) => sum + chapter.drillCount, 0);
  const hasOrder = drillCount > 1;
  const hasSide = target.chapters.some((chapter) => chapter.side === ETargetSide.Both);

  return { hasOrder, hasSide, hasChoices: hasOrder || hasSide };
};
