import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ETheme } from '@/data/device-prefs/device-prefs.types';
import { devicePrefsRepository } from '@/data/repositories';

import { useTheme } from './useTheme';

/** Makes the system report a light or dark theme; jsdom has no matchMedia of its own. */
const stubSystemTheme = (theme: ETheme) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: theme === ETheme.Light,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
};

describe('useTheme', () => {
  beforeEach(() => {
    devicePrefsRepository.set('theme', null);
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows the system theme until the user picks one', () => {
    stubSystemTheme(ETheme.Light);

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe(ETheme.Light);
    expect(document.documentElement.dataset.theme).toBe(ETheme.Light);
  });

  it('switches to the other theme, remembers it and sets it on the page', () => {
    stubSystemTheme(ETheme.Dark);
    const { result } = renderHook(() => useTheme());

    act(() => result.current.toggleTheme());

    expect(result.current.theme).toBe(ETheme.Light);
    expect(devicePrefsRepository.get().theme).toBe(ETheme.Light);
    expect(document.documentElement.dataset.theme).toBe(ETheme.Light);
  });

  describe('title bar color', () => {
    let meta: HTMLMetaElement;
    let style: HTMLStyleElement;

    beforeEach(() => {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = '#000000';
      style = document.createElement('style');
      style.textContent =
        "[data-theme='dark'] { --mn-bg: #13110f; } [data-theme='light'] { --mn-bg: #faf7f0; }";
      document.head.append(meta, style);
    });

    afterEach(() => {
      meta.remove();
      style.remove();
    });

    it('takes the page background of the theme shown, and follows a switch', () => {
      stubSystemTheme(ETheme.Dark);
      const { result } = renderHook(() => useTheme());
      expect(meta.content).toBe('#13110f');

      act(() => result.current.toggleTheme());

      expect(meta.content).toBe('#faf7f0');
    });
  });
});
