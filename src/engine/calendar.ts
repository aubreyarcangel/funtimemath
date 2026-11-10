/**
 * Calendar days, local to the device.
 *
 * The clock is injected as epoch milliseconds (`now`). A day number counts
 * whole local calendar days, so 23:59 and 00:01 the next morning are one day
 * apart, and daylight-saving changes never shift a day.
 */
const MS_PER_DAY = 86_400_000;

/** Local calendar day of an instant, as an integer day number. */
export function dayNumber(nowMs: number): number {
  const d = new Date(nowMs);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / MS_PER_DAY);
}

/** A day number as an ISO calendar date (YYYY-MM-DD), for the adult view. */
export function dayToIsoDate(day: number): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}
