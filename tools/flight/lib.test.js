import { describe, expect, it } from 'vitest';
import { ACTS as APP_ACTS, ACT_SKY as APP_ACT_SKY, SKIES as APP_SKIES, actFor, skyFor } from '../../src/flight/sky-rule';
import { readFileSync } from 'node:fs';
import { ACTS, ACT_SKY, IPAD, NO_REACH, NUDGE, PHONE, SKIES, UsageError, actAfter, angleOf, boxProblems, dressedBox, hubProblems, parseArgs, pieceReach, screenProblems, screens, shadowReach, skyAfter, skyProblems, widest } from './lib.js';

const VP = { w: 1180, h: 820 };
const full = { x: 0, y: 0, w: 1180, h: 820 };
const ok = (box) => ({ box, hit: true });

describe('the flight check', () => {
  it('checks the four iPad and four phone sizes by default', () => {
    const o = parseArgs([]);
    expect(o.sizes).toEqual([...IPAD, ...PHONE]);
    expect(o.hubOnly).toBe(false);
    expect(parseArgs(['--hub-only']).hubOnly).toBe(true);
    expect(parseArgs(['--sizes', '390x844']).sizes).toEqual([{ w: 390, h: 844 }]);
    expect(() => parseArgs(['--sizes', 'big'])).toThrow(UsageError);
    expect(() => parseArgs(['--speed', '4'])).toThrow(UsageError);
    expect(() => parseArgs(['--what'])).toThrow(UsageError);
  });

  it('adds the bottom insets at the phone sizes that have them', () => {
    expect(screens([{ w: 393, h: 659 }, { w: 1180, h: 820 }])).toEqual([
      { w: 393, h: 659, inset: 0, finished: 6 },
      { w: 393, h: 659, inset: 34, finished: 15 },
      { w: 1180, h: 820, inset: 0, finished: 0 },
    ]);
    // Told where to begin, one more finished session for each screen.
    expect(screens([{ w: 393, h: 659 }, { w: 500, h: 500 }], 3).map((s) => s.finished)).toEqual([3, 4, 5]);
    expect(screens([{ w: 500, h: 500 }])[0].finished).toBe(0);
  });

  it('two sessions a screen play every act at the iPad sizes and at the phone sizes, and the flight in every sky, by default', () => {
    const o = parseArgs([]);
    expect(o.sessions).toBe(2);
    expect(parseArgs(['--sessions', '6', '--from', '3'])).toMatchObject({ sessions: 6, from: 3 });
    expect(() => parseArgs(['--sessions', '0'])).toThrow(UsageError);
    expect(() => parseArgs(['--from', '-1'])).toThrow(UsageError);
    const all = screens(o.sizes, o.from);
    const played = (list, what) => new Set(list.flatMap((s) => Array.from({ length: o.sessions }, (_, k) => what(s.finished + k))));
    const ipad = all.filter((s) => IPAD.some((d) => d.w === s.w && d.h === s.h));
    const phone = all.filter((s) => !ipad.includes(s));
    expect(played(ipad, actAfter).size).toBe(4);
    expect(played(phone, actAfter).size).toBe(4);
    // The flight itself in every sky.
    const flights = played(all, (n) => (actAfter(n) === 'flight' ? skyAfter(n) : null));
    for (const sky of SKIES) expect(flights).toContain(sky);
    // The stones along the foot of the screen at the lowest screens: with an inset, held upright and sideways.
    const dances = all.filter((s) => s.inset > 0 && [0, 1].some((k) => actAfter(s.finished + k) === 'moonDance'));
    expect(dances.map((s) => `${s.w}x${s.h}`)).toEqual(['393x659', '852x283']);
  });

  it("knows the skies and the acts in the app's order, and which comes after how many finished sessions", () => {
    expect(SKIES).toEqual([...APP_SKIES]);
    expect(ACTS).toEqual([...APP_ACTS]);
    expect(ACT_SKY).toEqual(APP_ACT_SKY);
    for (let n = 0; n < 24; n++) expect([actAfter(n), skyAfter(n)]).toEqual([actFor(n), skyFor(n)]);
  });

  it('a session flying another sky than the next, or a run-up showing another sky than its flight, is a problem', () => {
    const fine = [
      { act: 'moonDance', runUp: 'ringedPlanet', flight: 'ringedPlanet' },
      { act: 'flight', runUp: 'aurora', flight: 'aurora' },
      { act: 'starTracks', runUp: 'aurora', flight: 'aurora' },
    ];
    expect(skyProblems('s', fine, 3)).toEqual([]);
    expect(skyProblems('s', fine, 2).length).toBeGreaterThan(3);
    expect(skyProblems('s', [{ act: 'flight', runUp: 'aurora', flight: 'cloudCanyon' }, { act: null, runUp: null, flight: null }], 0)).toEqual([
      's session 1: the run-up showed aurora, the flight cloudCanyon',
      's session 2: flew no sky, not aurora',
      's session 2: played no act, not starTracks',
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

  it("reads how far a box's shadows reach outside it: offset, blur and spread, and no inset shadow", () => {
    expect(shadowReach('none')).toEqual(NO_REACH);
    // The hub's tile: a hard 8 px drop.
    expect(shadowReach('rgb(43, 35, 64) 0px 8px 0px 0px')).toEqual({ top: 0, right: 0, bottom: 8, left: 0 });
    // The suggested tile: the drop and rings out to 21 px.
    const ring = 'rgb(43, 35, 64) 0px 8px 0px 0px, rgb(255, 255, 255) 0px 0px 0px 6px, rgb(43, 35, 64) 0px 0px 0px 9px, rgb(255, 210, 63) 0px 0px 0px 18px, rgb(43, 35, 64) 0px 0px 0px 21px';
    expect(shadowReach(ring)).toEqual({ top: 21, right: 21, bottom: 21, left: 21 });
    expect(shadowReach('rgba(0, 0, 0, 0.5) -4px 2px 10px 1px')).toEqual({ top: 9, right: 7, bottom: 13, left: 15 });
    expect(shadowReach('rgb(43, 35, 64) 0px 0px 0px 4px inset')).toEqual(NO_REACH);
  });

  it('reads how far a piece reaches outside its box, the most of several reaches, and the turn of a transform', () => {
    // The suggestion's star on an iPad tile 340 × 283 with a 5 px edge: right -34px, top -38px, 78 px square.
    expect(pieceReach({ x: 340 - 5 + 34 - 78, y: 5 - 38, w: 78, h: 78 }, 340, 283)).toEqual({ top: 33, right: 29, bottom: 0, left: 0 });
    expect(widest({ top: 21, right: 21, bottom: 21, left: 21 }, { top: 33, right: 29, bottom: 0, left: 0 })).toEqual({ top: 33, right: 29, bottom: 21, left: 21 });
    expect(angleOf('none')).toBe(0);
    const a = (2 * Math.PI) / 180;
    expect(angleOf(`matrix(${Math.cos(a)}, ${Math.sin(a)}, ${-Math.sin(a)}, ${Math.cos(a)}, 0, 0)`)).toBeCloseTo(a, 6);
  });

  it("a tile's box as drawn takes in its reach, its turn and its growth", () => {
    const near = (got, want) => Object.entries(want).forEach(([k, v]) => expect(got[k]).toBeCloseTo(v, 6));
    near(dressedBox({ cx: 100, cy: 100, w: 100, h: 50 }), { x: 50, y: 75, w: 100, h: 50 });
    near(dressedBox({ cx: 100, cy: 100, w: 100, h: 50, reach: { top: 10, right: 0, bottom: 8, left: 0 } }), { x: 50, y: 65, w: 100, h: 68 });
    near(dressedBox({ cx: 100, cy: 100, w: 100, h: 50, grow: 1.1 }), { x: 45, y: 72.5, w: 110, h: 55 });
    const turned = dressedBox({ cx: 0, cy: 0, w: 100, h: 100, angle: Math.PI / 4 });
    expect(turned.w).toBeCloseTo(100 * Math.SQRT2, 6);
    expect(turned.x).toBeCloseTo(-50 * Math.SQRT2, 6);
  });

  it("knows how far the suggested tile grows in its nudge, as the app's stylesheet draws it", () => {
    const css = readFileSync(new URL('../../src/app/styles.css', import.meta.url), 'utf8');
    const nudge = /@keyframes nudge \{([^@]*)\}\s*\n/.exec(css)?.[1] ?? '';
    const scales = [...nudge.matchAll(/scale: ([\d.]+)/g)].map((m) => Number(m[1]));
    expect(scales.length).toBeGreaterThan(0);
    expect(Math.max(...scales)).toBe(NUDGE);
  });

  it('a hub tile, with its drop, ring, star and nudge, must be on the screen and clear of the top bar and the character, its name whole', () => {
    const avoid = { back: { x: 16, y: 12, w: 76, h: 76 }, 'name tag': { x: 106, y: 26, w: 170, h: 50 }, character: { x: 18, y: 540, w: 260, h: 260 } };
    const tile = (over) => ({ name: 'Flash frame', cx: 590, cy: 300, w: 340, h: 283, transform: 'none', shadow: 'rgb(43, 35, 64) 0px 8px 0px 0px', star: null, highlighted: false, ...over });
    expect(hubProblems('hub', { tiles: [tile()], avoid }, VP).problems).toEqual([]);
    // Clear by its own box, but its star reaches the name tag (76 px down).
    const star = { x: 267, y: -33, w: 78, h: 78 };
    expect(hubProblems('hub', { tiles: [tile({ cx: 300, cy: 230 })], avoid }, VP).problems).toEqual([]);
    expect(hubProblems('hub', { tiles: [tile({ cx: 300, cy: 230, star })], avoid }, VP).problems).toEqual([expect.stringMatching(/^hub: Flash frame \(.*\) over name tag /)]);
    // Its gold ring, and the nudge at its largest, reach further than the tile.
    const ring = 'rgb(43, 35, 64) 0px 8px 0px 0px, rgb(43, 35, 64) 0px 0px 0px 21px';
    expect(hubProblems('hub', { tiles: [tile({ cx: 300, cy: 222.5 })], avoid }, VP).problems).toEqual([]);
    expect(hubProblems('hub', { tiles: [tile({ cx: 300, cy: 222.5, shadow: ring })], avoid }, VP).problems).toHaveLength(1);
    expect(hubProblems('hub', { tiles: [tile({ cx: 300, cy: 222.5, highlighted: true })], avoid }, VP).problems).toHaveLength(1);
    // Off the screen.
    expect(hubProblems('hub', { tiles: [tile({ cx: 1100 })], avoid }, VP).problems).toEqual([expect.stringMatching(/not wholly on the screen/)]);
    // Over the character, turned, or a piece missing.
    expect(hubProblems('hub', { tiles: [tile({ cx: 400, cy: 540 - 141.5 - 8 + 1 })], avoid }, VP).problems).toEqual([expect.stringMatching(/over character/)]);
    expect(hubProblems('hub', { tiles: [tile({ cx: 400, cy: 540 - 141.5 - 8 - 1 })], avoid }, VP).problems).toEqual([]);
    expect(hubProblems('hub', { tiles: [tile({ cx: 400, cy: 540 - 141.5 - 8 - 1, transform: 'matrix(0.999391, 0.0348995, -0.0348995, 0.999391, 0, 0)' })], avoid }, VP).problems).toEqual([expect.stringMatching(/over character/)]);
    expect(hubProblems('hub', { tiles: [tile()], avoid: { ...avoid, moon: null } }, VP).problems).toEqual(['hub: no moon']);
    expect(hubProblems('hub', { tiles: [tile({ cut: true })], avoid }, VP).problems).toEqual(['hub: Flash frame: its name is cut off in its pill']);
  });
});
