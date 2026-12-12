// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { CONSTELLATIONS, linesOf, starsOf } from '../rewards';
import { LINES_S, SNAP_S, constellationMarkup, createGlideShow, flash, glideBox, linesProgress, skyGrid, skyShapeMarkup, starProgress } from './my-sky';

describe('the glide: the stars fly out of the tiger and snap into the picture', () => {
  it('every star starts at the tiger, leaves after the one before, and is in its place before the lines draw in', () => {
    const n = 12;
    expect(starProgress(0, n).every((p) => p === 0)).toBe(true);
    for (let s = 0; s < 3; s += 0.05) {
      const p = starProgress(s, n);
      for (let i = 1; i < n; i++) expect(p[i]!).toBeLessThanOrEqual(p[i - 1]!);
    }
    // One after another: the last is still on its way when the first has nearly arrived.
    const mid = starProgress(0.8, n);
    expect(mid[n - 1]!).toBeLessThan(mid[0]! - 0.3);
    expect(starProgress(LINES_S[0], n).every((p) => p === 1)).toBe(true);
    expect(linesProgress(LINES_S[0])).toBe(0);
    expect(linesProgress(SNAP_S)).toBe(1);
    expect(flash(SNAP_S - 0.01)).toBe(0);
    expect(flash(SNAP_S)).toBe(1);
    expect(flash(SNAP_S + 1)).toBe(0);
  });

  it('is whole well inside the 6 seconds of the landing', () => {
    expect(SNAP_S).toBeLessThan(4);
  });

  it('stands in the sky under the top bar, inside the view and clear of where the tiger lands, at every size of the iPad and the phone', () => {
    for (const [w, h] of [[1180, 820], [1024, 768], [820, 1180], [744, 1133], [393, 659], [393, 852], [852, 393], [852, 283], [390, 844]] as const) {
      const b = glideBox(w, h);
      expect(b.x, `${w}×${h}`).toBeGreaterThanOrEqual(0);
      expect(b.x + b.size).toBeLessThanOrEqual(w);
      expect(b.y).toBeGreaterThanOrEqual(Math.min(w, h) < 600 ? 60 : 92);
      // Clear of the tiger landing by the nest, in the middle of the view from a quarter of its height down.
      if (w > h) expect(b.x + b.size).toBeLessThanOrEqual(w * 0.31);
      else expect(b.y + b.size).toBeLessThanOrEqual(h * 0.25);
      expect(b.size, `${w}×${h}`).toBeGreaterThanOrEqual(Math.min(w, h) * 0.18);
    }
  });

  it('draws into the view, says it once when whole, and shows no number', () => {
    const host = document.createElement('div');
    let said = 0;
    const frame = createGlideShow(document, host, CONSTELLATIONS[0]!, { x: 0.5, y: 0.7 }, () => said++);
    const svg = host.querySelector('svg.flight-constellation')!;
    expect(svg.querySelectorAll('.sky-star')).toHaveLength(starsOf(CONSTELLATIONS[0]!).length);
    for (let s = 0; s < SNAP_S; s += 0.1) frame(s);
    expect(said).toBe(0);
    frame(LINES_S[0]);
    expect(svg.querySelector('.sky-gem')!.getAttribute('opacity')).toBe('0');
    frame(SNAP_S);
    expect(svg.querySelector('.sky-gem')!.getAttribute('opacity')).toBe('1');
    for (let s = SNAP_S; s < 6; s += 0.1) frame(s);
    expect(said).toBe(1);
    expect(svg.textContent).toBe('');
  });
});

describe("My sky's grid", () => {
  it('always fits: as many cells as shapes, and the largest square cell the field allows', () => {
    for (const [w, h] of [[1100, 640], [780, 900], [360, 600], [700, 230]] as const) {
      for (let n = 1; n <= 30; n++) {
        const { cols, rows } = skyGrid(n, w, h);
        expect(cols * rows).toBeGreaterThanOrEqual(n);
        const cell = Math.min(w / cols, h / rows);
        for (let c = 1; c <= n; c++) expect(Math.min(w / c, h / Math.ceil(n / c))).toBeLessThanOrEqual(cell + 0.01);
      }
    }
    expect(skyGrid(0, 100, 100)).toEqual({ cols: 1, rows: 1 });
  });

  it('keeps every star and connecting line, with unambiguous paint references across a full sky', () => {
    const field = document.createElement('div');
    field.innerHTML = CONSTELLATIONS.map(constellationMarkup).join('');
    const ids = [...field.querySelectorAll('[id]')].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    CONSTELLATIONS.forEach((c, i) => {
      const picture = field.children[i]!;
      expect(picture.querySelectorAll('.sky-star')).toHaveLength(starsOf(c).length);
      expect(picture.querySelectorAll('.sky-lines line')).toHaveLength(linesOf(c).length);
      expect(picture.querySelector('.sky-gem')).not.toBeNull();
    });
  });

  it('a shape earned once shows no star; one earned again shows exactly one, never a row or a number', () => {
    const c = CONSTELLATIONS[1]!;
    const stars = (markup: string) => markup.match(/<i\b/g)?.length ?? 0;
    expect(stars(skyShapeMarkup(c, { id: c.id, again: false, newest: false }))).toBe(0);
    expect(stars(skyShapeMarkup(c, { id: c.id, again: true, newest: true }))).toBe(1);
    expect(skyShapeMarkup(c, { id: c.id, again: true, newest: false }).replace(/<[^>]*>/g, '')).toBe('');
    for (const k of CONSTELLATIONS) expect(constellationMarkup(k).replace(/<[^>]*>/g, '')).toBe('');
  });
});
