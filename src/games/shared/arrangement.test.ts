// @vitest-environment happy-dom
// The arrangement each picture is drawn in, chosen in one place from the screen alone (owner decisions 3 and 4
// of issue #102; arrangement.ts), and the watch that tells the app when a turned phone changes it.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { arrangementFor, panelAttrs, UPRIGHT_RULE, watchArrangement, type ArrangedPicture } from './arrangement';
import { evaluateQuery, fakeScreen, type FakeScreen } from './screen-test-support';

const PICTURES = Object.keys(UPRIGHT_RULE) as ArrangedPicture[];
const STACKED: readonly ArrangedPicture[] = ['two-ten-frames', 'frames-to-100', 'split', 'make-ten', 'five-and-five', 'take-across-ten', 'tens-and-ones', 'ten-pair', 'places'];

describe('the arrangement a picture is drawn in', () => {
  let screen: FakeScreen | null = null;
  afterEach(() => {
    screen?.restore();
    screen = null;
  });
  const at = (w: number, h: number) => {
    screen?.restore();
    screen = fakeScreen(window, w, h);
    return Object.fromEntries(PICTURES.map((p) => [p, arrangementFor(document, p)]));
  };

  it('every picture is one the rule names', () => {
    expect([...PICTURES].sort()).toEqual([...STACKED, 'one-frame', 'within-100-placed'].sort());
  });

  it('with no matchMedia (the tests, the walk), every picture is wide', () => {
    const original = window.matchMedia;
    (window as { matchMedia?: unknown }).matchMedia = undefined;
    try {
      for (const p of PICTURES) expect(arrangementFor(document, p), p).toBe('wide');
    } finally {
      window.matchMedia = original;
    }
  });

  it('on the iPad, either way up, and on a phone held sideways, every picture is wide', () => {
    for (const [w, h] of [[1180, 820], [1024, 768], [820, 1180], [744, 1133], [852, 393], [852, 283]] as const) {
      for (const [p, a] of Object.entries(at(w, h))) expect(a, `${p} at ${w}×${h}`).toBe('wide');
    }
  });

  it('on a phone held upright: the wide pictures stacked, one frame never; within 100 with a second place stacked from 700 px tall, in rows below', () => {
    for (const [w, h] of [[393, 659], [393, 852], [375, 553]] as const) {
      const got = at(w, h);
      for (const p of STACKED) expect(got[p], `${p} at ${w}×${h}`).toBe('stacked');
      expect(got['one-frame']).toBe('wide');
      expect(got['within-100-placed'], `${w}×${h}`).toBe(h >= 700 ? 'stacked' : 'rows');
    }
    expect(at(393, 699)['within-100-placed']).toBe('rows');
    expect(at(393, 700)['within-100-placed']).toBe('stacked');
    // Upright from a square screen on (CSS: portrait is a height at least the width), up to 600 px wide.
    expect(at(400, 400)['two-ten-frames']).toBe('stacked');
    expect(at(400, 399)['two-ten-frames']).toBe('wide');
    expect(at(600, 700)['two-ten-frames']).toBe('stacked');
    expect(at(601, 700)['two-ten-frames']).toBe('wide');
  });

  it('the panel: its class alone when wide; stacked (and rows) with the drawing’s proportions otherwise', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 516 1268');
    expect(panelAttrs('picture take-across-ten', svg, 'wide')).toEqual({ class: 'picture take-across-ten' });
    expect(panelAttrs('picture take-across-ten', svg, 'stacked')).toEqual({ class: 'picture take-across-ten stacked', style: '--r: 0.4069' });
    expect(panelAttrs('picture shift-ten', svg, 'rows')).toEqual({ class: 'picture shift-ten stacked rows', style: '--r: 0.4069' });
  });
});

describe('watching for a turned phone', () => {
  let screen: FakeScreen | null = null;
  afterEach(() => {
    screen?.restore();
    screen = null;
  });

  it('calls back when the screen crosses the upright line or the 700 px line, and only then; stops when told', () => {
    screen = fakeScreen(window, 393, 659);
    const changed = vi.fn();
    const stop = watchArrangement(document, changed);
    screen.turn(852, 393);
    expect(changed).toHaveBeenCalledTimes(1);
    screen.turn(852, 283);
    expect(changed).toHaveBeenCalledTimes(1);
    screen.turn(393, 659);
    expect(changed).toHaveBeenCalledTimes(2);
    // Upright, from Safari to the Home Screen: 700 px crossed, rows become stacked.
    screen.turn(393, 852);
    expect(changed).toHaveBeenCalledTimes(3);
    stop();
    expect(screen.listeners()).toBe(0);
    screen.turn(852, 393);
    expect(changed).toHaveBeenCalledTimes(3);
  });

  it('watches nothing, and never throws, where matchMedia or a list’s change event is missing', () => {
    const original = window.matchMedia;
    try {
      (window as { matchMedia?: unknown }).matchMedia = undefined;
      expect(() => watchArrangement(document, () => {})()).not.toThrow();
      window.matchMedia = ((q: string) => ({ matches: false, media: q })) as unknown as typeof window.matchMedia;
      expect(() => watchArrangement(document, () => {})()).not.toThrow();
    } finally {
      window.matchMedia = original;
    }
  });
});

describe('the fake screen the tests turn', () => {
  it('evaluates the query it is given, and throws on one it cannot read', () => {
    expect(evaluateQuery('(min-height: 700px)', 393, 700)).toBe(true);
    expect(evaluateQuery('(min-height: 700px)', 393, 699)).toBe(false);
    expect(evaluateQuery('(min-height: 701px)', 393, 700)).toBe(false);
    expect(evaluateQuery('(orientation: portrait) and (max-width: 600px)', 393, 393)).toBe(true);
    expect(evaluateQuery('(orientation: landscape)', 393, 393)).toBe(false);
    expect(evaluateQuery('(orientation: portrait) and (max-width: 392px)', 393, 659)).toBe(false);
    for (const q of ['(prefers-reduced-motion: reduce)', '(min-width: 600px)', '(min-height: 44em)', 'screen and (min-height: 700px)', '(orientation: sideways)']) {
      expect(() => evaluateQuery(q, 393, 659), q).toThrow(/fakeScreen cannot read/);
    }
  });
});
