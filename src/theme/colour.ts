/**
 * Small colour helpers for drawing creatures in any family's colours. A tone
 * is described by how it differs (in hue, saturation and lightness) from the
 * reference body colour it was painted for, so the same tone can be made for
 * any other body colour, and the reference colour gives back the original.
 */
export type Hsl = readonly [number, number, number];

export function hexToHsl(hex: string): Hsl {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s * 100, l * 100];
}

export function hslToHex([h, s, l]: Hsl): string {
  const sat = s / 100;
  const light = l / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = light - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));

/** `tone` was painted for `reference`; make the same tone for `base`. */
export function relative(base: string, reference: string, tone: string): string {
  if (base.toLowerCase() === reference.toLowerCase()) return tone.toLowerCase();
  const [bh, bs, bl] = hexToHsl(base);
  const [rh, rs, rl] = hexToHsl(reference);
  const [th, ts, tl] = hexToHsl(tone);
  // A grey base, reference or tone (white, say) has no hue of its own: the tone takes the base's hue.
  const dh = rs < 1 || bs < 1 || ts < 1 ? 0 : th - rh;
  // A tone painted less saturated than its body gives up only part of that on another body, so a
  // shade of a vivid colour (gold, say) is darker, not greyer.
  const ds = ts - rs;
  return hslToHex([(bh + dh + 360) % 360, clamp(bs + (ds < 0 ? ds * 0.3 : ds)), clamp(bl + (tl - rl))]);
}

/**
 * A deep tone (an iris, a mouth line, a nostril) painted for `reference`: for
 * another base it keeps its own depth and saturation and takes only the hue.
 */
export function deep(base: string, reference: string, tone: string): string {
  if (base.toLowerCase() === reference.toLowerCase()) return tone.toLowerCase();
  const [bh, bs] = hexToHsl(base);
  const [rh, rs] = hexToHsl(reference);
  const [th, ts, tl] = hexToHsl(tone);
  const dh = rs < 1 || bs < 1 ? 0 : th - rh;
  return hslToHex([(bh + dh + 360) % 360, ts, tl]);
}

/** The same hue and saturation, lighter or darker by `dl` points of lightness. */
export function shift(hex: string, dl: number): string {
  const [h, s, l] = hexToHsl(hex);
  return hslToHex([h, s, clamp(l + dl)]);
}
