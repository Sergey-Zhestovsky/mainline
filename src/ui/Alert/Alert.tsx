import type { ComponentProps, ComponentType, ReactNode } from 'react';

import { BookOpenIcon, CheckIcon, CloseIcon, LightbulbIcon, PlayIcon } from '@/ui/icons/icons';
import type { IIconProps } from '@/ui/icons/icons';

import { EAlertTone } from './Alert.types';

export interface IAlertProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Sets the color and the default icon. Defaults to `Info`. */
  tone?: EAlertTone;
  /** The bold first line. */
  title: ReactNode;
  /** Replaces the tone's icon, such as with `WarningIcon`. The alert sets its size. */
  icon?: ComponentType<IIconProps>;
  /** The body text, under the title. */
  children?: ReactNode;
}

const toneClasses: Record<EAlertTone, string> = {
  [EAlertTone.Info]: 'border-border bg-chip',
  [EAlertTone.Hint]: 'border-hint bg-hint-tint',
  [EAlertTone.Success]: 'border-ok bg-ok-tint',
  [EAlertTone.Warning]: 'border-learn bg-learn-tint',
  [EAlertTone.Error]: 'border-bad bg-bad-tint',
};

const badgeClasses: Record<EAlertTone, string> = {
  [EAlertTone.Info]: 'bg-neutral text-on-neutral',
  [EAlertTone.Hint]: 'bg-hint text-on-hint',
  [EAlertTone.Success]: 'bg-ok text-on-ok',
  [EAlertTone.Warning]: 'bg-learn text-on-learn',
  [EAlertTone.Error]: 'bg-bad text-on-bad',
};

const defaultIcons: Record<EAlertTone, ComponentType<IIconProps>> = {
  [EAlertTone.Info]: PlayIcon,
  [EAlertTone.Hint]: LightbulbIcon,
  [EAlertTone.Success]: CheckIcon,
  [EAlertTone.Warning]: BookOpenIcon,
  [EAlertTone.Error]: CloseIcon,
};

/**
 * A message inside the page, with a title and optional body text. Screen readers announce it as a
 * status; pass `role="alert"` for an urgent one.
 */
export function Alert({
  tone = EAlertTone.Info,
  title,
  icon: Icon = defaultIcons[tone],
  children,
  className = '',
  ...props
}: IAlertProps) {
  return (
    <div
      role="status"
      className={`flex items-start gap-3.5 rounded border-[1.5px] p-4 text-text ${toneClasses[tone]} ${className}`}
      {...props}
    >
      <span
        className={`flex size-8 flex-none items-center justify-center rounded-full ${badgeClasses[tone]}`}
      >
        <Icon size={18} strokeWidth={2.5} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 text-[18px]/[1.3] font-semibold">{title}</p>
        {children !== undefined && <div className="m-0 text-body text-muted">{children}</div>}
      </div>
    </div>
  );
}
