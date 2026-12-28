// @vitest-environment happy-dom
/** The browser never zooms the app (no-zoom.ts): not by touch, in the stylesheets, nor by a gesture or a trackpad. */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { cssBlocks } from '../test-support';
import { preventZoom } from './no-zoom';

const here = dirname(fileURLToPath(import.meta.url));
const sheets = readdirSync(here).filter((f) => f.endsWith('.css'));
const read = (f: string) => readFileSync(resolve(here, f), 'utf8');

describe('no browser zoom', () => {
  it('lets fingers scroll the page but not zoom it', () => {
    const page = cssBlocks(read('styles.css')).find((b) => b.head === 'html, body');
    expect(page?.inner).toMatch(/touch-action:\s*pan-x pan-y;/);
  });

  it('allows a pinch nowhere in the stylesheets', () => {
    const allowed = new Set(['none', 'pan-x', 'pan-y', 'pan-x pan-y']);
    const found = sheets.flatMap((f) => [...read(f).matchAll(/touch-action:\s*([^;}]+)/g)].map((m) => `${f}: ${m[1]?.trim()}`));
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter((x) => !allowed.has(x.slice(x.indexOf(': ') + 2)))).toEqual([]);
  });

  it('stops a double tap, a pinch and a trackpad pinch, and leaves a plain wheel to scroll', () => {
    const doc = document.implementation.createHTMLDocument('');
    preventZoom(doc);
    const stopped = (type: string, ctrlKey = false) => {
      const e = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { ctrlKey });
      doc.body.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(['dblclick', 'gesturestart', 'gesturechange'].map((t) => stopped(t))).toEqual([true, true, true]);
    expect(stopped('wheel', true)).toBe(true);
    expect(stopped('wheel')).toBe(false);
  });
});
