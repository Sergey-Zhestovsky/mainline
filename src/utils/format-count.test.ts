import { describe, expect, it } from 'vitest';

import { formatCount } from './format-count';

describe('formatCount', () => {
  it('writes the noun as it is for one', () => {
    expect(formatCount(1, 'chapter')).toBe('1 chapter');
  });

  it('adds an "s" for zero and for more than one', () => {
    expect(formatCount(0, 'drill')).toBe('0 drills');
    expect(formatCount(12, 'drill')).toBe('12 drills');
  });
});
