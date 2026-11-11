import { describe, expect, it } from 'vitest';
import { hexToHsl, hslToHex, relative } from './colour';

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

  it('keeps lightness and saturation inside 0 to 100', () => {
    const [, s, l] = hexToHsl(relative('#ffffff', '#a3e2a2', '#dcf8d4'));
    expect(l).toBeLessThanOrEqual(100);
    expect(s).toBeLessThanOrEqual(100);
    expect(s).toBeGreaterThanOrEqual(0);
  });
});
