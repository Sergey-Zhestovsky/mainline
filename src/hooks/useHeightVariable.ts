import { type RefObject, useLayoutEffect } from 'react';

/**
 * Keeps a CSS variable on the root element equal to an element's height, border included, as it
 * changes. Sticky parts of a page use it to sit right below that element.
 */
export function useHeightVariable(ref: RefObject<HTMLElement | null>, name: string) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const root = document.documentElement;

    const observer = new ResizeObserver(() => {
      root.style.setProperty(name, `${element.getBoundingClientRect().height}px`);
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
      root.style.removeProperty(name);
    };
  }, [ref, name]);
}
