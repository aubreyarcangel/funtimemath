// @vitest-environment happy-dom
/**
 * Match maker's lanes (owner's choice of option D, 2026-11-12): each half of the panel is the tap target,
 * the whole half as before, and inside it its lane is drawn, a softly tinted rounded band behind its strip,
 * the same for both halves and the same in every state of a question (answering or not).
 *
 * happy-dom's getComputedStyle neither draws pseudo-elements nor re-reads media queries, so this test runs
 * the cascade itself, conservatively: every rule of the stylesheet, inside any at-rule, is matched with
 * `matches()` against the real app's halves in each state; a media condition is taken as possibly true,
 * and `:active`, `:hover` and `:focus` as possibly on (only the pressed shade may differ there). For each
 * property that changes how a half or its lane is drawn, every declaration that lands must give the
 * expected value, or be beaten in the cascade by one outside any at-rule that does. Keyboard focus rings
 * (`outline`) are not covered.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mountApp, passCounters } from '../../app/test-support';
import { buildQuestion, createChildState, createMemoryStorage, serialize, type SkillId } from '../../engine';

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');

interface Decl { prop: string; value: string; important: boolean }
interface Rule { selector: string; media: string; order: number; decls: Decl[] }

/** Every rule, flattened out of its at-rules, one entry per selector of a list. */
export function cssRules(text: string): Rule[] {
  const out: Rule[] = [];
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  let order = 0;
  const walk = (chunk: string, media: string) => {
    let i = 0;
    while (i < chunk.length) {
      const open = chunk.indexOf('{', i);
      if (open < 0) break;
      const head = chunk.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (depth > 0 && j < chunk.length) {
        if (chunk[j] === '{') depth++;
        else if (chunk[j] === '}') depth--;
        j++;
      }
      const body = chunk.slice(open + 1, j - 1);
      if (head.startsWith('@')) {
        if (!/^@(keyframes|font-face)/.test(head)) walk(body, `${media} ${head}`.trim());
      } else {
        const decls = splitTop(body, ';')
          .map((d) => d.trim())
          .filter((d) => d.includes(':'))
          .map((d) => {
            const c = d.indexOf(':');
            const raw = d.slice(c + 1).trim();
            return { prop: d.slice(0, c).trim().toLowerCase(), value: raw.replace(/\s*!important\s*$/i, '').replace(/\s+/g, ' ').trim(), important: /!important\s*$/i.test(raw) };
          });
        for (const selector of splitTop(head, ',')) out.push({ selector: selector.trim(), media, order: order++, decls });
      }
      i = j;
    }
  };
  walk(clean, '');
  return out;
}

