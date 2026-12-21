import { useContext, type ReactElement } from 'react';

import { PopoverTrigger } from '@/ui/Popover/Popover';

import { getSessionChoices, type ISessionTarget, StartSessionContext } from './start-session';

export interface IStartSessionTriggerProps extends ISessionTarget {
  /**
   * The button that starts the session or opens the dropdown, such as a `Button` labeled "Train".
   * Disable it to turn the action off.
   */
  trigger: ReactElement;
}

/**
 * Starts a session on the chapters, or on some drills of one chapter, and opens Training. When
 * there is something to choose, a press opens the page's start dropdown first. Otherwise it
 * starts at once. Needs a `StartSessionProvider` higher up.
 */
export function StartSessionTrigger({
  type,
  chapters,
  drillKeys,
  trigger,
}: IStartSessionTriggerProps) {
  const context = useContext(StartSessionContext);
  if (!context) throw new Error('StartSessionTrigger needs a StartSessionProvider higher up.');

  const target: ISessionTarget = { type, chapters, drillKeys };
  const { hasChoices } = getSessionChoices(target);

  return (
    <PopoverTrigger
      handle={context.handle}
      payload={target}
      trigger={trigger}
      opens={hasChoices}
      onClick={() => {
        if (!hasChoices) context.startNow(target);
      }}
    />
  );
}
