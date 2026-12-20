import { Toast } from '@base-ui/react/toast';
import { useMemo } from 'react';
import type { ReactNode } from 'react';

import type { TToastTone } from './ToastProvider';

export interface IShowToastOptions {
  /** Sets the color and icon. Defaults to `'info'`. */
  tone?: TToastTone;
  /** The bold first line. */
  title: ReactNode;
  /** Text under the title. */
  description?: ReactNode;
  /**
   * Milliseconds before it closes by itself. Defaults to the provider's `timeout`. 0 keeps it
   * open.
   */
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
      show: ({ tone = 'info', ...options }: IShowToastOptions) => {
        return add({ type: tone, ...options });
      },
      /** Closes one toast, or all of them without an id. */
      close: (id?: string) => close(id),
    };
  }, [add, close]);
}
