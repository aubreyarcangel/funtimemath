import { describe, expect, it } from 'vitest';
import { IPAD, PHONE, UsageError, parseArgs, screenProblems, screens } from './lib.js';

const VP = { w: 1180, h: 820 };
const full = { x: 0, y: 0, w: 1180, h: 820 };
const ok = (box) => ({ box, hit: true });

describe('the flight check', () => {
  it('checks the four iPad and four phone sizes by default, at 4 times the speed', () => {
    const o = parseArgs([]);
    expect(o.sizes).toEqual([...IPAD, ...PHONE]);
    expect(o.speed).toBe(4);
    expect(parseArgs(['--sizes', '390x844', '--speed', '1']).sizes).toEqual([{ w: 390, h: 844 }]);
    expect(() => parseArgs(['--sizes', 'big'])).toThrow(UsageError);
    expect(() => parseArgs(['--speed', '0'])).toThrow(UsageError);
    expect(() => parseArgs(['--what'])).toThrow(UsageError);
  });

  it('adds the bottom insets at the phone sizes that have them', () => {
    expect(screens([{ w: 393, h: 659 }, { w: 1180, h: 820 }])).toEqual([
      { w: 393, h: 659, inset: 0 },
      { w: 393, h: 659, inset: 34 },
      { w: 1180, h: 820, inset: 0 },
    ]);
  });

  it('a 3D view that fills the screen, and controls on it and uncovered, is no problem', () => {
    expect(screenProblems('run-up', { view: full, controls: { home: ok({ x: 16, y: 12, w: 76, h: 76 }) } }, VP)).toEqual([]);
  });

  it('a view short of the screen, a control off it or covered, or one missing, is a problem', () => {
    const p = screenProblems(
      'flight',
      {
        view: { x: 0, y: 80, w: 1180, h: 740 },
        controls: { home: ok({ x: -10, y: 12, w: 76, h: 76 }), button: { box: { x: 900, y: 700, w: 200, h: 88 }, hit: false }, bar: null },
      },
      VP,
    );
    expect(p).toEqual([
      'flight: the 3D view does not fill the screen (1180×740 @0,80 on 1180×820)',
      'flight: home off the screen (76×76 @-10,12)',
      'flight: button covered at its centre',
      'flight: no bar',
    ]);
    expect(screenProblems('x', { view: null, controls: {} }, VP)).toEqual(['x: no 3D view on the screen']);
  });
});
