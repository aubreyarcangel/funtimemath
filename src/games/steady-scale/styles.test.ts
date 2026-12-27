// @vitest-environment happy-dom
/**
 * Nothing about the panel changes between the states of a question but the drawing's own attributes: no rule of
 * the stylesheets (styles.css and phone.css, under any media query) lands on the panel or anything in it in one
 * state of a question and not in another (as Match maker's lanes test holds for its halves). So the panel keeps
 * one size and place, and a rule that animated or resized it in one state would show here.
 *
 * Every selector is matched with `matches()` against the drawn page inside the app's session shell; a pressed,
 * hovered or focused state is taken as off, and a pseudo-element as its element. The counters are left out:
 * they are what the drawing says, not how it is styled.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildQuestion, type Fact, type SkillId, type Stage } from '../../engine';
import { BALANCE_GEOMETRY } from '../../pictures';
import type { RunnerState } from '../../session';
import { cssRules, selectorsOf, along, begin, walk, wrongAt } from '../../test-support';
import { present } from './present';
import { renderSteadyScale } from './view';

const here = dirname(fileURLToPath(import.meta.url));
const SELECTORS = [...new Set(['styles.css', 'phone.css'].flatMap((f) => cssRules(readFileSync(resolve(here, '../../app', f), 'utf8')).flatMap((r) => selectorsOf(r.selector))))]
  .map((s) => s.replace(/::?(?:before|after)\b/g, '').replace(/:(?:active|hover|focus-visible|focus)\b/g, '').trim())
  .filter((s) => s !== '');

/** What `landing` found for a panel drawn before, by its markup: the page round it is always the same. */
const seen = new Map<string, Map<string, string>>();

/** Each element of the panel, by its place in it, with every selector that lands on it. */
function landing(s: RunnerState): Map<string, string> {
  document.body.innerHTML = '';
  const shell = document.createElement('div');
  shell.className = 'screen session';
  shell.dataset.scene = 'calm';
  const main = document.createElement('div');
  main.className = 'main';
  shell.appendChild(main);
  document.body.appendChild(shell);
  main.appendChild(renderSteadyScale(document, present(s), { cheer: (d) => d.createElement('span') }));
  const panel = main.querySelector('.ss-panel')!;
  const known = seen.get(panel.outerHTML);
  if (known) return known;
  const out = new Map<string, string>();
  seen.set(panel.outerHTML, out);
  const visit = (el: Element, path: string) => {
    if (el.matches('[data-counters] *')) return;
    const hits = SELECTORS.filter((sel) => {
      try {
        return el.matches(sel);
      } catch {
        return false;
      }
    });
    out.set(path, hits.sort().join(' | '));
    [...el.children].forEach((c, i) => visit(c, `${path}/${c.tagName.toLowerCase()}${i}`));
  };
  visit(panel, 'panel');
  return out;
}

const QUESTIONS: readonly [SkillId, Stage, Fact][] = [
  ['k-balance-to-5', 'counters', { kind: 'balance', left: [2, 2], right: [4], place: 1, instead: 1 }],
  ['k-balance-to-10', 'numerals', { kind: 'balance', left: [3, 2], right: [4, 1], place: 2, instead: 5 }],
  ['g1-balance-to-20', 'missing', { kind: 'balance', left: [8, 3], right: [10, 1], place: 2, instead: null }],
];

describe('Steady scale’s panel under the stylesheets', () => {
  it('reads selectors from both stylesheets, its own among them', () => {
    expect(SELECTORS.length).toBeGreaterThan(200);
    expect(SELECTORS).toContain('.ss-scale .balance-beam');
  });

  it('sizes the panel by the drawing’s own proportions: --vw and --vh are the viewBox of each kind and way of sitting', () => {
    const css = readFileSync(resolve(here, '../../app/styles.css'), 'utf8');
    const found = cssRules(css).flatMap((r) => {
      const m = /^\.ss-panel\[data-kind="([a-z-]+)"\](?:\[data-frames="([a-z]+)"\])?$/.exec(r.selector.trim());
      const vw = /--vw:\s*([\d.]+)/.exec(r.body);
      const vh = /--vh:\s*([\d.]+)/.exec(r.body);
      return m && vw && vh ? [[m[1], m[2] ?? 'over', Number(vw[1]), Number(vh[1])] as const] : [];
    });
    expect(found).toHaveLength(4);
    for (const [kind, frames, vw, vh] of found) {
      const g = BALANCE_GEOMETRY[kind as keyof typeof BALANCE_GEOMETRY][frames as 'over' | 'beside'];
      expect([vw, vh], `${kind} ${frames}`).toEqual([g.width, g.height]);
    }
  });

  for (const [skill, stage, fact] of QUESTIONS) {
    it(`${skill} at ${stage}: every rule that lands on the panel lands in every state, on every path, in practice and on a check`, () => {
      const question = buildQuestion({ skill, stage, fact, flashMs: 1500 });
      const states: RunnerState[] = [];
      for (const kind of ['practice', 'check'] as const) {
        for (const script of [along('right'), along('fixed'), along('wrong'), ...question.expected.map((_, i) => wrongAt(i))]) states.push(...walk(begin(question, { kind }), script));
      }
      const first = landing(states[0]!);
      expect([...first.values()].some((v) => v.includes('.ss-scale .balance-beam'))).toBe(true);
      for (const s of states) expect(landing(s), JSON.stringify(s.phase)).toEqual(first);
    });
  }
});
