import { describe, expect, it } from 'vitest';
import { SKIES as APP_SKIES, skyFor } from '../../src/flight/sky-rule';
import { IPAD, PHONE, SKIES, UsageError, boxProblems, parseArgs, screenProblems, screens, skyAfter, skyProblems } from './lib.js';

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
      { w: 393, h: 659, inset: 0, finished: 0 },
      { w: 393, h: 659, inset: 34, finished: 1 },
      { w: 1180, h: 820, inset: 0, finished: 2 },
    ]);
  });

  it('two sessions a screen fly every sky at the iPad sizes and every sky at the phone sizes, by default', () => {
    const o = parseArgs([]);
    expect(o.sessions).toBe(2);
    expect(parseArgs(['--sessions', '6', '--from', '3'])).toMatchObject({ sessions: 6, from: 3 });
    expect(() => parseArgs(['--sessions', '0'])).toThrow(UsageError);
    expect(() => parseArgs(['--from', '-1'])).toThrow(UsageError);
    const all = screens(o.sizes, o.from);
    const flown = (list) => new Set(list.flatMap((s) => Array.from({ length: o.sessions }, (_, k) => skyAfter(s.finished + k))));
    const ipad = all.filter((s) => IPAD.some((d) => d.w === s.w && d.h === s.h));
    const phone = all.filter((s) => !ipad.includes(s));
    expect(flown(ipad).size).toBe(5);
    expect(flown(phone).size).toBe(5);
  });

  it("knows the skies in the app's order, and which comes after how many finished sessions", () => {
    expect(SKIES).toEqual([...APP_SKIES]);
    for (let n = 0; n < 12; n++) expect(skyAfter(n)).toBe(skyFor(n));
  });

  it('a session flying another sky than the next, or a run-up showing another sky than its flight, is a problem', () => {
    const fine = [
      { runUp: 'ringedPlanet', flight: 'ringedPlanet' },
      { runUp: 'starWhale', flight: 'starWhale' },
      { runUp: 'cloudCanyon', flight: 'cloudCanyon' },
    ];
    expect(skyProblems('s', fine, 3)).toEqual([]);
    expect(skyProblems('s', fine, 2)).toHaveLength(3);
    expect(skyProblems('s', [{ runUp: 'aurora', flight: 'cloudCanyon' }, { runUp: null, flight: null }], 0)).toEqual([
      's session 1: the run-up showed aurora, the flight cloudCanyon',
      's session 2: flew no sky, not aurora',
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

  it('a piece must stand wholly on the screen, inside its margin, and clear of the controls', () => {
    const home = { x: 16, y: 12, w: 76, h: 76 };
    expect(boxProblems('s', { sky: { x: 100, y: 100, w: 200, h: 200 } }, VP, { home })).toEqual([]);
    expect(boxProblems('s', { sky: { x: 50, y: 50, w: 200, h: 200 } }, VP, { home })).toEqual(['s: sky (200×200 @50,50) over home (76×76 @16,12)']);
    expect(boxProblems('s', { sky: { x: 1000, y: 100, w: 200, h: 200 } }, VP)).toEqual(['s: sky not wholly on the screen (200×200 @1000,100)']);
    expect(boxProblems('s', { tiger: { x: 5, y: 100, w: 200, h: 200 } }, VP, {}, 8)).toEqual(['s: tiger not wholly on the screen with 8 px to spare (200×200 @5,100)']);
    expect(boxProblems('s', { tiger: null }, VP)).toEqual(['s: no tiger']);
  });
});
