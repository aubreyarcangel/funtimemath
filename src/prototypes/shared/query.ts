/**
 * A prototype's settings live in the page's address query, so a reload or a shared link reopens the same
 * screen. Nothing is stored anywhere else.
 */

/** Anything with `get`, such as URLSearchParams. */
export interface Choices {
  get(key: string): string | null;
}

/** The value of `key` if it is one of `allowed` (compared as text), else `fallback`. */
export function choice<T extends string | number>(query: Choices, key: string, allowed: readonly T[], fallback: T): T {
  const raw = query.get(key);
  return allowed.find((a) => String(a) === raw) ?? fallback;
}

/** The page's current query. */
export function currentQuery(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

/** Rewrite the page's query in place, without a new history entry. */
export function writeQuery(values: Record<string, string>): void {
  const url = new URL(window.location.href);
  url.search = new URLSearchParams(values).toString();
  history.replaceState(null, '', url);
}
