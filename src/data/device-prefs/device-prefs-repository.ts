import * as v from 'valibot';

import { DEFAULT_DEVICE_PREFS, storedDevicePrefsSchema } from './device-prefs.schema';
import type { IDevicePrefs } from './device-prefs.types';

/**
 * Stores the preferences that belong to this device in localStorage.
 */
export class DevicePrefsRepository {
  /** The localStorage key of the preferences. The theme script in index.html reads it too. */
  private static readonly STORAGE_KEY = 'mainline.prefs';

  /** Reads the stored preferences, or the defaults if localStorage is unavailable or holds junk. */
  private static readStored(): IDevicePrefs {
    try {
      const text = localStorage.getItem(DevicePrefsRepository.STORAGE_KEY);
      return v.parse(storedDevicePrefsSchema, text ? JSON.parse(text) : null);
    } catch {
      return { ...DEFAULT_DEVICE_PREFS };
    }
  }

  /**
   * The preferences as last read or written. Null before the first read and after another tab
   * writes.
   */
  private cache: IDevicePrefs | null = null;
  private readonly listeners = new Set<() => void>();

  /**
   * Picks up a change another tab wrote. It's a class field, so adding and removing the listener
   * use the same function.
   */
  private readonly handleStorage = (event: StorageEvent) => {
    // A null key means the whole storage was cleared.
    if (event.key !== null && event.key !== DevicePrefsRepository.STORAGE_KEY) return;

    this.cache = null;
    this.notifyListeners();
  };

  /**
   * Tells the subscribers that the preferences changed.
   */
  private notifyListeners() {
    for (const listener of this.listeners) listener();
  }

  /**
   * Reads the device preferences. Returns the same object until they change, as
   * useSyncExternalStore needs.
   */
  get(): IDevicePrefs {
    this.cache ??= DevicePrefsRepository.readStored();
    return this.cache;
  }

  /**
   * Changes one preference and tells the subscribers. When localStorage cannot be written, the
   * change lasts until the page closes.
   */
  set<K extends keyof IDevicePrefs>(key: K, value: IDevicePrefs[K]) {
    this.cache = { ...this.get(), [key]: value };

    try {
      localStorage.setItem(DevicePrefsRepository.STORAGE_KEY, JSON.stringify(this.cache));
    } catch {
      // Storage is blocked or full, so the preference stays in memory only.
    }

    this.notifyListeners();
  }

  /**
   * Calls the listener whenever a preference changes, in this tab or another one. Returns the
   * function that stops it.
   */
  subscribe(listener: () => void) {
    this.listeners.add(listener);

    if (this.listeners.size === 1) {
      // Nothing listened to other tabs until now, so the cache may be stale.
      this.cache = null;
      window.addEventListener('storage', this.handleStorage);
    }

    return () => {
      this.listeners.delete(listener);

      if (this.listeners.size === 0) {
        window.removeEventListener('storage', this.handleStorage);
      }
    };
  }
}
