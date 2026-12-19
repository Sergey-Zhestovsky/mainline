import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { ESessionOrder } from '@/core/training/types';
import { DEFAULT_DEVICE_PREFS } from '@/data/device-prefs/device-prefs.schema';
import { devicePrefsRepository } from '@/data/repositories';

import { useDevicePref } from './useDevicePref';

describe('useDevicePref', () => {
  beforeEach(() => {
    devicePrefsRepository.set('sessionOrder', DEFAULT_DEVICE_PREFS.sessionOrder);
  });

  it('reads a preference and renders again when it is changed', () => {
    const first = renderHook(() => useDevicePref('sessionOrder'));
    const second = renderHook(() => useDevicePref('sessionOrder'));
    expect(first.result.current[0]).toBe(ESessionOrder.Sequence);

    act(() => first.result.current[1](ESessionOrder.Shuffle));

    expect(first.result.current[0]).toBe(ESessionOrder.Shuffle);
    expect(second.result.current[0]).toBe(ESessionOrder.Shuffle);
  });
});