/** Split at a separator outside parentheses and quotes. */
function splitTop(s: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = '';
  let cur = '';
  for (const ch of s) {
    if (quote) { if (ch === quote) quote = ''; }
    else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === sep && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

/** Selector specificity as one comparable number (ids, then classes, then types). */
export function specificity(sel: string): number {
  let s = sel;
  let total = 0;
  for (;;) {
    const m = /:(not|is|has|where|matches)\(/.exec(s);
    if (!m) break;
    let depth = 1;
    let j = m.index + m[0].length;
    while (depth > 0 && j < s.length) {
      if (s[j] === '(') depth++;
      else if (s[j] === ')') depth--;
      j++;
    }
    const inner = s.slice(m.index + m[0].length, j - 1);
    if (m[1] !== 'where') total += Math.max(...splitTop(inner, ',').map(specificity));
    s = s.slice(0, m.index) + ' ' + s.slice(j);
  }
  s = s.replace(/\[[^\]]*\]/g, () => { total += 1_000; return ' '; });
  s = s.replace(/::?(before|after|first-line|first-letter|placeholder|selection|marker|backdrop|-[\w-]+)\b/g, () => { total += 1; return ' '; });
  s = s.replace(/::[\w-]+/g, () => { total += 1; return ' '; });
  s = s.replace(/#[\w-]+/g, () => { total += 1_000_000; return ' '; });
  s = s.replace(/[.:][\w-]+/g, () => { total += 1_000; return ' '; });
  for (const t of s.split(/[\s>+~*]+/)) if (/^[a-z][\w-]*$/i.test(t)) total += 1;
  return total;
}

type Part = 'half' | 'lane' | 'after';
interface Landing { part: Part; state: boolean; rule: Rule; spec: number; unreadable: boolean }

/** The rules that may land on this element (or its ::before / ::after), whatever the screen and pointer. */
function landings(el: Element, rules: Rule[]): Landing[] {
  const out: Landing[] = [];
  for (const rule of rules) {
    let sel = rule.selector;
    let part: Part = 'half';
    const pe = /::?(before|after)\s*$/.exec(sel);
    if (pe) { part = pe[1] === 'before' ? 'lane' : 'after'; sel = sel.slice(0, pe.index); }
    else if (/::/.test(sel)) continue; // another pseudo-element draws nothing on a half
    const dynamic = /:(active|hover|focus|focus-visible|focus-within)\b/.test(sel.replace(/:not\([^()]*\)/g, ''));
    sel = sel.replace(/:not\(\s*:(active|hover|focus|focus-visible|focus-within)\s*\)/g, '').replace(/:(active|hover|focus-visible|focus-within|focus)\b/g, '');
    if (!sel.trim() || /[>+~]\s*$/.test(sel.trim())) sel = `${sel}*`;
    let hit: boolean;
    let unreadable = false;
    try { hit = el.matches(sel); } catch { hit = true; unreadable = true; } // a selector this DOM cannot read is taken as landing
    if (hit) out.push({ part, state: dynamic, rule, spec: specificity(rule.selector), unreadable });
  }
  return out;
}

/** What each drawing property must be on a half and on its lane; `undefined` in a list means "may be left unset". */
type Want = readonly (string | undefined)[];
const NEUTRAL: Record<string, Want> = {
  opacity: [undefined, '1'], visibility: [undefined, 'visible', 'inherit'], display: [undefined, 'block', 'inline-block', 'flex', 'grid', 'inline-flex'],
  filter: [undefined, 'none'], 'backdrop-filter': [undefined, 'none'], 'mix-blend-mode': [undefined, 'normal'], 'clip-path': [undefined, 'none'],
  transform: [undefined, 'none'], translate: [undefined, 'none'], scale: [undefined, 'none'], rotate: [undefined, 'none'],
  'box-shadow': [undefined, 'none'], 'background-image': [undefined, 'none'], mask: [undefined, 'none'], 'z-index': [undefined, 'auto'], all: [undefined],
};
const halfWant = (which: 'top' | 'bottom', answering: boolean): Record<string, Want> => ({
  ...NEUTRAL,
  // The whole half is the target, as before the lanes: the full width and half the height of the panel.
  position: ['absolute'], left: ['0'], right: ['0'], height: ['50%'], width: [undefined, 'auto'], margin: [undefined, '0'],
  top: which === 'top' ? ['0'] : [undefined, 'auto'], bottom: which === 'bottom' ? ['0'] : [undefined, 'auto'], inset: [undefined],
  // Drawn as nothing: the lane inside it is what shows.
  background: ['transparent', 'none'], 'background-color': [undefined, 'transparent'], border: [undefined, '0', 'none'], 'border-color': [undefined, 'transparent'],
  'box-shadow': ['none'], transform: ['none'],
  'pointer-events': answering ? [undefined, 'auto'] : [undefined, 'none', 'auto'],
});
const laneWant = (which: 'top' | 'bottom', pressed: boolean): Record<string, Want> => ({
  ...NEUTRAL,
  content: ["''", '""'], position: ['absolute'],
  left: ['var(--lane-in)'], right: ['var(--lane-in)'],
  top: which === 'top' ? ['var(--lane-in)'] : ['calc(var(--lane-band) / 2)'], bottom: which === 'top' ? ['calc(var(--lane-band) / 2)'] : ['var(--lane-in)'],
  height: [undefined, 'auto'], width: [undefined, 'auto'], inset: [undefined], margin: [undefined, '0'],
  background: pressed ? ['#e8eef9', '#d5dff2'] : ['#e8eef9'], 'background-color': [undefined], 'border-radius': ['26px'],
  border: [undefined, '0', 'none'], 'box-shadow': [undefined, 'none'],
});

/** Everything wrong with how a half or its lane may be drawn. */
function problems(el: Element, which: 'top' | 'bottom', answering: boolean, rules: Rule[]): string[] {
  const found: string[] = [];
  const all = landings(el, rules);
  // An ::after draws only with content: a rule that gives one any content (other than none) draws on a half.
  for (const l of all.filter((x) => x.part === 'after' && x.rule.decls.some((d) => d.prop === 'content' && d.value !== 'none'))) found.push(`${l.rule.selector} draws an ::after on a half`);
  for (const part of ['half', 'lane'] as const) {
    const here = all.filter((x) => x.part === part);
    const decls = here.flatMap((l) => l.rule.decls.map((d) => ({ ...d, l })));
    const props = new Set([...decls.map((d) => d.prop), ...Object.keys(part === 'half' ? halfWant(which, answering) : laneWant(which, false))]);
    for (const prop of props) {
      if (prop.startsWith('--') || !(prop in (part === 'half' ? halfWant(which, answering) : laneWant(which, false)))) continue;
      const mine = decls.filter((d) => d.prop === prop);
      const ok = (d: (typeof mine)[number]) => (part === 'half' ? halfWant(which, answering) : laneWant(which, d.l.state))[prop]!.includes(d.value);
      const sure = mine.filter((d) => d.l.rule.media === '' && !d.l.state && ok(d));
      const beats = (w: (typeof mine)[number], d: (typeof mine)[number]) =>
        (w.important && !d.important) || (w.important === d.important && (w.l.spec > d.l.spec || (w.l.spec === d.l.spec && w.l.rule.order > d.l.rule.order)));
      for (const d of mine) if (!ok(d) && !sure.some((w) => beats(w, d))) found.push(`${part} ${which}: ${d.l.rule.media ? `${d.l.rule.media} ` : ''}${d.l.rule.selector} { ${prop}: ${d.value} }`);
      const wanted = (part === 'half' ? halfWant(which, answering) : laneWant(which, false))[prop]!;
      if (!wanted.includes(undefined) && sure.length === 0) found.push(`${part} ${which}: ${prop} is never set to ${wanted.join(' or ')} outside an at-rule`);
    }
  }
  return found;
}

const NOW = new Date(2026, 10, 12, 10).getTime();
const SKILLS: readonly [SkillId, number, number][] = [['k-compare-to-5', 4, 2], ['k-compare-to-10', 7, 4], ['g1-compare-to-20', 13, 9]];

/** The real app on one question, walked through its states; at each, the two halves and whether they answer. */
function walk(skill: SkillId, top: number, bottom: number) {
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:sparkle', serialize(passCounters(createChildState('sparkle'), 'k-see-to-5', NOW)));
  const question = buildQuestion({ skill, stage: 'counters', fact: { kind: 'compare', top, bottom, ask: 'more' }, flashMs: 3000 });
  const { root } = mountApp({ storage, lineMs: 50, plan: () => ({ game: 'match-maker', steps: [{ type: 'question', question, meta: { kind: 'practice', hints: true, scored: true, droppedFrom: null } }] }) });
  const until = (ok: () => boolean) => {
    for (let i = 0; i < 400 && !ok(); i++) vi.advanceTimersByTime(25);
    if (!ok()) throw new Error('the question did not reach the state');
  };
  const $ = (s: string) => root.querySelector<HTMLElement>(s);
  const shots: { name: string; halves: [HTMLElement, 'top' | 'bottom'][]; answering: boolean }[] = [];
  /** The live halves, so `matches()` sees their real ancestors; checked at once, before the page moves on. */
  const take = (name: string) =>
    shots.push({ name, halves: [...root.querySelectorAll<HTMLElement>('.picture.compare .choice')].map((h) => [h, h.classList.contains('top') ? 'top' : 'bottom']), answering: !!$('.picture.compare .num-btn.choice') });
  const results: string[] = [];
  /** Per state, everything that can land on the panel and on its drawing (and their pseudo-elements). */
  const surfaces: Record<string, Map<string, string>> = { panel: new Map(), drawing: new Map() };
  const check = (name: string) => {
    take(name);
    const s = shots.at(-1)!;
    expect(s.halves, name).toHaveLength(2);
    for (const [el, which] of s.halves) results.push(...problems(el, which, s.answering, rules).map((p) => `${skill} ${name}: ${p}`));
    const panel = $('.picture.compare')!;
    for (const [surface, el] of [['panel', panel], ['drawing', panel.querySelector('svg')!]] as const) {
      const lands = landings(el, rules);
      // Fail-safe: a selector this DOM cannot read might land in one state only, so it may not touch the panel or the drawing.
      for (const l of lands.filter((x) => x.unreadable)) results.push(`${skill} ${name}: ${surface}: ${l.rule.selector} cannot be read here, so it cannot be shown to be the same in every state`);
      surfaces[surface]!.set(name, lands.flatMap((l) => l.rule.decls.map((d) => `${l.part} ${l.rule.media} ${l.rule.selector} { ${d.prop}: ${d.value}${d.important ? ' !important' : ''} }`)).sort().join('\n'));
    }
  };
  const rules = cssRules(css);
  click($('.card.sparkle'));
  click(document.querySelector('.tile[data-game="match-maker"]'));
  until(() => !!$('.picture.compare .num-btn.choice'));
  check('asked');
  const more = top > bottom ? 'top' : 'bottom';
  click($(`.picture.compare .choice.${more === 'top' ? 'bottom' : 'top'}`));
  until(() => !!$('.picture.compare [data-lines] line') && !!$('.picture.compare .num-btn.choice'));
  check('helped, first part');
  click($(`.picture.compare .choice.${more}`));
  until(() => !!$('.pad:not(.off) .num-btn') && !$('.picture.compare [data-lines] line'));
  check('how many');
  expect(shots.at(-1)!.answering).toBe(false);
  const diff = Math.abs(top - bottom);
  click($(`.pad:not(.off) .num-btn[data-value="${diff + 1}"]`));
  until(() => !!$('.picture.compare [data-lines] line') && !!$('.pad:not(.off) .num-btn'));
  check('helped, how many');
  click($(`.pad:not(.off) .num-btn[data-value="${diff}"]`));
  until(() => !!$('.celebrate'));
  check('celebration');
  // The panel and the drawing: the same rules land on them in every state of the question, so nothing on
  // them (opacity, visibility, filter, transform, display, background, size or place) changes between states.
  for (const [surface, byState] of Object.entries(surfaces)) {
    const [first, ...rest] = [...byState.entries()];
    for (const [state, sig] of rest) {
      if (sig === first![1]) continue;
      const a = new Set(first![1].split('\n'));
      const b = new Set(sig.split('\n'));
      const only = [...b].filter((x) => !a.has(x)).map((x) => `+ ${x}`).concat([...a].filter((x) => !b.has(x)).map((x) => `- ${x}`));
      results.push(`${skill} ${surface}: what lands on it in "${state}" differs from "${first![0]}": ${only.join('; ')}`);
    }
  }
  return results;
}

describe('Match maker’s lanes: each whole half answers, and its lane is drawn inside it the same in every state (owner, 2026-11-12)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('no rule anywhere in the stylesheet, under any at-rule, changes how a half or its lane is drawn, in either part, nor lands on the panel or its drawing in one state and not another, for every skill', () => {
    const found = SKILLS.flatMap(([skill, t, b]) => walk(skill, t, b));
    expect(found).toEqual([]);
  }, 60_000);

  it('the lane sizes come from one place: --lane-in is set once, to 8px, and --lane-band only for each strip length, outside any at-rule', () => {
    const rules = cssRules(css);
    const sets = (name: string) => rules.flatMap((r) => r.decls.filter((d) => d.prop === name).map((d) => ({ r, d })));
    expect(sets('--lane-in').map(({ r, d }) => `${r.media}|${r.selector}|${d.value}`)).toEqual(['|.picture.compare|8px']);
    expect(sets('--lane-band').map(({ r }) => `${r.media}|${r.selector}`)).toEqual(['|.picture.compare.strip-5', '|.picture.compare.strip-10', '|.picture.compare.strip-20']);
  });

  it('the cascade check itself: specificity and media are read as the browser would', () => {
    expect(specificity('.picture.compare .choice')).toBe(3_000);
    expect(specificity('.picture.compare .num-btn.choice:active::before')).toBe(5_001);
    expect(specificity('.session:not([data-scene="world"]) .picture')).toBe(3_000);
    expect(specificity('.mm-row button:disabled')).toBe(2_001);
    expect(cssRules('@media (max-width: 600px) { .a .b { opacity: .4 } }')[0]).toMatchObject({ selector: '.a .b', media: '@media (max-width: 600px)' });
  });
});
