import { describe, expect, it } from 'vitest';
import { COURSE_SEED, SKIES, courseFor, skyFor, wayFor } from './sky-rule';

describe('the sky', () => {
  it('there are five skies, cloud canyon first', () => {
    expect(SKIES).toEqual(['cloudCanyon', 'aurora', 'cometShower', 'ringedPlanet', 'starWhale']);
  });

  it('comes from how many sessions the profile has finished, in order, round and round', () => {
    // The first session ever (none finished before it) flies through the first sky.
    expect([0, 1, 2, 3, 4].map(skyFor)).toEqual([...SKIES]);
    expect([5, 6, 7, 8, 9].map(skyFor)).toEqual([...SKIES]);
    expect(skyFor(10)).toBe('cloudCanyon');
    expect(skyFor(1003)).toBe('ringedPlanet');
    // Five in a row are five different skies, wherever the five start.
    for (let n = 0; n < 12; n++) expect(new Set([0, 1, 2, 3, 4].map((k) => skyFor(n + k))).size).toBe(5);
  });

  it('a count that is not a whole number of sessions gives the first sky, never an error', () => {
    for (const n of [-1, -7, NaN, Infinity, -Infinity]) expect(skyFor(n)).toBe('cloudCanyon');
    expect(skyFor(2.7)).toBe('cometShower');
  });
});

describe('the way', () => {
  it("is the session's sky and its course, both from the count of finished sessions alone", () => {
    expect(wayFor(0)).toEqual({ sky: 'cloudCanyon', course: COURSE_SEED });
    expect(wayFor(6)).toEqual({ sky: 'aurora', course: courseFor(6) });
    // The sky comes round again after five; the course does not.
    expect(wayFor(5).sky).toBe(wayFor(0).sky);
    expect(wayFor(5).course).not.toBe(wayFor(0).course);
  });
});
