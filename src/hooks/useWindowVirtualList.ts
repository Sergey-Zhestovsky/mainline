import { defaultRangeExtractor, type Range, useWindowVirtualizer } from '@tanstack/react-virtual';
import { type RefObject, useCallback, useLayoutEffect, useState } from 'react';

export interface IWindowVirtualListOptions {
  /** How many items the list has. */
  count: number;
  /** An item's height before it is measured, in pixels. */
  estimateSize: number;
  /** Items kept rendered above and below the screen, so scrolling and Tab find them ready. */
  overscan: number;
  /** Names the item at an index. The key stays with the item when the list changes. */
  getItemKey: (index: number) => string;
}

/** Finds the index of the item with a key, or -1. */
const findItemIndex = (count: number, getItemKey: (index: number) => string, key: string) => {
  for (let index = 0; index < count; index++) {
    if (getItemKey(index) === key) return index;
  }

  return -1;
};

/**
 * Renders only the items of a long list that are on or near the screen. The page itself scrolls.
 *
 * `listRef` is the element that holds the items. Put `data-index` and
 * `virtualizer.measureElement` on each item, so its real height is measured. An item's top within
 * the list is `item.start - scrollMargin`. Call `markActiveItem` on focus and pointer down in the
 * list: the item the user last used stays rendered after it scrolls away, because a dropdown may
 * be placed against its button, or it may hold focus.
 */
export function useWindowVirtualList(
  listRef: RefObject<HTMLElement | null>,
  { count, estimateSize, overscan, getItemKey }: IWindowVirtualListOptions,
) {
  // How far down the page the list starts.
  const [scrollMargin, setScrollMargin] = useState(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const activeIndex = activeKey === null ? -1 : findItemIndex(count, getItemKey, activeKey);

  // Measured again when the page's layout changes, such as when the title wraps.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => setScrollMargin(list.getBoundingClientRect().top + window.scrollY);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [listRef]);

  const rangeExtractor = useCallback(
    (range: Range) => {
      const indexes = defaultRangeExtractor(range);
      if (activeIndex < 0 || indexes.includes(activeIndex)) return indexes;
      return [...indexes, activeIndex].sort((a, b) => a - b);
    },
    [activeIndex],
  );

  const virtualizer = useWindowVirtualizer({
    count,
    estimateSize: () => estimateSize,
    overscan,
    scrollMargin,
    getItemKey,
    rangeExtractor,
  });

  /** Marks the item an event happened in as the active one. Events from a popup are skipped. */
  const markActiveItem = (target: EventTarget) => {
    if (!(target instanceof Element)) return;
    const item = target.closest<HTMLElement>('[data-index]');
    if (!item || !listRef.current?.contains(item)) return;
    const index = Number(item.dataset.index);
    if (index < count) setActiveKey(getItemKey(index));
  };

  return { virtualizer, scrollMargin, markActiveItem };
}
