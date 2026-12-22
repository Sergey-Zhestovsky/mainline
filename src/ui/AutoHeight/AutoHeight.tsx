import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import { cn } from '@/utils/cn';

export type TAutoHeightAnchor = 'top' | 'bottom';

export interface IAutoHeightProps {
  /** The content whose height the box follows. `null` or `false` closes the box. */
  children: ReactNode;
  /**
   * The edge the content stays pinned to while the height animates. With `'bottom'`, the top edge
   * moves and the content doesn't. Defaults to `'top'`.
   */
  anchor?: TAutoHeightAnchor;
  /** Classes added to the outer box. */
  className?: string;
}

interface IAutoHeightControls {
  /** Shows the content and fits the box to it. */
  open: () => void;
  /** Hides the content and shrinks the box to nothing. Returns whether that animates. */
  close: () => boolean;
}

/** Checks whether the element has a transition that takes any time. */
const hasTransition = (element: HTMLElement) => {
  const durations = getComputedStyle(element).transitionDuration.split(',');
  return durations.some((duration) => Number.parseFloat(duration) > 0);
};

/** Checks whether there is nothing to show. */
const isEmpty = (children: ReactNode) => {
  return children === null || children === undefined || children === false;
};

/**
 * Renders a box that animates its height to fit its content whenever the content changes size.
 * When the content appears, it fades in a moment after the box starts to open. When it goes away,
 * it fades out at once while the box closes. The content is clipped only while the height
 * animates, so focus rings stay visible.
 */
export function AutoHeight({ children, anchor = 'top', className }: IAutoHeightProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<IAutoHeightControls | null>(null);
  const isClosed = isEmpty(children);

  // The last content stays on screen while the box closes, so it can fade out instead of
  // vanishing at once.
  const [lastContent, setLastContent] = useState(children);
  if (!isClosed && lastContent !== children) setLastContent(children);

  // The height, the clipping and the closed state are set on the element here rather than through
  // React state. Layout effects and resize reports both run before the browser paints, so the content
  // never shows for a frame at the wrong height or without clipping.
  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    let previous: number | null = null;

    const fit = () => {
      const next = inner.getBoundingClientRect().height;
      if (next === previous) return;
      if (previous !== null && hasTransition(outer)) outer.dataset.animating = '';
      previous = next;
      outer.style.height = `${next}px`;
    };

    const observer = new ResizeObserver(() => {
      if (outer.dataset.closed === undefined) fit();
    });

    const open = () => {
      delete outer.dataset.closed;
      fit();
    };

    const close = () => {
      const isAnimated = previous !== null && previous > 0 && hasTransition(outer);
      if (isAnimated) outer.dataset.animating = '';
      outer.dataset.closed = '';
      outer.style.height = '0px';
      previous = 0;
      return isAnimated;
    };

    // Only a transition that ran to its end counts. One that was cancelled was replaced by a new
    // one from where it stopped, such as a close that starts before the box has finished opening.
    const stopAnimating = (event: TransitionEvent) => {
      if (event.target !== outer || event.propertyName !== 'height') return;
      delete outer.dataset.animating;
      if (outer.dataset.closed !== undefined) setLastContent(null);
    };

    observer.observe(inner);
    outer.addEventListener('transitionend', stopAnimating);
    controlsRef.current = { open, close };

    return () => {
      observer.disconnect();
      outer.removeEventListener('transitionend', stopAnimating);
      controlsRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (!isClosed) {
      controls.open();
      return;
    }

    // Without an animation there is nothing to fade, so the old content goes at once.
    if (!controls.close()) setLastContent(null);
  }, [isClosed]);

  return (
    <div
      ref={outerRef}
      className={cn(
        'group/auto-height transition-[height] duration-200 ease-out data-animating:overflow-hidden data-closed:overflow-hidden motion-reduce:transition-none',
        // Content taller than the box spills over the top edge, where it is clipped.
        anchor === 'bottom' && 'flex flex-col justify-end',
        className,
      )}
    >
      <div
        ref={innerRef}
        inert={isClosed}
        // A transition takes its delay from the state it goes to: fading in waits for the box to
        // start opening, fading out starts at once.
        className="flex-none transition-opacity delay-50 duration-200 ease-out group-data-closed/auto-height:opacity-0 group-data-closed/auto-height:delay-0 motion-reduce:transition-none"
      >
        {isClosed ? lastContent : children}
      </div>
    </div>
  );
}
