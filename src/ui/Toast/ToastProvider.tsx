import { Toast } from '@base-ui/react/toast';
import type { ReactNode } from 'react';

import { IconButton } from '@/ui/IconButton/IconButton';
import { CheckIcon, CloseIcon, InfoIcon, LightbulbIcon, WarningIcon } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

/** The same colors as the alerts. */
export type TToastTone = 'info' | 'hint' | 'success' | 'warning' | 'error';

const toneClasses: Record<TToastTone, string> = {
  info: `border-border bg-surface`,
  hint: `border-hint bg-hint-tint`,
  success: `border-ok bg-ok-tint`,
  warning: `border-learn bg-learn-tint`,
  error: `border-bad bg-bad-tint`,
};

const badgeClasses: Record<TToastTone, string> = {
  info: `bg-neutral text-on-neutral`,
  hint: `bg-hint text-on-hint`,
  success: `bg-ok text-on-ok`,
  warning: `bg-learn text-on-learn`,
  error: `bg-bad text-on-bad`,
};

const icons: Record<TToastTone, ReactNode> = {
  info: <InfoIcon size={14} strokeWidth={2.5} />,
  hint: <LightbulbIcon size={14} strokeWidth={2.5} />,
  success: <CheckIcon size={14} strokeWidth={2.5} />,
  warning: <WarningIcon size={14} strokeWidth={2.5} />,
  error: <CloseIcon size={14} strokeWidth={2.5} />,
};

const isTone = (type: string | undefined): type is TToastTone => {
  return type !== undefined && Object.hasOwn(toneClasses, type);
};

function ToastList() {
  const { toasts } = Toast.useToastManager();

  return toasts.map((toast) => {
    const tone = isTone(toast.type) ? toast.type : 'info';

    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        className={cn(
          'absolute right-0 bottom-0 box-border flex w-full -translate-y-[(var(--toast-offset-y)+var(--toast-index)*8px)] items-center gap-3 rounded border-[1.5px] py-3 pr-2 pl-3.5 text-text shadow-toast transition-[opacity,translate] duration-250 data-ending-style:opacity-0 data-limited:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0 motion-reduce:transition-none',
          toneClasses[tone],
        )}
      >
        <span
          className={cn(
            'flex size-7 flex-none items-center justify-center rounded-full',
            badgeClasses[tone],
          )}
        >
          {icons[tone]}
        </span>

        <Toast.Content className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Toast.Title className="m-0 text-body/[1.45] font-semibold" />
          <Toast.Description className="m-0 text-body/[1.45] text-muted" />
        </Toast.Content>

        <Toast.Close
          render={
            <IconButton icon={CloseIcon} aria-label="Dismiss" size="small" className="-mt-0.5" />
          }
        />
      </Toast.Root>
    );
  });
}

export interface IToastProviderProps {
  /** The app, or the part of it that raises toasts. */
  children: ReactNode;
  /** Milliseconds before a toast closes by itself. Defaults to 6000. */
  timeout?: number;
  /** How many toasts show at once; older ones wait. Defaults to 3. */
  limit?: number;
}

/**
 * Shows toasts raised with `useToast`. Wrap the app in it once.
 */
export function ToastProvider({ children, timeout = 6000, limit = 3 }: IToastProviderProps) {
  return (
    <Toast.Provider timeout={timeout} limit={limit}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="fixed right-6 bottom-6 z-50 w-105 max-w-[calc(100vw-48px)] outline-none">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
