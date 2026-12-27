// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { CONSTELLATIONS, starsOf } from '../rewards';
import { createStarPicture, pictureBox } from './star-picture';

const start = (c = CONSTELLATIONS[0]!) => {
  const host = document.createElement('div');
  document.body.append(host);
  const snapped = vi.fn();
  return { host, snapped, count: starsOf(c).length, picture: createStarPicture(document, host, c, 'left', snapped) };
};
const scales = (host: HTMLElement) => [...host.querySelectorAll('.sky-star')].map((s) => Number(/scale\(([\d.]+)\)/.exec(s.getAttribute('transform')!)![1]));
const play = (p: { step(dt: number): void }, s: number) => {
  for (let t = 0; t < s; t += 0.05) p.step(0.05);
};

describe("an act's picture of the session's constellation", () => {
  it('begins with no star and no line; a star sent flies up and stays', () => {
    const { host, picture, count } = start();
    expect(picture.stars).toBe(count);
    expect(scales(host).every((k) => k === 0)).toBe(true);
    expect(host.querySelector('.sky-lines')?.getAttribute('opacity')).toBe('0');
    picture.send({ x: 0.5, y: 0.9 }, 2);
    play(picture, 3);
    expect(scales(host).filter((k) => k > 0)).toHaveLength(2);
    expect(picture.whole).toBe(false);
  });

  it('is whole once every star has arrived, however many too many were sent', () => {
    const { host, picture } = start();
    picture.send({ x: 0.5, y: 0.9 }, 99);
    expect(picture.whole).toBe(false);
    play(picture, 8);
    expect(picture.whole).toBe(true);
    expect(scales(host).every((k) => k > 0)).toBe(true);
  });

  it('snapping shows its lines and every star at once, and says so once only', () => {
    const { host, picture, snapped } = start();
    picture.send({ x: 0.5, y: 0.9 }, 1);
    picture.snap();
    picture.snap();
    play(picture, 1);
    expect(snapped).toHaveBeenCalledTimes(1);
    expect(picture.whole).toBe(true);
    expect(scales(host).every((k) => k > 0)).toBe(true);
    expect(host.querySelector('.sky-lines')?.getAttribute('opacity')).toBe('1');
  });

  it('moves with the view when the iPad is turned, so it is never left off the screen', () => {
    const host = document.createElement('div');
    let size = [1180, 820];
    Object.defineProperty(host, 'clientWidth', { get: () => size[0] });
    Object.defineProperty(host, 'clientHeight', { get: () => size[1] });
    const picture = createStarPicture(document, host, CONSTELLATIONS[0]!, 'right', () => undefined);
    const el = host.querySelector<HTMLElement>('.act-picture')!;
    const right = () => parseFloat(el.style.left) + parseFloat(el.style.width);
    expect(right()).toBeGreaterThan(820);
    size = [820, 1180];
    picture.step(0.05);
    expect(right()).toBeLessThanOrEqual(820);
    expect(parseFloat(el.style.width)).toBeCloseTo(pictureBox('right', 820, 1180).size, 1);
  });

  it('the right is the left turned round, and a box of its own is kept', () => {
    const l = pictureBox('left', 1000, 700);
    const r = pictureBox('right', 1000, 700);
    expect(r).toEqual({ ...l, x: 1000 - l.x - l.size });
    expect(pictureBox(() => ({ x: 5, y: 6, size: 70 }), 1000, 700)).toEqual({ x: 5, y: 6, size: 70 });
  });
});
