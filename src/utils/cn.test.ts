import { describe, expect, it } from 'vitest';

import { cn } from './cn';

describe('cn', () => {
  it('joins classes and skips falsy ones', () => {
    expect(cn('flex', false, undefined, null, '', 'gap-2')).toBe('flex gap-2');
  });

  it('lets a later class override an earlier one for the same property', () => {
    expect(cn('p-5', 'p-0')).toBe('p-0');
    expect(cn('text-muted', 'text-text')).toBe('text-text');
  });

  it("keeps the app's text sizes apart from text colors", () => {
    expect(cn('text-body', 'text-muted')).toBe('text-body text-muted');
    expect(cn('text-body/[1.5]', 'text-on-accent')).toBe('text-body/[1.5] text-on-accent');
    expect(cn('text-caption', 'text-h3')).toBe('text-h3');
  });

  it("keeps the app's shadows apart from shadow colors", () => {
    expect(cn('shadow-menu', 'shadow-bad')).toBe('shadow-menu shadow-bad');
    expect(cn('shadow-menu', 'shadow-toast')).toBe('shadow-toast');
  });
});
