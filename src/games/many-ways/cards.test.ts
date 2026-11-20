// @vitest-environment happy-dom
/**
 * Nothing on Many ways' stage moves between the states of a question (docs/app/67), held against the real
 * stylesheets (styles.css and phone.css) as the real app draws each state.
 *
 * happy-dom neither re-reads media queries nor lays anything out, so the cascade is checked here, as Match
 * maker's lanes test does: every rule of both stylesheets, inside any media query, is matched with `matches()`
 * against the live elements in each state (a media query taken as possibly true, `:active`, `:hover` and
 * `:focus` as possibly on).
 * - The frame's panel, its drawing, the row of cards and the stage: the same rules land on them in every state.
 * - Each card: a declaration of a property that sizes or places it (anything but its look: opacity, shadow,
 *   colours, the pointer) that lands in one state and not in every one must be beaten in the cascade by one that
 *   lands in every state, outside any media query or in the same one. So a card answering (a pad key, `.num-btn`),
 *   matched, faded or still keeps one size and place.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mountApp, passCounters } from '../../app/test-support';
import { buildQuestion, createChildState, createMemoryStorage, serialize, type Fact } from '../../engine';
import { cssRules, declarationsOf, selectorsOf, questionStep } from '../../test-support';

const here = dirname(fileURLToPath(import.meta.url));
const SHEETS = ['../../app/styles.css', '../../app/phone.css'].map((p) => readFileSync(resolve(here, p), 'utf8'));

interface Decl { prop: string; value: string; important: boolean; selector: string; media: string; order: number; spec: number; dynamic: boolean }

/** Selector specificity as one comparable number (ids, then classes, then types); :where() counts nothing. */
function specificity(sel: string): number {
  let s = sel;
  let total = 0;
  for (;;) {
    const m = /:(not|is|has|where)\(/.exec(s);
    if (!m) break;
    let depth = 1;
    let j = m.index + m[0].length;
    while (depth > 0 && j < s.length) {
      if (s[j] === '(') depth++;
      else if (s[j] === ')') depth--;
      j++;
    }
    if (m[1] !== 'where') total += Math.max(...selectorsOf(s.slice(m.index + m[0].length, j - 1)).map(specificity));
    s = s.slice(0, m.index) + ' ' + s.slice(j);
  }
  s = s.replace(/\[[^\]]*\]/g, () => ((total += 1_000), ' '));
  s = s.replace(/::[\w-]+/g, () => ((total += 1), ' '));
  s = s.replace(/#[\w-]+/g, () => ((total += 1_000_000), ' '));
  s = s.replace(/[.:][\w-]+/g, () => ((total += 1_000), ' '));
  for (const t of s.split(/[\s>+~*]+/)) if (/^[a-z][\w-]*$/i.test(t)) total += 1;
  return total;
}

/** Every declaration of every rule, one entry per selector, in source order across both sheets. */
const DECLS: Decl[] = (() => {
  const out: Decl[] = [];
  let order = 0;
  for (const sheet of SHEETS) {
    for (const rule of cssRules(sheet)) {
      const body = declarationsOf(rule.body);
      for (const selector of selectorsOf(rule.selector)) {
        order++;
        for (const [prop, raw] of Object.entries(body)) {
          const important = /!important\s*$/i.test(raw);
          out.push({ prop, value: raw.replace(/\s*!important\s*$/i, ''), important, selector, media: rule.media, order, spec: specificity(selector), dynamic: /:(active|hover|focus)/.test(selector) });
        }
      }
    }
  }
  return out;
})();

/** Whether a selector may land on this element itself (not on a pseudo-element), whatever the pointer does. */
function lands(el: Element, selector: string): boolean {
  if (/::/.test(selector)) return false;
  const plain = selector.replace(/:(active|hover|focus-visible|focus-within|focus)\b/g, '');
  try {
    return el.matches(plain.trim() || '*');
  } catch {
    return true; // a selector this DOM cannot read is taken as landing, so it can only make the check stricter
  }
}

const landed = (el: Element) => DECLS.filter((d) => lands(el, d.selector));
const key = (d: Decl) => `${d.media} | ${d.selector} { ${d.prop}: ${d.value}${d.important ? ' !important' : ''} }`;

/** What only changes a card's look, never its size or place. */
const LOOK = new Set(['opacity', 'box-shadow', 'background', 'background-color', 'color', 'cursor', 'outline', 'pointer-events', '-webkit-tap-highlight-color', 'touch-action', 'filter']);

const beats = (w: Decl, d: Decl) => (w.important && !d.important) || (w.important === d.important && (w.spec > d.spec || (w.spec === d.spec && w.order > d.order)));

const NOW = new Date(2026, 10, 20, 10).getTime();
const FACT: Fact = { kind: 'forms', a: 3, b: 6, card: 'bond', cards: [[7, 2], [3, 6], [3, 5]] };
const RIGHT = 2;

describe('Many ways’ stage: nothing on it changes size or place between the states of a question', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('the panel, the drawing, the row of cards and the stage take the same rules in every state, and each card keeps its size and place', () => {
    const question = buildQuestion({ skill: 'k-forms-to-10', stage: 'counters', fact: FACT, flashMs: 3000 });
    // Rex, with the joins within 5 passed at counters, so Many ways is on the hub.
    const storage = createMemoryStorage();
    const rex = (['k-see-to-5', 'k-join-to-5'] as const).reduce((st, skill) => passCounters(st, skill, NOW), createChildState('rex'));
    storage.setItem('funtimemath:profile:rex', serialize(rex));
    const { root } = mountApp({ storage, lineMs: 50, plan: () => ({ game: 'many-ways', steps: [questionStep(question)] }) });
    const $ = (s: string) => root.querySelector<HTMLElement>(s);
    const until = (ok: () => boolean) => {
      for (let i = 0; i < 400 && !ok(); i++) vi.advanceTimersByTime(25);
      if (!ok()) throw new Error('the question did not reach the state');
    };
    const surfaces = { stage: '.mw-stage', panel: '.mw-stage > .picture.parts', drawing: '.mw-stage > .picture.parts > svg', cards: '.mw-stage > .mw-cards' };
    const seen: Record<string, Map<string, string>> = {};
    const cardDecls: Map<string, Decl[]>[] = [new Map(), new Map(), new Map()];
    const states: string[] = [];
    const take = (name: string) => {
      states.push(name);
      for (const [surface, sel] of Object.entries(surfaces)) {
        const el = $(sel);
        expect(el, `${name}: ${surface}`).not.toBeNull();
        (seen[surface] ??= new Map()).set(name, landed(el!).map(key).sort().join('\n'));
      }
      const cards = [...root.querySelectorAll('.mw-cards > .mw-card')];
      expect(cards, name).toHaveLength(3);
      cards.forEach((c, i) => cardDecls[i]!.set(name, landed(c).filter((d) => !LOOK.has(d.prop))));
    };

    click($('.card.rex'));
    click(root.querySelector('.tile[data-game="many-ways"]'));
    until(() => !!$('.mw-card.num-btn'));
    take('asked');
    click($('.mw-card.num-btn[data-value="1"]'));
    until(() => !!$('[data-ring]') && !!$('.mw-card.num-btn'));
    take('helped, the match');
    click($(`.mw-card.num-btn[data-value="${RIGHT}"]`));
    until(() => !!$('.pad:not(.off) .num-btn') && !$('[data-ring]'));
    take('the blank');
    click($('.pad:not(.off) .num-btn[data-value="8"]'));
    until(() => !!$('[data-ring]') && !!$('.pad:not(.off) .num-btn'));
    take('helped, the blank');
    click($('.pad:not(.off) .num-btn[data-value="9"]'));
    until(() => !!$('.celebrate'));
    take('celebration');
    expect(states).toHaveLength(5);

    const found: string[] = [];
    for (const [surface, byState] of Object.entries(seen)) {
      const [first, ...rest] = [...byState.entries()];
      for (const [state, sig] of rest) {
        if (sig === first![1]) continue;
        const a = new Set(first![1].split('\n'));
        const b = new Set(sig.split('\n'));
        found.push(`${surface} in "${state}": ${[...b].filter((x) => !a.has(x)).map((x) => `+ ${x}`).concat([...a].filter((x) => !b.has(x)).map((x) => `- ${x}`)).join('; ')}`);
      }
    }
    cardDecls.forEach((byState, i) => {
      const lists = [...byState.values()];
      const everywhere = lists.reduce((acc, l) => acc.filter((d) => l.includes(d)));
      for (const [state, list] of byState) {
        for (const d of list) {
          if (everywhere.includes(d)) continue;
          const sure = everywhere.filter((w) => w.prop === d.prop && (w.media === '' || w.media === d.media) && !w.dynamic && beats(w, d));
          if (sure.length === 0) found.push(`card ${i + 1} in "${state}": ${key(d)} lands only in some states and nothing that lands in all beats it`);
        }
      }
    });
    expect(found).toEqual([]);
  }, 60_000);

  it('the check itself: specificity is read as the browser reads it', () => {
    expect(specificity('.many-ways .mw-cards .mw-card')).toBe(3_000);
    expect(specificity('.num-btn:active')).toBe(2_000);
    expect(specificity('.session:not([data-scene="world"]) .picture')).toBe(3_000);
    expect(specificity('.mm-row button:disabled')).toBe(2_001);
  });
});
