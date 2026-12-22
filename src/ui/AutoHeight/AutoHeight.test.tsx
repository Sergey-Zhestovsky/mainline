import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AutoHeight } from './AutoHeight';

describe('AutoHeight', () => {
  let reportResize: () => void = () => {};

  afterEach(() => {
    vi.restoreAllMocks();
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

  /** Makes every element measure this tall. */
  const mockHeight = (height: number) => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      height,
    } as DOMRect);
  };

  /** Makes the box's height transition take time, as it does in a browser. */
  const mockTransition = () => {
    vi.spyOn(globalThis, 'getComputedStyle').mockReturnValue({
      transitionDuration: '0.2s',
    } as CSSStyleDeclaration);
  };

  /** Finds the outer box around the given text. */
  const getBox = (text: string) => screen.getByText(text).parentElement!;

  it('fits its height to the content when it mounts', () => {
    mockHeight(48);
    render(<AutoHeight>Actions</AutoHeight>);
    expect(getBox('Actions').style.height).toBe('48px');
  });

  it("follows the content's height each time it resizes", () => {
    stubResizeObserver();
    mockHeight(48);
    render(<AutoHeight>Actions</AutoHeight>);
    const box = getBox('Actions');

    act(() => reportResize());
    expect(box.style.height).toBe('48px');

    mockHeight(120);
    act(() => reportResize());
    expect(box.style.height).toBe('120px');
  });

  it('clips the content only while the height animates', () => {
    stubResizeObserver();
    mockTransition();
    mockHeight(48);
    render(<AutoHeight>Actions</AutoHeight>);
    const box = getBox('Actions');

    act(() => reportResize());
    expect(box).not.toHaveAttribute('data-animating');

    mockHeight(120);
    act(() => reportResize());
    expect(box).toHaveAttribute('data-animating');

    fireEvent.transitionEnd(box, { propertyName: 'height' });
    expect(box).not.toHaveAttribute('data-animating');
  });

  it('closes at once when nothing animates', () => {
    mockHeight(48);
    const { container, rerender } = render(<AutoHeight>Actions</AutoHeight>);
    const box = container.firstElementChild as HTMLElement;

    rerender(<AutoHeight>{null}</AutoHeight>);

    expect(screen.queryByText('Actions')).not.toBeInTheDocument();
    expect(box).toHaveAttribute('data-closed');
    expect(box.style.height).toBe('0px');
  });

  it('keeps the old content, unusable, until the box has closed', () => {
    mockTransition();
    mockHeight(48);
    const { container, rerender } = render(<AutoHeight>Actions</AutoHeight>);
    const box = container.firstElementChild as HTMLElement;

    rerender(<AutoHeight>{false}</AutoHeight>);
    expect(box).toHaveAttribute('data-closed');
    expect(screen.getByText('Actions')).toHaveAttribute('inert');

    fireEvent.transitionEnd(box, { propertyName: 'height' });
    expect(screen.queryByText('Actions')).not.toBeInTheDocument();
  });

  it('keeps fading the old content out when a close cuts an open short', () => {
    mockTransition();
    mockHeight(48);
    const { container, rerender } = render(<AutoHeight>Actions</AutoHeight>);
    const box = container.firstElementChild as HTMLElement;

    rerender(<AutoHeight>{null}</AutoHeight>);
    fireEvent(box, Object.assign(new Event('transitioncancel'), { propertyName: 'height' }));
    expect(screen.getByText('Actions')).toBeInTheDocument();

    fireEvent.transitionEnd(box, { propertyName: 'height' });
    expect(screen.queryByText('Actions')).not.toBeInTheDocument();
  });

  it('opens again with the new content', () => {
    mockHeight(48);
    const { container, rerender } = render(<AutoHeight>{null}</AutoHeight>);
    const box = container.firstElementChild as HTMLElement;
    expect(box).toHaveAttribute('data-closed');

    rerender(<AutoHeight>Retry</AutoHeight>);

    expect(box).not.toHaveAttribute('data-closed');
    expect(box.style.height).toBe('48px');
    expect(getBox('Retry')).toBe(box);
  });
});
