import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';

export interface ICardProps extends useRender.ComponentProps<'div'> {
  /** Leave out the default 24px padding, for cards with their own sections (a body and a footer). */
  flush?: boolean;
}

/**
 * A raised surface: the surface colour, a 1px border and a 20px radius. Renders a `div`; pass
 * `render={<li />}` (or another element) to change it.
 */
export function Card({ render, flush = false, className = '', ...props }: ICardProps) {
  return useRender({
    defaultTagName: 'div',
    render,
    props: mergeProps<'div'>(
      {
        className: `box-border rounded-lg border border-border bg-surface text-text ${flush ? '' : 'p-6'} ${className}`,
      },
      props,
    ),
  });
}
