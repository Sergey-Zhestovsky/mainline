import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useIsStuck } from './useIsStuck';

describe('useIsStuck', () => {
  let elementTop = 110;

  afterEach(() => {
    elementTop = 110;
    window.scrollY = 0;
    document.body.replaceChildren();
  });

  /** Creates a sticky element held 74px from the top, whose place on screen the test sets. */
  const createElement = () => {
    const element = document.createElement('div');
    element.style.position = 'sticky';
    element.style.top = '74px';
    // Attached, so its computed style holds its top.
    document.body.append(element);
    vi.spyOn(element, 'getBoundingClientRect').mockImplementation(() => {
      return { top: elementTop } as DOMRect;
    });
    return element;
  };

  /** Scrolls the page, moving the element to this place on screen. */
  const scrollTo = (scrollY: number, top: number) => {
    act(() => {
      window.scrollY = scrollY;
      elementTop = top;
      window.dispatchEvent(new Event('scroll'));
    });
  };

  it('is false at rest, true once the element reaches its top, and false again back up', () => {
    const { result } = renderHook(() => useIsStuck({ current: createElement() }));
    expect(result.current).toBe(false);

    scrollTo(20, 90);
    expect(result.current).toBe(false);

    scrollTo(400, 74);
    expect(result.current).toBe(true);

    scrollTo(0, 110);
    expect(result.current).toBe(false);
  });

  it('stops listening once unmounted', () => {
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useIsStuck({ current: createElement() }));

    unmount();

    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
});
