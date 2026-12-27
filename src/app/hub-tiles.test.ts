// @vitest-environment happy-dom
/**
 * The hub's tiles: each game is a place in the child's own world (theme art),
 * under a sky of the game's own colour (the game's identity), with the game's
 * name written in a white pill. Owner decision, 2026-11-11 (app.md, Interpretation 40).
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage } from '../engine';
import { BUILT_GAMES, GAME_MODULES, gameModule } from '../games/registry';
import { ONES_COLOUR, TENS_COLOUR } from '../pictures';
import type { Theme } from '../theme';
import { dinosaurs, unicorns } from '../theme/themes';
import { fromMarkup, startDrawing } from './scene';
import { click, mountApp, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const THEMES: Theme[] = [dinosaurs, unicorns];
const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'styles.css'), 'utf8');

const nameOf = (id: string) => gameModule(id as never)!.name.map((l) => l.pieces.map((p) => p.text).join(' ')).join(' ');
const placeName = (markup: string) => /data-place="([^"]+)"/.exec(markup)?.[1];

function parse(markup: string): Element {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  expect(t.content.children).toHaveLength(1);
  return t.content.children[0]!;
}

// ---------- Colour measures (test-only)

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** CIE L*a*b* (D65) from linear RGB. */
function lab([r, g, b]: readonly number[]): [number, number, number] {
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r! + 0.3576 * g! + 0.1805 * b!) / 0.95047);
  const y = f(0.2126 * r! + 0.7152 * g! + 0.0722 * b!);
  const z = f((0.0193 * r! + 0.1192 * g! + 0.9505 * b!) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/**
 * How a colour looks with no working red (protan) or green (deutan) cones:
 * the full-severity matrices of Machado, Oliveira and Fernandes (2009), on linear RGB.
 */
const SIMULATE = {
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
} as const;
function seen(hex: string, vision: keyof typeof SIMULATE): [number, number, number] {
  const c = channels(hex).map(linear);
  return lab(SIMULATE[vision].map((row) => Math.min(1, Math.max(0, row[0] * c[0]! + row[1] * c[1]! + row[2] * c[2]!))));
}
/** CIE76 colour difference, as one vision sees the two. */
const deltaE = (a: string, b: string, vision: keyof typeof SIMULATE = 'normal') => Math.hypot(...seen(a, vision).map((v, i) => v - seen(b, vision)[i]!));
const rgbApart = (a: string, b: string) => Math.hypot(...channels(a).map((v, i) => (v - channels(b)[i]!) * 255));

// ---------- The places

describe.each(THEMES.map((t) => [t.id, t] as const))('the %s world’s places', (_id, theme) => {
  const { places } = theme.world;

  it('has a place for every game with a module, so no game can reach the hub without its scene', () => {
    expect(Object.keys(places).sort()).toEqual(GAME_MODULES.map((g) => g.id).sort());
    for (const id of BUILT_GAMES) expect(typeof places[id], id).toBe('function');
  });

  it('draws each as one still, self-contained <svg> that fills the tile, its ids its own', () => {
    for (const g of GAME_MODULES) {
      const markup = places[g.id](g.colour.sky);
      const el = parse(markup);
      expect(el.tagName.toLowerCase(), g.id).toBe('svg');
      // The tile's shape (1.2 : 1), filled edge to edge.
      expect(el.getAttribute('viewBox'), g.id).toBe('0 0 300 250');
      expect(el.getAttribute('preserveAspectRatio'), g.id).toBe('xMidYMid slice');
      expect(el.getAttribute('aria-hidden'), g.id).toBe('true');
      expect(markup).not.toMatch(/https?:|<image|<script|<foreignObject|@import|xlink:href|<text/i);
      expect(markup).not.toMatch(/<animate|<set\b/);
      const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
      for (const id of ids) expect(id.startsWith(`${theme.id}-`), id).toBe(true);
      expect(new Set(ids).size, g.id).toBe(ids.length);
      for (const [, ref] of markup.matchAll(/url\(#([^)]+)\)/g)) expect(ids, g.id).toContain(ref);
    }
  });

  it('gives each game a place of its own, under the sky it is given', () => {
    const names = GAME_MODULES.map((g) => placeName(places[g.id](g.colour.sky)));
    expect(names.every((n) => n !== undefined)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
    for (const g of GAME_MODULES) {
      const markup = places[g.id](g.colour.sky);
      expect(markup, g.id).toContain(g.colour.sky);
      expect(places[g.id]('#3366cc'), g.id).not.toBe(markup);
    }
  });

  it('keeps every colour of every place clear of the tens and ones colours, as the rest of the world does', () => {
    for (const g of GAME_MODULES) {
      const markup = places[g.id](g.colour.sky);
      const colours = [...new Set([...markup.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase()))];
      expect(colours.length, g.id).toBeGreaterThan(5);
      expect(colours.filter((c) => rgbApart(c, TENS_COLOUR) < 70 || rgbApart(c, ONES_COLOUR) < 70), g.id).toEqual([]);
    }
  });
});

describe('the two worlds', () => {
  it('each draw every game as a place in their own world', () => {
    for (const g of GAME_MODULES) {
      expect(placeName(dinosaurs.world.places[g.id](g.colour.sky)), g.id).not.toBe(placeName(unicorns.world.places[g.id](g.colour.sky)));
    }
  });
});

// ---------- The game colours on a tile

describe('the game colours', () => {
  /** The highlight's gold: the ring round today's suggestion, `--look-here` (also the tiles under a group about to move). */
  const gold = () => {
    const body = /\.tile\.highlighted\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    if (!/0 0 0 \d+px var\(--look-here\)/.test(body)) return undefined;
    return /--look-here:\s*(#[0-9a-f]{6})/i.exec(css)?.[1]?.toLowerCase();
  };

  it('stay clear of the highlight’s gold and of the tens and ones colours', () => {
    expect(gold()).toMatch(/^#[0-9a-f]{6}$/);
    for (const g of GAME_MODULES) {
      expect(deltaE(g.colour.sky, gold()!), `${g.id} / gold`).toBeGreaterThanOrEqual(45);
      expect(deltaE(g.colour.sky, TENS_COLOUR), `${g.id} / tens`).toBeGreaterThanOrEqual(40);
      expect(deltaE(g.colour.sky, ONES_COLOUR), `${g.id} / ones`).toBeGreaterThanOrEqual(40);
    }
  });

  it.each(['normal', 'protan', 'deutan'] as const)('can be told apart with %s vision (simulated), before the shapes help', (vision) => {
    for (const [i, a] of GAME_MODULES.entries()) {
      for (const b of GAME_MODULES.slice(i + 1)) {
        expect(deltaE(a.colour.sky, b.colour.sky, vision), `${a.id} / ${b.id}`).toBeGreaterThanOrEqual(30);
      }
    }
  });
});

// ---------- The tiles on the hub

describe('the hub’s tiles', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  function hubOf(profile: 'rex' | 'sparkle', save?: string) {
    const storage = createMemoryStorage();
    if (save) storage.setItem(`funtimemath:profile:${profile}`, save);
    const app = mountApp({ storage });
    click(app.root.querySelector(`.card.${profile}`));
    return app;
  }
  const tilesOf = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('.hub .tile')];

  it('each is a place in the child’s world, in the game’s colour, with the game’s name as its one name', () => {
    const { root } = hubOf('sparkle', sparkleWithMakeTen());
    const tiles = tilesOf(root);
    expect(tiles.map((t) => t.dataset.game)).toEqual(['flash-frame', 'bond-builder', 'make-ten-mover', 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder']);
    for (const t of tiles) {
      const g = gameModule(t.dataset.game as never)!;
      const name = nameOf(g.id);
      // The accessible name is the game's name, said once: the written name is hidden from a screen reader,
      // and the picture is too.
      expect(t.getAttribute('aria-label')).toBe(name);
      const written = t.querySelector<HTMLElement>('.tile-name')!;
      expect(written.textContent).toBe(name);
      expect(written.getAttribute('aria-hidden')).toBe('true');
      expect(t.textContent).toBe(name);
      // Its picture is the world's place for the game, drawn under the game's sky.
      const art = t.querySelectorAll('.tile-place > svg');
      expect(art).toHaveLength(1);
      expect(art[0]!.getAttribute('aria-hidden')).toBe('true');
      expect(art[0]!.getAttribute('data-place')).toBe(placeName(unicorns.world.places[g.id](g.colour.sky)));
      expect(t.style.getPropertyValue('--game')).toBe(g.colour.sky);
      expect(t.style.getPropertyValue('--game-ink')).toBe(g.colour.ink);
    }
  });

  it('Rex’s hub draws his own world’s places', () => {
    const { root } = hubOf('rex');
    const tiles = tilesOf(root);
    expect(tiles.map((t) => t.dataset.game)).toEqual(['flash-frame']);
    const g = gameModule('flash-frame')!;
    expect(tiles[0]!.querySelector('.tile-place > svg')!.getAttribute('data-place')).toBe(placeName(dinosaurs.world.places['flash-frame'](g.colour.sky)));
  });

  /** No id twice on the page, and every gradient a drawing uses is its own copy's. */
  function idsOwn(root: ParentNode, where: string) {
    const ids = [...root.querySelectorAll('[id]')].map((e) => e.id);
    expect(ids.length, where).toBeGreaterThan(0);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i), where).toEqual([]);
    for (const svg of root.querySelectorAll('svg')) {
      const own = new Set([...svg.querySelectorAll('[id]')].map((e) => e.id));
      for (const el of svg.querySelectorAll('*')) {
        for (const attr of el.getAttributeNames()) {
          for (const [, ref] of el.getAttribute(attr)!.matchAll(/url\(#([^)]+)\)/g)) expect(own.has(ref!), `${where}: ${ref}`).toBe(true);
        }
      }
    }
  }

  it('keeps every id unique on the hub, and when the hub is drawn again', () => {
    const { root } = hubOf('sparkle', sparkleWithMakeTen());
    idsOwn(root, 'hub');
    // Back to the picker and in again: fresh copies, still unique.
    click(root.querySelector('.topbar .icon-btn'));
    click(root.querySelector('.card.sparkle'));
    idsOwn(root, 'hub again');
  });

  it('draws every place with no ids and no url(#…) references, so it can repeat on a page as it is', () => {
    // The sticker places are flat: no gradients, filters or clip paths of their own. A later place
    // that needs one must give it an id (and drop this test); the repeat check below then covers it.
    for (const theme of THEMES) {
      for (const g of GAME_MODULES) {
        const markup = theme.world.places[g.id](g.colour.sky);
        expect(markup, `${theme.id} ${g.id}`).not.toMatch(/\bid="/);
        expect(markup, `${theme.id} ${g.id}`).not.toMatch(/url\(#/);
      }
    }
  });

  it('keeps ids unique when the hub’s drawings appear more than once on a page', () => {
    document.body.innerHTML = '';
    startDrawing(document);
    for (const theme of THEMES) {
      for (const g of GAME_MODULES) {
        for (let i = 0; i < 2; i++) document.body.append(fromMarkup(document, theme.world.places[g.id](g.colour.sky)));
      }
      // The characters beside the places carry ids (their sticker drop's filter): two copies of each.
      for (let i = 0; i < 2; i++) document.body.append(fromMarkup(document, theme.world.character('calm')));
    }
    expect(document.body.querySelectorAll('svg[data-place]')).toHaveLength(THEMES.length * GAME_MODULES.length * 2);
    idsOwn(document.body, 'repeated drawings');
  });

  it('the id check goes red for a drawing that uses one id twice, however many copies are made', () => {
    document.body.innerHTML = '';
    startDrawing(document);
    const twice = '<svg><defs><filter id="dinosaurs-x"></filter><filter id="dinosaurs-x"></filter></defs><g filter="url(#dinosaurs-x)"></g></svg>';
    for (let i = 0; i < 2; i++) document.body.append(fromMarkup(document, twice));
    expect(() => idsOwn(document.body, 'a drawing with one id twice')).toThrow();
  });
});
