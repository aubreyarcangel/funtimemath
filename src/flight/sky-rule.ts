/**
 * Which sky a flight goes through (issue #116), as plain logic. Kept apart from the rules of the flight
 * (rules.ts) so the app can ask it without loading them: it is the one thing api.ts takes in that is not a type.
 *
 * The five skies, in the order a profile meets them. Only what is around the tiger changes from one to the next:
 * the timeline, the course and the landing are the same in all of them (rules.ts takes no sky).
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
