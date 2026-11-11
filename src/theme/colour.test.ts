import { describe, expect, it } from 'vitest';
import { deep, hexToHsl, hslToHex, relative } from './colour';

describe('colour helpers', () => {
  it('turns hex into hsl and back', () => {
    for (const hex of ['#a3e2a2', '#f1ebff', '#22382c', '#ffffff', '#000000', '#ff9d92']) {
      expect(hslToHex(hexToHsl(hex))).toBe(hex);
    }
  });

  it('a tone drawn for the reference colour comes back unchanged', () => {
    expect(relative('#a3e2a2', '#a3e2a2', '#86d08f')).toBe('#86d08f');
    expect(relative('#a3e2a2', '#a3e2a2', '#22382c')).toBe('#22382c');
  });

  it('moves a tone with a new base colour: same lightness step, the new hue', () => {
    const rim = relative('#a6d8f0', '#a3e2a2', '#86d08f');
    const [h, , l] = hexToHsl(rim);
    const [bh, , bl] = hexToHsl('#a6d8f0');
    expect(Math.abs(h - bh)).toBeLessThan(10);
    expect(l).toBeLessThan(bl);
  });

  it('a shade of a vivid colour stays vivid: darker, not greyer', () => {
    // The unicorn's rim was painted a little less saturated than her body; on gold that must not turn muddy.
    const [, s] = hexToHsl(relative('#ffd97a', '#f1ebff', '#d9cdf7'));
    expect(s).toBeGreaterThanOrEqual(85);
  });

  it('a deep tone (an iris, a mouth line) keeps its own depth and takes only the new hue', () => {
    const iris = deep('#52be78', '#a3e2a2', '#22382c');
    const [h, , l] = hexToHsl(iris);
    expect(Math.round(l)).toBe(Math.round(hexToHsl('#22382c')[2]));
    expect(Math.abs(h - (hexToHsl('#52be78')[0] + hexToHsl('#22382c')[0] - hexToHsl('#a3e2a2')[0]))).toBeLessThan(3);
    expect(deep('#a3e2a2', '#a3e2a2', '#22382c')).toBe('#22382c');
  });

  it('a white highlight takes the body’s own hue, never a stray one', () => {
    const [h] = hexToHsl(relative('#d2c6f9', '#f1ebff', '#ffffff'));
    expect(Math.abs(h - hexToHsl('#d2c6f9')[0])).toBeLessThan(3);
  });

  it('keeps lightness and saturation inside 0 to 100', () => {
    const [, s, l] = hexToHsl(relative('#ffffff', '#a3e2a2', '#dcf8d4'));
    expect(l).toBeLessThanOrEqual(100);
    expect(s).toBeLessThanOrEqual(100);
    expect(s).toBeGreaterThanOrEqual(0);
  });
});
