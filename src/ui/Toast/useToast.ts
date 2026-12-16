import { Toast } from '@base-ui/react/toast';
import { useMemo } from 'react';
import type { ReactNode } from 'react';

import { EToastTone } from './Toast.types';

export interface IShowToastOptions {
  /** Sets the color and icon. Defaults to `Info`. */
  tone?: EToastTone;
  /** The bold first line. */
  title: ReactNode;
  /** Text under the title. */
  description?: ReactNode;
  /** Milliseconds before it closes by itself. Defaults to the provider's `timeout`; 0 keeps it open. */
  timeout?: number;
}

/**
 * Shows and closes toasts. Needs a `ToastProvider` higher up.
 */
export function useToast() {
  const { add, close } = Toast.useToastManager();

  return useMemo(() => {
    return {
      /** Shows a toast and returns its id. */
      show: ({ tone = EToastTone.Info, ...options }: IShowToastOptions) => {
        return add({ type: tone, ...options });
      },
      /** Closes one toast, or all of them without an id. */
      close: (id?: string) => close(id),
    };
  }, [add, close]);
}
