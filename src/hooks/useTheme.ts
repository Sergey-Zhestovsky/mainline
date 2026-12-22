import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { ETheme } from '@/data/device-prefs/device-prefs.types';

import { useDevicePref } from './useDevicePref';

/** The theme in use and the way to switch it. */
export interface IUseThemeResult {
  /** The theme shown now. It is the user's pick, or the system theme if they never picked one. */
  theme: ETheme;
  /** Switches to the other theme and remembers it on this device. */
  toggleTheme: () => void;
}

const LIGHT_QUERY = '(prefers-color-scheme: light)';

/** Follows changes to the system theme. */
const subscribeToSystemTheme = (listener: () => void) => {
  const query = window.matchMedia(LIGHT_QUERY);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};

/** Reads the system theme, as the script in index.html does before the first paint. */
const readSystemTheme = () => {
  return window.matchMedia(LIGHT_QUERY).matches ? ETheme.Light : ETheme.Dark;
};

/**
 * Gives the browser's and the installed app's title bar the page background of the theme now set
 * on `<html>`, as the script in index.html does before the first paint.
 */
const updateThemeColor = () => {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;

  const background = getComputedStyle(document.documentElement).getPropertyValue('--mn-bg').trim();
  if (background) meta.setAttribute('content', background);
};

/**
 * Reads the theme and gives the function that switches it. Keeps `data-theme` on `<html>` in step,
 * so call it once, in the app header.
 */
export function useTheme(): IUseThemeResult {
  const [picked, setPicked] = useDevicePref('theme');
  const systemTheme = useSyncExternalStore(subscribeToSystemTheme, readSystemTheme);
  const theme = picked ?? systemTheme;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    updateThemeColor();
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setPicked(theme === ETheme.Dark ? ETheme.Light : ETheme.Dark);
  }, [theme, setPicked]);

  return { theme, toggleTheme };
}
