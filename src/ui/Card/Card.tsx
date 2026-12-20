import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';

import { cn } from '@/utils/cn';

export interface ICardProps extends useRender.ComponentProps<'div'> {
  /** Drops the default 24px padding, for cards with their own sections, like a body and footer. */
  flush?: boolean;
}

/**
 * Renders a raised surface as a `div`. Pass `render={<li />}` or another element to change it.
 */
export function Card({ render, flush = false, className, ...props }: ICardProps) {
  return useRender({
    defaultTagName: 'div',
    render,
    props: mergeProps<'div'>(
      {
        className: cn(
          'box-border rounded-lg border-[1.5px] border-border bg-surface text-text',
          !flush && 'p-6',
          className,
        ),
      },
      props,
    ),
  });
}
