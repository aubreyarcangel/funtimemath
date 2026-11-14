import { describe, expect, it } from 'vitest';
import { cssBlocks, cssLength, cssRules, declarationsOf, selectorsOf } from './css';

describe('reading a stylesheet in a test', () => {
  const at = { w: 393, h: 659 };

  it('computes a length as the browser would: calc, min, max, clamp, px, vh, vw and custom properties', () => {
    expect(cssLength('calc(8px + 2 * 54px + 8px)', {}, at)).toBe(124);
    expect(cssLength('clamp(54px, 7.4vh, 68px)', {}, at)).toBeCloseTo(54, 6);
    expect(cssLength('clamp(54px, 7.4vh, 68px)', {}, { w: 393, h: 852 })).toBeCloseTo(63.048, 6);
    expect(cssLength('min(var(--a), 10vw) - max(1px, 2px)', { '--a': 'calc(var(--b) / 2)', '--b': '100px' }, at)).toBeCloseTo(37.3, 6);
    expect(cssLength('-2px * -(3px)', {}, at)).toBe(6);
  });

  it('throws on what it cannot read, so a test never passes on a value it did not compute', () => {
    expect(() => cssLength('100cqh', {}, at)).toThrow();
    expect(() => cssLength('50%', {}, at)).toThrow();
    expect(() => cssLength('var(--missing)', {}, at)).toThrow();
    expect(() => cssLength('var(--a)', { '--a': 'var(--a)' }, at)).toThrow();
    expect(() => cssLength('clamp(1px, 2px)', {}, at)).toThrow();
  });

  it('reads blocks, rules with their media query, selector lists and declarations', () => {
    const text = '/* x { } */ .a, .b:has(.c, .d) { --x: 1px; color: red } @media (max-width: 600px) { .e { gap: 2px } @keyframes k { from { top: 0 } } }';
    expect(cssBlocks(text).map((b) => b.head)).toEqual(['.a, .b:has(.c, .d)', '@media (max-width: 600px)']);
    expect(cssRules(text).map((r) => [r.selector, r.media])).toEqual([
      ['.a, .b:has(.c, .d)', ''],
      ['.e', '@media (max-width: 600px)'],
    ]);
    expect(selectorsOf('.a, .b:has(.c, .d)')).toEqual(['.a', '.b:has(.c, .d)']);
    expect(declarationsOf(' --x: 1px; color: red ')).toEqual({ '--x': '1px', color: 'red' });
    expect(() => cssBlocks('.a { color: red } stray')).toThrow();
  });
});
