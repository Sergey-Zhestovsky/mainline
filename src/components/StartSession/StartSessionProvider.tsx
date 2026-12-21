import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { DiscardSessionDialog } from '@/components/DiscardSessionDialog/DiscardSessionDialog';
import { ESessionOrder, ETargetSide } from '@/core/training/types';
import { useDevicePref } from '@/hooks/useDevicePref';
import { Button } from '@/ui/Button/Button';
import { PlayIcon } from '@/ui/icons/icons';
import { Popover } from '@/ui/Popover/Popover';
import { createPopoverHandle } from '@/ui/Popover/Popover.handle';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import {
  getSessionChoices,
  type IStartSessionContext,
  type ISessionTarget,
  StartSessionContext,
} from './start-session';
import { useStartSession } from './useStartSession';

export interface IStartSessionProviderProps {
  /** The page's content, with its `StartSessionTrigger`s. */
  children: ReactNode;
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
 * Holds the one start dropdown and the one discard warning that a page's Train and Learn buttons
 * share. Wrap the page's content in it and make each button a `StartSessionTrigger`. A list of
 * hundreds of rows then mounts no dropdown or dialog of its own.
 */
export function StartSessionProvider({ children }: IStartSessionProviderProps) {
  const ids = useId();
  const [handle] = useState(() => createPopoverHandle<ISessionTarget>());
  const { requestStart, pendingStart, confirmStart, cancelStart } = useStartSession();
  // The order is remembered on the device; the side is picked again each time.
  const [order, setOrder] = useDevicePref('sessionOrder');
  const [sidePick, setSidePick] = useState(ETargetSide.Both);

  const start = (target: ISessionTarget, side: ETargetSide) => {
    void requestStart({ ...target, order, sidePick: side });
  };

  // Lets the context keep one identity, so the triggers don't re-render when the order changes.
  const startRef = useRef(start);

  useLayoutEffect(() => {
    startRef.current = start;
  });

  const context = useMemo<IStartSessionContext>(() => {
    return {
      handle,
      startNow: (target) => startRef.current(target, ETargetSide.Both),
    };
  }, [handle]);

  return (
    <StartSessionContext value={context}>
      {children}

      <Popover<ISessionTarget>
        aria-label="Start a session"
        handle={handle}
        modal
        onOpenChange={(open) => {
          if (open) setSidePick(ETargetSide.Both);
        }}
        className="flex w-75 flex-col gap-4.5"
      >
        {(target) => {
          if (!target) return null;
          const { hasOrder, hasSide } = getSessionChoices(target);

          return (
            <>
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

              <Button
                icon={PlayIcon}
                onClick={() => {
                  handle.close();
                  start(target, sidePick);
                }}
              >
                Start
              </Button>
            </>
          );
        }}
      </Popover>

      <DiscardSessionDialog
        savedProgress={pendingStart?.savedProgress ?? null}
        onConfirm={confirmStart}
        onCancel={cancelStart}
      />
    </StartSessionContext>
  );
}
