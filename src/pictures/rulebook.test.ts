// @vitest-environment happy-dom
/**
 * Rules of docs/teaching/rules.md about how a picture is drawn, held by tests of their own
 * (the coverage map is in docs/fidelity/README.md, section 12).
 */
import { describe, expect, it } from 'vitest';
import { layoutCompare, renderCompare } from './compare';
import { drawStep, type MathItem } from './bond';
import { layoutFramesTo100 } from './frames-to-100';
import { renderFramesTo100 } from './frames-to-100-render';
import { layoutFrame } from './layout';
import { renderFrames } from './render';
import { layoutTensAndOnes } from './make-ten';
import { renderTensAndOnes } from './tens-and-ones-render';

describe('counters are circles (R130, R42): the point is number, so no shapes and no pictures', () => {
  const pictures: [string, SVGSVGElement][] = [
    ['five frame', renderFrames(document, layoutFrame('five-frame', 4, 1), { counters: 'shown' })],
    ['ten frame', renderFrames(document, layoutFrame('ten-frame', 7, 2), { counters: 'shown' })],
    ['two ten frames', renderFrames(document, layoutFrame('two-ten-frames', 14, 3), { counters: 'shown' })],
    ['tens and ones', renderTensAndOnes(document, layoutTensAndOnes(65, 5), { counters: 'shown' })],
    ['ten ten frames', renderFramesTo100(document, layoutFramesTo100(84), { counters: 'shown' })],
    ['comparing, asked', renderCompare(document, layoutCompare('ten-frame', 4, 7), { matched: false })],
    ['comparing, matched', renderCompare(document, layoutCompare('two-ten-frames', 15, 12), { matched: true })],
  ];
  for (const [name, svg] of pictures) {
    it(`${name}: every counter is a circle`, () => {
      const counters = [...svg.querySelectorAll('[data-cell]')];
      expect(counters.length).toBeGreaterThan(0);
      for (const c of counters) expect(c.tagName.toLowerCase(), c.outerHTML).toBe('circle');
      expect(svg.querySelectorAll('image, foreignObject, use, polygon, path')).toHaveLength(0);
    });
  }
});

describe('a written step is one horizontal line (R149, R57)', () => {
  const steps: MathItem[][] = [
    [8, '+', 2, '=', 10],
    [10, '+', 4, '=', 14],
    [25, '−', 5, '=', 20],
    [5, '+', 5, '=', 10],
    [14, '−', 'box', '=', 8],
  ];
  for (const items of steps) {
    it(`${items.join(' ')}: every sign and number on one baseline, left to right`, () => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      drawStep(document, g, items, 20, 100, 40);
      const texts = [...g.querySelectorAll('text')];
      expect(texts.length).toBe(items.filter((i) => i !== 'box').length);
      expect(new Set(texts.map((t) => t.getAttribute('y'))).size).toBe(1);
      const xs = texts.map((t) => Number(t.getAttribute('x')));
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
      expect(new Set(xs).size).toBe(xs.length);
    });
  }
});
