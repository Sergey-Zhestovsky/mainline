import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ESessionOrder } from '@/core/training/types';

import { DevicePrefsRepository } from './device-prefs-repository';
import { DEFAULT_DEVICE_PREFS } from './device-prefs.schema';
import { EHomeView, ETheme } from './device-prefs.types';

describe('DevicePrefsRepository', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('get', () => {
    it('reads the defaults on a new device', () => {
      expect(new DevicePrefsRepository().get()).toEqual(DEFAULT_DEVICE_PREFS);
    });

    it('keeps valid fields and replaces invalid ones with their defaults', () => {
      localStorage.setItem('mainline.prefs', JSON.stringify({ theme: 'dark', homeView: 'grid' }));

      expect(new DevicePrefsRepository().get()).toEqual({
        theme: ETheme.Dark,
        homeView: EHomeView.Table,
        sessionOrder: ESessionOrder.Sequence,
      });
    });

    it('reads the defaults when the stored text is not JSON', () => {
      localStorage.setItem('mainline.prefs', '{broken');

      expect(new DevicePrefsRepository().get()).toEqual(DEFAULT_DEVICE_PREFS);
    });

    it('returns the same object until a preference changes', () => {
      const prefs = new DevicePrefsRepository();
      const first = prefs.get();

      expect(prefs.get()).toBe(first);
      prefs.set('homeView', EHomeView.Cards);
      expect(prefs.get()).not.toBe(first);
    });
  });

  describe('set', () => {
    it('saves the preference where the theme script reads it, and tells subscribers', () => {
      const prefs = new DevicePrefsRepository();
      const listener = vi.fn();
      prefs.subscribe(listener);

      prefs.set('theme', ETheme.Light);

      expect(JSON.parse(localStorage.getItem('mainline.prefs')!)).toMatchObject({ theme: 'light' });
      expect(listener).toHaveBeenCalledOnce();
    });

    it('keeps the preference in memory when localStorage refuses the write', () => {
      const prefs = new DevicePrefsRepository();
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Full', 'QuotaExceededError');
      });

      prefs.set('sessionOrder', ESessionOrder.Shuffle);

      expect(prefs.get().sessionOrder).toBe(ESessionOrder.Shuffle);
    });
  });

  describe('subscribe', () => {
    it('reads the preferences again when another tab writes them', () => {
      const prefs = new DevicePrefsRepository();
      const listener = vi.fn();
      const unsubscribe = prefs.subscribe(listener);

      localStorage.setItem('mainline.prefs', JSON.stringify({ homeView: 'cards' }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'mainline.prefs' }));

      expect(listener).toHaveBeenCalledOnce();
      expect(prefs.get().homeView).toBe(EHomeView.Cards);

      unsubscribe();
      window.dispatchEvent(new StorageEvent('storage', { key: 'mainline.prefs' }));
      expect(listener).toHaveBeenCalledOnce();
    });
  });
});
