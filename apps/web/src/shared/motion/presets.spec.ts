import { describe, expect, it } from 'vitest';

import { createDrawerSlideInlineEnd, getDirMultiplier } from './presets';

describe('RTL motion presets', () => {
  it('returns +1 for LTR and -1 for RTL in getDirMultiplier', () => {
    expect(getDirMultiplier('ltr')).toBe(1);
    expect(getDirMultiplier('rtl')).toBe(-1);
  });

  it('slides inline-end drawer from +100% in LTR and -100% in RTL', () => {
    const ltr = createDrawerSlideInlineEnd('ltr');
    const rtl = createDrawerSlideInlineEnd('rtl');

    expect(ltr.hidden.x).toBe('100%');
    expect(ltr.visible.x).toBe(0);
    expect(ltr.exit.x).toBe('100%');

    expect(rtl.hidden.x).toBe('-100%');
    expect(rtl.visible.x).toBe(0);
    expect(rtl.exit.x).toBe('-100%');
  });
});
