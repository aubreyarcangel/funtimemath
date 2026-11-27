/**
 * Which sky a flight goes through (issue #116), and which course it flies, as plain logic. Kept apart from the rules
 * of the flight (rules.ts) so the app can ask it without loading them: it is the one thing api.ts takes in that is
 * not a type.
 *
 * The five skies, in the order a profile meets them. The timeline, the length and the landing are the same in all of
 * them (rules.ts takes no sky); the course changes every session, whatever the sky.
 */
export const SKIES = ['cloudCanyon', 'aurora', 'cometShower', 'ringedPlanet', 'starWhale'] as const;
export type SkyName = (typeof SKIES)[number];

/**
 * The sky of a session's flight, from how many sessions the profile had finished before it: in order, round and
 * round. It takes nothing else, so it never depends on the score, first tries or speed (ADR 0008, ADR 0012): no
 * sky is rarer than another. A count that is not a whole number of sessions gives the first sky.
 */
export function skyFor(sessionsFinished: number): SkyName {
  const n = Number.isFinite(sessionsFinished) && sessionsFinished > 0 ? Math.floor(sessionsFinished) : 0;
  return SKIES[n % SKIES.length]!;
}

/** The seed of the first course: the one a profile's first flight flies (rules.ts lays a course out from its seed). */
export const COURSE_SEED = 2024;

/**
 * The course of a session's flight, from how many sessions the profile had finished before it, as its sky: a new course
 * every session, with as many stars, rings, clouds and hoops as any other, laid out differently. It takes nothing else,
 * so it never depends on the score, first tries or speed, and no course is rarer or better than another.
 */
export function courseFor(sessionsFinished: number): number {
  const n = Number.isFinite(sessionsFinished) && sessionsFinished > 0 ? Math.floor(sessionsFinished) : 0;
  return COURSE_SEED + n;
}

/** The way a session's flight goes: its sky and its course. */
export interface FlightWay {
  readonly sky: SkyName;
  readonly course: number;
}

/** The way of a session's flight, and its play break's run-up, from how many sessions the profile had finished before it. */
export function wayFor(sessionsFinished: number): FlightWay {
  return { sky: skyFor(sessionsFinished), course: courseFor(sessionsFinished) };
}
