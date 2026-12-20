import { useId, useState, type ReactElement } from 'react';

import { DiscardSessionDialog } from '@/components/DiscardSessionDialog/DiscardSessionDialog';
import { ESessionOrder, type ESessionType, ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { useDevicePref } from '@/hooks/useDevicePref';
import { Button } from '@/ui/Button/Button';
import { PlayIcon } from '@/ui/icons/icons';
import { Popover } from '@/ui/Popover/Popover';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import { useStartSession } from './useStartSession';

export interface IStartSessionButtonProps {
  /** Train or Learn. */
  type: ESessionType;
  /** The chapters the session will train, every drill of each unless `drillKeys` picks some. */
  chapters: IChapterRecord[];
  /** The line keys of the drills to train, when not every drill is. Pass one chapter with it. */
  drillKeys?: readonly string[];
  /**
   * The button that starts the session or opens the dropdown, such as a `Button` labeled "Train".
   * Disable it to turn the action off.
   */
  trigger: ReactElement;
}

const ORDER_OPTIONS = [
  { value: ESessionOrder.Sequence, label: 'In sequence' },
  { value: ESessionOrder.Shuffle, label: 'Shuffled' },
];

const SIDE_OPTIONS = [
  { value: ETargetSide.White, label: 'White' },
  { value: ETargetSide.Black, label: 'Black' },
  { value: ETargetSide.Both, label: 'Both' },
];

/**
 * Starts a session on the chapters, or on some drills of one chapter, and opens Training.
 * When there is something to choose, a click opens a dropdown first. It offers the order for
 * several drills and the side for a Both chapter. Otherwise a click starts at once. When a
 * session is saved, it first asks whether to discard it.
 */
export function StartSessionButton({
  type,
  chapters,
  drillKeys,
  trigger,
}: IStartSessionButtonProps) {
  const ids = useId();
  const { requestStart, pendingStart, confirmStart, cancelStart } = useStartSession();
  const [isOpen, setIsOpen] = useState(false);
  // The order is remembered on the device; the side is picked again each time.
  const [order, setOrder] = useDevicePref('sessionOrder');
  const [sidePick, setSidePick] = useState(ETargetSide.Both);

  const drillCount =
    drillKeys?.length ?? chapters.reduce((sum, chapter) => sum + chapter.drillCount, 0);
  const hasOrder = drillCount > 1;
  const hasSide = chapters.some((chapter) => chapter.side === ETargetSide.Both);
  const hasChoices = hasOrder || hasSide;

  const start = () => {
    setIsOpen(false);
    void requestStart({ type, chapters, drillKeys, order, sidePick });
  };

  // With nothing to choose, the trigger starts the session instead of opening the dropdown.
  const changeOpen = (open: boolean) => {
    if (open && !hasChoices) {
      start();
      return;
    }

    setIsOpen(open);
  };

  return (
    <>
      <Popover
        aria-label="Start a session"
        open={isOpen}
        onOpenChange={changeOpen}
        trigger={trigger}
        className="flex w-75 flex-col gap-4.5"
      >
        {hasOrder && (
          <div className="flex flex-col gap-2">
            <p id={`${ids}-order`} className="text-label text-muted uppercase">
              Order
            </p>
            <SegmentedControl
              aria-labelledby={`${ids}-order`}
              options={ORDER_OPTIONS}
              value={order}
              onValueChange={setOrder}
              className="self-start"
            />
          </div>
        )}

        {hasSide && (
          <div className="flex flex-col gap-2">
            <p id={`${ids}-side`} className="text-label text-muted uppercase">
              Side
            </p>
            <SegmentedControl
              aria-labelledby={`${ids}-side`}
              options={SIDE_OPTIONS}
              value={sidePick}
              onValueChange={setSidePick}
              className="self-start"
            />
          </div>
        )}

        <Button icon={PlayIcon} onClick={start}>
          Start
        </Button>
      </Popover>

      <DiscardSessionDialog
        savedProgress={pendingStart?.savedProgress ?? null}
        onConfirm={confirmStart}
        onCancel={cancelStart}
      />
    </>
  );
}
