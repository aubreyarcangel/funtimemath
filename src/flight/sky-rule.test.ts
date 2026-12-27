import { describe, expect, it } from 'vitest';
import { ACTS, ACT_SKY, COURSE_SEED, SKIES, actFor, courseFor, skyFor, wayFor } from './sky-rule';

describe('the sky', () => {
  it('there are five skies, cloud canyon first', () => {
    expect(SKIES).toEqual(['cloudCanyon', 'aurora', 'cometShower', 'ringedPlanet', 'starWhale']);
  });

  it('the flight goes through all five in order, one each time it comes round; every other act keeps its own', () => {
    expect([0, 4, 8, 12, 16].map(skyFor)).toEqual([...SKIES]);
    expect(skyFor(20)).toBe('cloudCanyon');
    for (let n = 0; n < 40; n++) {
      const act = actFor(n);
      if (act !== 'flight') expect(skyFor(n)).toBe(ACT_SKY[act]);
    }
  });

  it('a count that is not a whole number of sessions gives the first sky, never an error', () => {
    for (const n of [-1, -7, NaN, Infinity, -Infinity]) expect(skyFor(n)).toBe('cloudCanyon');
    expect(skyFor(4.7)).toBe('aurora');
  });
});

describe('what the tiger does', () => {
  it('takes turns, the flight first, so two sessions in a row are never the same', () => {
    expect([0, 1, 2, 3, 4, 5].map(actFor)).toEqual(['flight', 'starTracks', 'cloudPounce', 'moonDance', 'flight', 'starTracks']);
    for (let n = 0; n < 12; n++) expect(new Set([0, 1, 2, 3].map((k) => actFor(n + k))).size).toBe(ACTS.length);
  });

  it('a count that is not a whole number of sessions gives the flight, never an error', () => {
    for (const n of [-1, -7, NaN, Infinity, -Infinity]) expect(actFor(n)).toBe('flight');
    expect(actFor(2.7)).toBe('cloudPounce');
  });
});

describe('the way', () => {
  it("is the session's act, sky and course, all from the count of finished sessions alone", () => {
    expect(wayFor(0)).toEqual({ act: 'flight', sky: 'cloudCanyon', course: COURSE_SEED });
    expect(wayFor(6)).toEqual({ act: 'cloudPounce', sky: 'cloudCanyon', course: courseFor(6) });
    // The flight's sky comes round again after its five; the course does not.
    expect(wayFor(20).sky).toBe(wayFor(0).sky);
    expect(wayFor(20).course).not.toBe(wayFor(0).course);
  });
});
