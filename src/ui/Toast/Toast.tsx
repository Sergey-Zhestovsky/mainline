import { Toast } from '@base-ui/react/toast';
import type { ReactNode } from 'react';

import { IconButton } from '@/ui/IconButton/IconButton';
import { EIconButtonSize } from '@/ui/IconButton/IconButton.types';
import { CheckIcon, CloseIcon, InfoIcon, LightbulbIcon, WarningIcon } from '@/ui/icons/icons';

import { EToastTone } from './Toast.types';

const toneClasses: Record<EToastTone, string> = {
  [EToastTone.Info]: 'border-border bg-surface',
  [EToastTone.Hint]: 'border-hint bg-hint-tint',
  [EToastTone.Success]: 'border-ok bg-ok-tint',
  [EToastTone.Warning]: 'border-learn bg-learn-tint',
  [EToastTone.Error]: 'border-bad bg-bad-tint',
};

const badgeClasses: Record<EToastTone, string> = {
  [EToastTone.Info]: 'bg-neutral text-on-neutral',
  [EToastTone.Hint]: 'bg-hint text-on-hint',
  [EToastTone.Success]: 'bg-ok text-on-ok',
  [EToastTone.Warning]: 'bg-learn text-on-learn',
  [EToastTone.Error]: 'bg-bad text-on-bad',
};

const icons: Record<EToastTone, ReactNode> = {
  [EToastTone.Info]: <InfoIcon size={14} strokeWidth={2.5} />,
  [EToastTone.Hint]: <LightbulbIcon size={14} strokeWidth={2.5} />,
  [EToastTone.Success]: <CheckIcon size={14} strokeWidth={2.5} />,
  [EToastTone.Warning]: <WarningIcon size={14} strokeWidth={2.5} />,
  [EToastTone.Error]: <CloseIcon size={14} strokeWidth={2.5} />,
};

const toTone = (type: string | undefined) => {
  return Object.values(EToastTone).find((tone) => tone === type) ?? EToastTone.Info;
};

function ToastList() {
  const { toasts } = Toast.useToastManager();

  return toasts.map((toast) => {
    const tone = toTone(toast.type);

    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        className={`absolute right-0 bottom-0 box-border flex w-full -translate-y-[(var(--toast-offset-y)+var(--toast-index)*8px)] items-center gap-3 rounded border-[1.5px] py-3 pr-2 pl-3.5 text-text shadow-toast transition-[opacity,translate] duration-250 data-ending-style:opacity-0 data-limited:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0 motion-reduce:transition-none ${toneClasses[tone]}`}
      >
        <span
          className={`flex size-7 flex-none items-center justify-center rounded-full ${badgeClasses[tone]}`}
        >
          {icons[tone]}
        </span>

        <Toast.Content className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Toast.Title className="m-0 text-body/[1.45] font-semibold" />
          <Toast.Description className="m-0 text-body/[1.45] text-muted" />
        </Toast.Content>

        <Toast.Close
          render={
            <IconButton
              icon={CloseIcon}
              aria-label="Dismiss"
              size={EIconButtonSize.Small}
              className="-mt-0.5"
            />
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
