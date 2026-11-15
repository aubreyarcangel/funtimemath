/**
 * Test support: a screen of a given size behind `window.matchMedia`, which a test can turn. Not used by the app.
 *
 * It evaluates the query it is given, as a browser would at that size: features joined by `and`, each one of
 * `min-height`, `max-width` (in px) or `orientation` (portrait when the height is at least the width, as CSS
 * says). Anything else throws, so a test never reads an answer the fake made up. Each list it gives keeps its
 * listeners, and `turn` fires `change` on every list whose answer it changed, as a browser does when a phone
 * is turned.
 */

/** Whether a media query of `min-height`, `max-width` and `orientation` features matches a screen of this size. */
export function evaluateQuery(query: string, width: number, height: number): boolean {
  return query.split(/\s+and\s+/).every((part) => {
    const m = /^\(\s*([a-z-]+)\s*:\s*([^)]+?)\s*\)$/.exec(part.trim());
    if (!m) throw new Error(`fakeScreen cannot read "${part}" in "${query}"`);
    const [, feature, value] = m as unknown as [string, string, string];
    const px = () => {
      const n = /^(\d+(?:\.\d+)?)px$/.exec(value);
      if (!n) throw new Error(`fakeScreen cannot read the length "${value}" in "${query}"`);
      return Number(n[1]);
    };
    if (feature === 'min-height') return height >= px();
    if (feature === 'max-width') return width <= px();
    if (feature === 'orientation' && (value === 'portrait' || value === 'landscape')) return (height >= width) === (value === 'portrait');
    throw new Error(`fakeScreen cannot read "${part}" in "${query}"`);
  });
}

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
  const answer = (query: string) => evaluateQuery(query, size.width, size.height);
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
