/**
 * The phone layouts (phone.css; app.md Interpretation 61) touch no iPad: every rule of the stylesheet stands
 * inside a phone media query, and neither query matches any iPad size, held either way.
 * Plain text; no DOM.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PHONE_UPRIGHT } from '../games/shared/arrangement';
import { cssBlocks } from '../test-support';

const here = dirname(fileURLToPath(import.meta.url));
const phone = readFileSync(resolve(here, 'phone.css'), 'utf8');
const main = readFileSync(resolve(here, '../main.ts'), 'utf8');

/** The two phone queries, as phone.css writes them. */
const UPRIGHT = '(orientation: portrait) and (max-width: 600px)';
const SIDEWAYS = '(orientation: landscape) and (max-height: 500px)';
const QUERIES = [UPRIGHT, SIDEWAYS, `${UPRIGHT}, ${SIDEWAYS}`];

/** Whether a screen of this size matches a query of QUERIES (orientation is portrait when height ≥ width). */
function matches(query: string, w: number, h: number): boolean {
  return query.split(', ').some((q) => (q === UPRIGHT ? h >= w && w <= 600 : q === SIDEWAYS ? w > h && h <= 500 : (() => { throw new Error(q); })()));
}

/** Every iPad's screen in CSS px, upright (iPad mini, 10.2", Air 10.9", Pro 11", Pro 12.9"). */
const IPADS: readonly [number, number][] = [
  [744, 1133],
  [768, 1024],
  [810, 1080],
  [820, 1180],
  [834, 1194],
  [1024, 1366],
];
/** The phone's sizes (issue #102): an iPhone 16 upright in Safari and from the Home Screen, and sideways. */
const PHONES: readonly [number, number][] = [
  [393, 659],
  [393, 852],
  [852, 393],
  [852, 283],
];

describe('phone.css', () => {
  const blocks = cssBlocks(phone);
  const prelude = (head: string) => head.replace(/^@media\s+/, '').replace(/\s+/g, ' ');

  it('has every rule inside a phone media query', () => {
    expect(blocks.length).toBeGreaterThan(0);
    const outside = blocks.filter((b) => !b.head.startsWith('@media') || !QUERIES.includes(prelude(b.head))).map((b) => b.head);
    expect(outside).toEqual([]);
  });

  it('nests nothing in a query but rules and keyframes, so no inner at-rule widens it', () => {
    const nested = blocks.flatMap((b) => cssBlocks(b.inner)).filter((b) => b.head.startsWith('@') && !b.head.startsWith('@keyframes'));
    expect(nested.map((b) => b.head)).toEqual([]);
  });

  it('its queries match no iPad, upright or sideways, and match each phone size', () => {
    for (const [w, h] of IPADS) {
      for (const q of QUERIES) {
        expect(matches(q, w, h), `${w}×${h} ${q}`).toBe(false);
        expect(matches(q, h, w), `${h}×${w} ${q}`).toBe(false);
      }
    }
    for (const [w, h] of PHONES) expect(matches(`${UPRIGHT}, ${SIDEWAYS}`, w, h), `${w}×${h}`).toBe(true);
    expect(PHONES.filter(([w, h]) => matches(UPRIGHT, w, h))).toEqual([[393, 659], [393, 852]]);
  });

  it('the views draw a stacked picture by the same upright query', () => {
    expect(PHONE_UPRIGHT).toBe(UPRIGHT);
  });

  it('is loaded after the app’s own stylesheets, so at a phone size its rules win a tie', () => {
    const imports = [...main.matchAll(/^import '\.\/app\/([\w-]+\.css)';/gm)].map((m) => m[1]);
    expect(imports.at(-1)).toBe('phone.css');
    expect(imports).toContain('styles.css');
  });
});
