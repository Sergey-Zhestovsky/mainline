import { describe, expect, it } from 'vitest';

import { hasContent } from './has-content';

describe('hasContent', () => {
  it('is false for nodes that render nothing', () => {
    for (const node of [undefined, null, false, true, '']) {
      expect(hasContent(node)).toBe(false);
    }
  });

  it('is true for text, numbers and elements', () => {
    for (const node of ['Body', 0, <p key="p">Body</p>]) {
      expect(hasContent(node)).toBe(true);
    }
  });
});
