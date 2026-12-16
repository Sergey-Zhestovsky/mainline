import type { ComponentProps, ComponentType, ReactNode } from 'react';

import { BookOpenIcon, CheckIcon, CloseIcon, LightbulbIcon, PlayIcon } from '@/ui/icons/icons';
import type { IIconProps } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';
import { hasContent } from '@/utils/has-content';

export type TAlertTone = 'info' | 'hint' | 'success' | 'warning' | 'error';

export interface IAlertProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Sets the color and the default icon. Defaults to `'info'`. */
  tone?: TAlertTone;
  /** The bold first line. */
  title: ReactNode;
  /** Replaces the tone's icon, such as with `WarningIcon`. The alert sets its size. */
  icon?: ComponentType<IIconProps>;
  /** The body text, under the title. */
  children?: ReactNode;
}

const toneClasses: Record<TAlertTone, string> = {
  info: `border-border bg-chip`,
  hint: `border-hint bg-hint-tint`,
  success: `border-ok bg-ok-tint`,
  warning: `border-learn bg-learn-tint`,
  error: `border-bad bg-bad-tint`,
};

const badgeClasses: Record<TAlertTone, string> = {
  info: `bg-neutral text-on-neutral`,
  hint: `bg-hint text-on-hint`,
  success: `bg-ok text-on-ok`,
  warning: `bg-learn text-on-learn`,
  error: `bg-bad text-on-bad`,
};

const defaultIcons: Record<TAlertTone, ComponentType<IIconProps>> = {
  info: PlayIcon,
  hint: LightbulbIcon,
  success: CheckIcon,
  warning: BookOpenIcon,
  error: CloseIcon,
};

/**
 * A message inside the page, with a title and optional body text. Screen readers announce it as a
 * status; pass `role="alert"` for an urgent one.
 */
export function Alert({
  tone = 'info',
  title,
  icon: Icon = defaultIcons[tone],
  children,
  className,
  ...props
}: IAlertProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-3.5 rounded border-[1.5px] p-4 text-text',
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'flex size-8 flex-none items-center justify-center rounded-full',
          badgeClasses[tone],
        )}
      >
        <Icon size={18} strokeWidth={2.5} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 text-lead/[1.3] font-semibold">{title}</p>
        {hasContent(children) && <div className="m-0 text-body text-muted">{children}</div>}
      </div>
    </div>
  );
}
