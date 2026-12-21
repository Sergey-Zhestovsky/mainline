import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useHeightVariable } from './useHeightVariable';

describe('useHeightVariable', () => {
  let reportResize: () => void = () => {};

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Replaces ResizeObserver with one the test triggers by hand. */
  const stubResizeObserver = () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          reportResize = callback;
        }

        observe() {}
        disconnect() {}
      },
    );
  };

  /** Creates an element whose measured height is this. */
  const createElement = (height: number) => {
    const element = document.createElement('header');
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ height } as DOMRect);
    return element;
  };

  it("sets the variable to the element's height each time it resizes", () => {
    stubResizeObserver();
    const element = createElement(74);
    renderHook(() => useHeightVariable({ current: element }, '--test-height'));

    reportResize();
    expect(document.documentElement.style.getPropertyValue('--test-height')).toBe('74px');

    vi.mocked(element.getBoundingClientRect).mockReturnValue({ height: 130.5 } as DOMRect);
    reportResize();
    expect(document.documentElement.style.getPropertyValue('--test-height')).toBe('130.5px');
  });

  it('removes the variable on unmount', () => {
    stubResizeObserver();
    const element = createElement(74);
    const { unmount } = renderHook(() => useHeightVariable({ current: element }, '--test-height'));

    reportResize();
    unmount();

    expect(document.documentElement.style.getPropertyValue('--test-height')).toBe('');
  });
});
