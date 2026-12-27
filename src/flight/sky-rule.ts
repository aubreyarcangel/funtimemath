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
 * What the Sky Tiger does at the end of a session, in the order a profile meets them (Interpretation 79): the flight,
 * then Star tracks (a dot to dot), Cloud pounce (stars hiding in clouds) and Moon dance (a dance to make up).
 */
export const ACTS = ['flight', 'starTracks', 'cloudPounce', 'moonDance'] as const;
export type ActName = (typeof ACTS)[number];

/** The acts that are not the flight each have a sky of their own; the flight goes through all five in turn. */
export const ACT_SKY: Readonly<Record<Exclude<ActName, 'flight'>, SkyName>> = {
  starTracks: 'aurora',
  cloudPounce: 'cloudCanyon',
  moonDance: 'ringedPlanet',
};

const whole = (n: number) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

/**
 * What a session ends with, from how many sessions the profile had finished before it: in order, round and round, so
 * two sessions in a row never end the same way. It takes nothing else, so it never depends on the score, first tries
 * or speed (ADR 0008, ADR 0012): no act is rarer than another, and none is a prize.
 */
export function actFor(sessionsFinished: number): ActName {
  return ACTS[whole(sessionsFinished) % ACTS.length]!;
}

/**
 * The sky of a session, from the same count and nothing else: an act's own, and for the flight the next of the five
 * in order each time it comes round, so no sky is rarer than another. A count that is not a whole number of sessions
 * gives the first sky.
 */
export function skyFor(sessionsFinished: number): SkyName {
  const act = actFor(sessionsFinished);
  if (act !== 'flight') return ACT_SKY[act];
  return SKIES[Math.floor(whole(sessionsFinished) / ACTS.length) % SKIES.length]!;
}

/** The seed of the first course: the one a profile's first flight flies (rules.ts lays a course out from its seed). */
export const COURSE_SEED = 2024;

/**
 * The course of a session's flight, from how many sessions the profile had finished before it, as its sky: a new course
 * every session, with as many stars, rings, clouds and hoops as any other, laid out differently. It takes nothing else,
 * so it never depends on the score, first tries or speed, and no course is rarer or better than another.
 */
export function courseFor(sessionsFinished: number): number {
  return COURSE_SEED + whole(sessionsFinished);
}

/** The way a session's end goes: what the tiger does, in which sky, and the course of its run-up and flight. */
export interface FlightWay {
  readonly act: ActName;
  readonly sky: SkyName;
  readonly course: number;
}

/** The way of a session's flight, and its play break's run-up, from how many sessions the profile had finished before it. */
export function wayFor(sessionsFinished: number): FlightWay {
  return { act: actFor(sessionsFinished), sky: skyFor(sessionsFinished), course: courseFor(sessionsFinished) };
}
