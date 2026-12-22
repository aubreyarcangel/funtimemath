// The walk's own page (page.ts) against happy-dom: the same markup for every kind of picture the games draw, and a
// refusal, never a guess, for anything it does not have. Every walk is compared by `npm run walk -- --check-page`.
import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import { HEAVY_MS, nextTask, questionStep } from '../../src/test-support';
import * as lib from './lib.js';
import { NotHere, Page } from './page';
import { catalogue, walk, walkInFull, type Rules, type Walk } from './walker';

const rules = { ...lib, questionStep } as unknown as Rules;

describe("the walk's page", () => {
  it('draws the first and last question of every skill and stage as happy-dom does, by itself', async () => {
    for (const c of catalogue()) {
      const facts = [...new Set([c.facts[0]!, c.facts.at(-1)!])];
      const walks = lib.planWalks([{ ...c, facts }], {}) as Walk[];
      for (const w of walks.filter((x) => x.path !== 'right')) {
        const { inFull, ...drawn } = walk(w, rules);
        expect(inFull, `${w.skill} ${w.stage}: happy-dom was needed`).toBeUndefined();
        expect(drawn).toEqual(walkInFull(w, rules));
      }
      await nextTask();
    }
  }, HEAVY_MS);

  const window = new Window();
  const both = (draw: (doc: Document) => Element) => {
    const page = new Page(window, (m) => m) as unknown as Document;
    return [draw(page).outerHTML, draw(window.document as unknown as Document).outerHTML];
  };

  it('writes texts, attributes, empty elements and moved children as happy-dom does', () => {
    const [ours, full] = both((doc) => {
      const e = doc.createElement('div');
      e.setAttribute('Title', 'a "b" & <c>\u00a0');
      e.append('x < y & z\u00a0', doc.createElement('br'));
      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 1 1');
      svg.appendChild(doc.createElementNS('http://www.w3.org/2000/svg', 'g')).setAttribute('class', 'one two');
      e.insertBefore(svg, e.firstChild);
      const b = doc.createElement('button');
      b.disabled = true;
      e.append(b);
      e.append(svg); // moved to the end
      return e;
    });
    expect(ours).toBe(full);
  });

  it('finds what a selector names, inside what it names', () => {
    const page = new Page(window, (m) => m) as unknown as Document;
    const outer = page.createElement('div');
    const mid = page.createElement('div');
    mid.setAttribute('class', 'a b');
    const inner = page.createElement('span');
    inner.setAttribute('data-x', '1');
    mid.append(inner);
    outer.append(mid);
    // Compared with ===: the matchers ask an element for what this page refuses.
    expect(outer.querySelector('.a.b span[data-x="1"]') === inner).toBe(true);
    expect(outer.querySelector('.c span')).toBeNull();
    expect(outer.querySelector('span[data-x="2"]')).toBeNull();
    expect([...outer.querySelectorAll('*')].map((x) => [mid, inner].indexOf(x as HTMLDivElement))).toEqual([0, 1]);
  });

  it('refuses what it does not have, read, set or asked by a selector, and never guesses', () => {
    const page = new Page(window, (m) => m) as unknown as Document;
    const e = page.createElement('div');
    expect(() => e.offsetWidth).toThrow(NotHere);
    expect(() => e.getBoundingClientRect()).toThrow(NotHere);
    expect(() => (e.id = 'x')).toThrow(NotHere);
    expect(() => e.querySelector('a > b')).toThrow(NotHere);
    expect(() => page.body).toThrow(NotHere);
    expect(() => (e.textContent = null)).toThrow(NotHere);
    expect(() => (e.innerHTML = '')).toThrow(NotHere);
    expect(() => (page.createElement('tr').innerHTML = '<td></td>')).toThrow(NotHere);
    expect(() => (page.createElementNS('http://www.w3.org/2000/svg', 'g').innerHTML = '<g/>')).toThrow(NotHere);
    expect(() => page.createElement('style')).toThrow(NotHere);
    expect(() => e.style.setProperty('--i', '')).toThrow(NotHere);
    expect(() => e.querySelector('DIV')).toThrow(NotHere);
    e.innerHTML = '<b></b>';
    expect(() => e.querySelector('b')).toThrow(NotHere);
  });
});
