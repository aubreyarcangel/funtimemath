/**
 * Test support: a screen of a given size behind `window.matchMedia`, which a test can turn. Not used by the app.
 *
 * It answers the queries the app reads: phone.css's upright query and the 700 px line (arrangement.ts), and
 * anything else as not matching (so prefers-reduced-motion is off). Each list it gives keeps its listeners, and
 * `turn` fires `change` on every list whose answer it changed, as a browser does when a phone is turned.
 */
import { PHONE_UPRIGHT, TALL_ENOUGH } from './arrangement';

export interface FakeScreen {
  /** The screen becomes `width` by `height`; lists whose answer changed get a `change` event. */
  turn(width: number, height: number): void;
  /** How many `change` listeners are attached now, over every list. */
  listeners(): number;
  /** Puts back the window's own matchMedia. */
  restore(): void;
}

export function fakeScreen(win: Window, width: number, height: number): FakeScreen {
  const original = Object.getOwnPropertyDescriptor(win, 'matchMedia');
  let size = { width, height };
  const answer = (query: string) => {
    if (query === PHONE_UPRIGHT) return size.height > size.width && size.width <= 600;
    if (query === TALL_ENOUGH) return size.height >= 700;
    return false;
  };
  const lists: { query: string; matches: boolean; listeners: Set<(e: Event) => void> }[] = [];
  win.matchMedia = ((query: string) => {
    const entry = { query, matches: answer(query), listeners: new Set<(e: Event) => void>() };
    lists.push(entry);
    return {
      media: query,
      get matches() {
        return answer(query);
      },
      onchange: null,
      addEventListener: (type: string, fn: (e: Event) => void) => void (type === 'change' && entry.listeners.add(fn)),
      removeEventListener: (type: string, fn: (e: Event) => void) => void (type === 'change' && entry.listeners.delete(fn)),
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    } as unknown as MediaQueryList;
  }) as typeof win.matchMedia;
  return {
    turn(w, h) {
      size = { width: w, height: h };
      for (const l of lists) {
        const now = answer(l.query);
        if (now === l.matches) continue;
        l.matches = now;
        for (const fn of [...l.listeners]) fn(new Event('change'));
      }
    },
    listeners: () => lists.reduce((n, l) => n + l.listeners.size, 0),
    restore: () => {
      if (original) Object.defineProperty(win, 'matchMedia', original);
      else delete (win as { matchMedia?: unknown }).matchMedia;
    },
  };
}
