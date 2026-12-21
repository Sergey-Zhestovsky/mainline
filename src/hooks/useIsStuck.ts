import { type RefObject, useEffect, useState } from 'react';

/**
 * Tells whether a sticky element is stuck: the page has scrolled it up to its `top` and holds it
 * there. Checked on every scroll; the state changes only when the answer does.
 */
export function useIsStuck(ref: RefObject<HTMLElement | null>) {
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const check = () => {
      const top = Number.parseFloat(getComputedStyle(element).top) || 0;
      setIsStuck(window.scrollY > 0 && element.getBoundingClientRect().top <= top + 0.5);
    };

    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [ref]);

  return isStuck;
}
