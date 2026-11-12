// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunnerState } from '../session';
import { hexToHsl } from '../theme/colour';
import { INK } from '../theme/sticker';
import { dinosaurs, unicorns } from '../theme/themes';
import { ONES_COLOUR, TENS_COLOUR } from '../pictures';
import { CONFETTI, poseFor } from './scene';
import { buildQuestion } from '../engine';
import { click, mountApp, padButton, pageMarkup, planOf, qstep, seeQuestion } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'styles.css'), 'utf8');

describe('the character’s pose', () => {
  it('is calm for every part of a question; it cheers only on a right answer and in the play break', () => {
    const calm: RunnerState['phase']['kind'][] = ['present', 'ready', 'flash', 'answer', 'showAnswer', 'moveOn', 'finished'];
    for (const kind of calm) expect(poseFor(kind), kind).toBe('calm');
    expect(poseFor('celebrate')).toBe('happy');
    expect(poseFor('playBreak')).toBe('happy');
  });
});

describe('the scene on screen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  const section = (root: HTMLElement) => root.querySelector<HTMLElement>('.screen')!;

  it('every screen stands in a world: the picker’s own, then the child’s theme', async () => {
    const { root } = mountApp();
    expect(root.querySelector('.picker .scene')).not.toBeNull();
    // Each picker card shows its child's character, still named by its nickname.
    expect([...root.querySelectorAll('.card')].map((c) => c.getAttribute('aria-label'))).toEqual(['Rex', 'Sparkle']);
    expect(root.querySelectorAll('.card .character svg').length).toBeGreaterThanOrEqual(2);
    click(root.querySelector('.card.rex'));
    expect(root.querySelector('.hub .scene')).not.toBeNull();
    expect(root.querySelector('.hub .character')).not.toBeNull();
    expect(section(root).dataset.theme).toBe('dinosaurs');
    // Each themed screen carries the world's calm colour, for its question screens.
    expect(section(root).style.getPropertyValue('--calm')).toBe('#fff6e4');
  });

  it('the character stays calm while a question is asked and answered, and cheers with the celebration', async () => {
    const { root } = mountApp({ plan: () => planOf(qstep(seeQuestion({ count: 3, flashMs: 500 })), qstep(seeQuestion({ count: 1, flashMs: 500 }))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(3000);
    click(root.querySelector('.tile'));
    expect(root.querySelector('.session .scene')).not.toBeNull();
    expect(root.querySelector('.session .character')).not.toBeNull();
    // What is drawn, not only the flag: the character on screen is in its calm
    // pose, and no happy pose exists anywhere on the page, while a question is on.
    const drawn = () => {
      const poses = [...root.querySelectorAll('.session .character .pose')].map((p) => p.className);
      return `${section(root).dataset.mood}:${poses.join(',')}`;
    };
    const seen: string[] = [];
    for (const value of [3, 2]) {
      for (let i = 0; i < 400 && !padButton(root, value); i++) {
        seen.push(drawn());
        await vi.advanceTimersByTimeAsync(10);
      }
      seen.push(drawn());
      click(padButton(root, value));
    }
    expect(new Set(seen)).toEqual(new Set(['calm:pose calm']));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    expect(drawn()).toBe('happy:pose happy');
    expect(root.querySelector('.session .burst')).not.toBeNull();
    // The next question: calm again, and the burst is gone.
    for (let i = 0; i < 400 && root.querySelector('.celebrate'); i++) await vi.advanceTimersByTimeAsync(10);
    expect(drawn()).toBe('calm:pose calm');
    expect(root.querySelector('.session .burst')).toBeNull();
  });

  it('no screen has two elements with one id, and every gradient a drawing uses is its own', async () => {
    const plan = () => planOf(qstep(seeQuestion({ count: 3, flashMs: 500 })), { type: 'playBreak' }, qstep(seeQuestion({ count: 1, flashMs: 500 })));
    const { root } = mountApp({ plan });
    const check = (where: string) => {
      const ids = [...root.querySelectorAll('[id]')].map((e) => e.id);
      expect(ids.length, where).toBeGreaterThan(0);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), where).toEqual([]);
      // Each drawing has one copy number of its own, never shared with another drawing on the screen,
      // whatever its gradients are called.
      const numbers = [...root.querySelectorAll('svg')]
        .filter((svg) => svg.querySelector('[id]') && !svg.parentElement?.closest('svg'))
        .map((svg) => {
          const own = new Set([...svg.querySelectorAll('[id]')].map((e) => /-(\d+)$/.exec(e.id)?.[1]));
          expect(own.size, `${where}: one number per drawing`).toBe(1);
          return [...own][0];
        });
      expect(numbers.filter((n, i) => numbers.indexOf(n) !== i), `${where}: copy numbers`).toEqual([]);
      for (const svg of root.querySelectorAll('svg')) {
        const own = new Set([...svg.querySelectorAll('[id]')].map((e) => e.id));
        for (const el of svg.querySelectorAll('*')) {
          for (const attr of el.getAttributeNames()) {
            for (const [, ref] of el.getAttribute(attr)!.matchAll(/url\(#([^)]+)\)/g)) expect(own.has(ref!), `${where}: ${ref}`).toBe(true);
          }
        }
      }
    };
    check('picker');
    click(root.querySelector('.card.sparkle'));
    check('hub');
    click(root.querySelector('.tile'));
    for (const value of [3, 2]) {
      for (let i = 0; i < 400 && !padButton(root, value); i++) await vi.advanceTimersByTimeAsync(10);
      check('question');
      click(padButton(root, value));
    }
    check('celebration');
    for (let i = 0; i < 400 && !root.querySelector('.play-break'); i++) await vi.advanceTimersByTimeAsync(10);
    check('play break');
    click(root.querySelector('.continue'));
    for (const value of [1, 4]) {
      for (let i = 0; i < 400 && !padButton(root, value); i++) await vi.advanceTimersByTimeAsync(10);
      click(padButton(root, value));
    }
    for (let i = 0; i < 2000 && !root.querySelector('.art.hatched'); i++) await vi.advanceTimersByTimeAsync(10);
    expect(root.querySelector('.art.hatched')).not.toBeNull();
    check('rest card');
  });

  it('the play break stands in the child’s world, and its floaters are stickers that move with no filter (issue #19)', async () => {
    const plan = () => planOf(qstep(seeQuestion({ count: 3, flashMs: 500 })), { type: 'playBreak' }, qstep(seeQuestion({ count: 1, flashMs: 500 })));
    const { root } = mountApp({ plan });
    click(root.querySelector('.card.rex'));
    click(root.querySelector('.tile'));
    for (const value of [3, 2]) {
      for (let i = 0; i < 400 && !padButton(root, value); i++) await vi.advanceTimersByTimeAsync(10);
      // A question: the child's world, softened under its calm colour (issue #37).
      expect(section(root).dataset.scene).toBe('calm');
      click(padButton(root, value));
    }
    for (let i = 0; i < 400 && !root.querySelector('.play-break'); i++) await vi.advanceTimersByTimeAsync(10);
    expect(section(root).dataset.scene).toBe('world');
    const floaters = [...root.querySelectorAll('.play-break .floater')];
    expect(floaters).toHaveLength(6);
    for (const f of floaters) {
      // Drawn as stickers (the ink outline, the white edge), with the drop as a shape: nothing to recompute as they drift.
      expect(f.innerHTML).toContain(`stroke="${INK}"`);
      expect(f.innerHTML).toMatch(/fill="#fff" stroke="#fff"/);
      expect(f.querySelector('[filter], filter')).toBeNull();
    }
    click(root.querySelector('.continue'));
    for (let i = 0; i < 400 && !padButton(root, 1); i++) await vi.advanceTimersByTimeAsync(10);
    expect(root.querySelector('.play-break')).toBeNull();
    expect(section(root).dataset.scene).toBe('calm');
  });

  it('the world behind a question depends only on the screen, never on the question (issue #37)', async () => {
    // Questions as different as they come: a five frame, two ten frames, ten ten frames with the tens and
    // ones pad, and an equation with no picture. Each is followed from the hub until it waits for an answer.
    const questions = [
      seeQuestion({ count: 3, flashMs: 500 }),
      buildQuestion({ skill: 'k-teens', stage: 'counters', fact: { kind: 'teen', ones: 4 }, flashMs: 500 }),
      buildQuestion({ skill: 'k-see-21-to-50', stage: 'counters', fact: { kind: 'quantity', n: 34 }, flashMs: 500 }),
      buildQuestion({ skill: 'k-see-to-5', stage: 'missing', fact: { kind: 'see', count: 2, target: 5 }, flashMs: 500 }),
    ];
    const seen = new Set<string>();
    const scenes = new Set<string>();
    for (const q of questions) {
      const { root } = mountApp({ plan: () => planOf(qstep(q)) });
      click(root.querySelector('.card.rex'));
      click(root.querySelector('.tile'));
      const sample = () => {
        const s = section(root);
        // Everything that decides the world on screen: the flag, the screen's own style (the calm colour and
        // the profile's), and the scene's drawing (the copy numbers of its ids aside).
        seen.add(`${s.dataset.scene}|${s.getAttribute('style')}`);
        scenes.add(pageMarkup(s.querySelector<HTMLElement>(':scope > .scene')!));
      };
      for (let i = 0; i < 400 && !root.querySelector('.pad:not(.off) .num-btn'); i++) {
        sample();
        await vi.advanceTimersByTimeAsync(10);
      }
      expect(root.querySelector('.pad:not(.off) .num-btn'), q.skill).not.toBeNull();
      sample();
    }
    expect(seen.size).toBe(1);
    expect([...seen][0]).toMatch(/^calm\|/);
    expect(scenes.size).toBe(1);
  });

  it('marks every screen when motion is reduced, so nothing animates', async () => {
    const { root } = mountApp({ reducedMotion: true });
    expect(section(root).dataset.motion).toBe('reduced');
    click(root.querySelector('.card.sparkle'));
    expect(section(root).dataset.motion).toBe('reduced');
    const plain = mountApp({ reducedMotion: false });
    expect(section(plain.root).dataset.motion).toBe('full');
  });
});

/** Every rule in the stylesheet: its selector and its body (inside @media blocks too). */
function rules(text: string): { selector: string; body: string; media: string }[] {
  const out: { selector: string; body: string; media: string }[] = [];
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const walk = (chunk: string, media: string) => {
    let i = 0;
    while (i < chunk.length) {
      const open = chunk.indexOf('{', i);
      if (open < 0) break;
      const head = chunk.slice(i, open).trim();
      // Find the matching close brace.
      let depth = 1;
      let j = open + 1;
      while (j < chunk.length && depth > 0) {
        if (chunk[j] === '{') depth++;
        else if (chunk[j] === '}') depth--;
        j++;
      }
      const inner = chunk.slice(open + 1, j - 1);
      if (head.startsWith('@media')) walk(inner, head);
      else if (!head.startsWith('@keyframes')) out.push({ selector: head, body: inner, media });
      i = j;
    }
  };
  walk(clean, '');
  return out;
}

describe('the stylesheet keeps a question still', () => {
  /** A selector that starts at a screen outside a session: `.hub …`, never `.hub-x` or `.session .hub`. */
  const OUTSIDE = /^\.(picker|hub|rest|grown-up)(?![\w-])/;
  /** In the happy mood (after a right answer, in the play break) only the character and the burst may move. */
  const HAPPY = /^\.screen\[data-mood="happy"\] \.(character|burst)(?![\w-])/;
  /** Pieces that exist only after a right answer or in the play break: whole class names. */
  const AFTER = /\.(celebrate|burst|play-break)(?![\w-])/;
  const allowedMotion = (s: string) => OUTSIDE.test(s) || HAPPY.test(s) || AFTER.test(s) || s === '.split .moving' || s === '.make-ten .moving' || s === '.make-ten .moving > g' || s === '.take-across-ten .moving .piece' || s === '.take-across-ten .moving .shadow';
  const selectors = (r: { selector: string }) => r.selector.split(',').map((s) => s.trim());

  it('every animation is scoped to a place where motion is allowed', () => {
    const animated = rules(css).filter((r) => /animation(-name)?\s*:/.test(r.body) && !/animation\s*:\s*none/.test(r.body));
    expect(animated.length).toBeGreaterThan(0);
    expect(animated.flatMap(selectors).filter((s) => !allowedMotion(s))).toEqual([]);
  });

  it('the scoping test itself rejects session rules that only look allowed', () => {
    for (const s of [
      '.session .hub-tile',
      '.session .rest-x',
      '.session .character',
      '.ff-stage .picture',
      '.celebrated',
      '.screen .character .pose.happy',
      '.screen[data-mood="happy"] .picture',
      '.screen[data-mood="happy"] .pad',
      '.screen[data-mood="happy"] .main',
      '.screen[data-mood="happy"] .characters',
    ]) {
      expect(allowedMotion(s), s).toBe(false);
    }
  });

  it('the play break shows the world at full strength, in stickers, and its sticker buttons (issue #19)', () => {
    const body = (selector: string) => rules(css).filter((r) => selectors(r).includes(selector)).map((r) => r.body).join(';');
    // The scene is the world wherever it stands; only a question's screen washes it (the wash below never matches the play break).
    expect(body('.scene')).toMatch(/background:\s*linear-gradient\(180deg,\s*var\(--sky-top\)/);
    for (const r of rules(css).filter((r) => /\.scene/.test(r.selector) && /\.session/.test(r.selector))) {
      for (const s of selectors(r)) expect(s, s).toMatch(/^\.session:not\(\[data-scene="world"\]\) /);
    }
    // A floater is a white sticker disc: an ink outline and a hard ink drop.
    expect(body('.floater')).toMatch(/border:\s*\d+px solid var\(--sticker-ink\)/);
    expect(body('.floater')).toMatch(/box-shadow:\s*0 \d+px 0 var\(--sticker-ink\)/);
    // Nothing that moves all the time carries a filter.
    for (const r of rules(css).filter((r) => /animation[^;]*infinite/.test(r.body))) expect(r.body, r.selector).not.toMatch(/(^|;)\s*filter\s*:/);
  });

  it('nothing on a session screen eases between states (no transitions)', () => {
    const bad = rules(css)
      .filter((r) => /transition\s*:/.test(r.body) && !/transition\s*:\s*none/.test(r.body))
      .flatMap(selectors)
      .filter((s) => !OUTSIDE.test(s));
    expect(bad).toEqual([]);
  });

  /** A selector that is, or is inside, the picture or the button that carries it. */
  const PICTURE = /\.picture|\.split|\.make-ten|\.take-across-ten|\.frames|\.ff-stage|\.bb-stage|\.mtm-stage|\[data-present\]|\.split-tap/;
  const movesOnPress = (selector: string, body: string) => /:active/.test(selector) && /transform|translate|scale|rotate|top\s*:|margin/.test(body) && PICTURE.test(selector);

  it('the maths picture is never moved by a press (only controls press down)', () => {
    const bad = rules(css)
      .flatMap((r) => selectors(r).map((s) => [s, r.body] as const))
      .filter(([s, body]) => movesOnPress(s, body))
      .map(([s]) => s);
    expect(bad).toEqual([]);
  });

  it('the press check itself catches the button that carries the picture', () => {
    for (const s of ['[data-present]:active', '.split-tap:active', '.split-tap:active .picture', '.bb-stage button:active']) {
      expect(movesOnPress(s, 'transform: translateY(4px)'), s).toBe(true);
    }
    expect(movesOnPress('.num-btn:active', 'transform: translateY(5px)')).toBe(false);
  });

  it('reduced motion, from the device or the app, turns every animation off', () => {
    const off = rules(css).filter((r) => /animation\s*:\s*none\s*!important/.test(r.body));
    expect(off.some((r) => r.media.includes('prefers-reduced-motion') && r.selector.includes('*'))).toBe(true);
    expect(off.some((r) => r.selector.includes('[data-motion="reduced"]') && r.selector.includes('*'))).toBe(true);
  });
});

/** WCAG relative luminance and contrast ratio, as the game registry's test measures a game's name. */
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

// The flat colour is still what a question's world is washed with, and what the pad stands on (issue #37).
describe('contrast on the flat question screens (issue #19)', () => {
  const cssInk = /--ink:\s*(#[0-9a-f]{6})/i.exec(css)![1]!;
  const calm = [dinosaurs, unicorns].map((t) => [t.id, t.world.calm] as const);

  it('the flat colours are the two the owner chose', () => {
    expect(calm).toEqual([
      ['dinosaurs', '#fff6e4'],
      ['unicorns', '#fdf0f5'],
    ]);
  });

  it.each(calm)('%s: the ink reads as text does on the game name pills (at least 7:1)', (_id, flat) => {
    expect(contrast(INK, flat)).toBeGreaterThanOrEqual(7);
    expect(contrast(cssInk, flat)).toBeGreaterThanOrEqual(7);
  });

  // The app has no contrast limit of its own for counters or other pictures: these hold the tens and
  // ones colours to WCAG's 3:1 for graphical objects (1.4.11). Neither colour is text on this colour.
  it.each(calm)('%s: the tens and ones colours stand out from it as pictures (at least 3:1)', (_id, flat) => {
    expect(contrast(TENS_COLOUR, flat)).toBeGreaterThanOrEqual(3);
    expect(contrast(ONES_COLOUR, flat)).toBeGreaterThanOrEqual(3);
  });
});

describe('the world behind a question (owner’s decision from the live site, issue #37)', () => {
  const all = rules(css);
  const selectorsOf = (r: { selector: string }) => r.selector.split(',').map((s) => s.trim());
  const body = (selector: string) => all.filter((r) => selectorsOf(r).includes(selector)).map((r) => r.body).join(';');
  const ON_A_QUESTION = '.session:not([data-scene="world"])';
  const WASH = `${ON_A_QUESTION} .scene::after`;
  const BAND = `${ON_A_QUESTION} .scene::before`;
  /** The world's strength on a question: the wash's opacity, 1 the flat colour, 0 the hub's world. */
  const wash = () => Number(/--world-wash\s*:\s*([\d.]+)\s*[;}]/.exec(body('.session'))?.[1]);

  it('shows the child’s world on a question screen: no rule hides or fades the scene’s layers', () => {
    const layerRules = all.filter((r) => /\.layer\b/.test(r.selector));
    expect(layerRules.length).toBeGreaterThan(0);
    for (const r of layerRules) expect(r.body, r.selector).not.toMatch(/display\s*:\s*none|visibility\s*:\s*hidden|opacity|filter/);
  });

  it('softens it under a wash of the calm colour, its strength one variable (--world-wash), set once', () => {
    const setting = all.filter((r) => /--world-wash\s*:/.test(r.body));
    expect(setting.map((r) => [r.selector, r.media])).toEqual([['.session', '']]);
    expect(body(WASH)).toMatch(/inset\s*:\s*0/);
    expect(body(WASH)).toMatch(/background\s*:\s*var\(--calm\b/);
    expect(body(WASH)).toMatch(/opacity\s*:\s*var\(--world-wash\)/);
    // Soft: the world is there, and paler than on the hub.
    expect(wash()).toBeGreaterThan(0);
    expect(wash()).toBeLessThan(1);
    // Nothing else changes how strong the world is: no other opacity or filter on the scene or anything in it.
    for (const r of all.filter((r) => /\.scene\b/.test(r.selector) && !selectorsOf(r).includes(WASH))) {
      expect(r.body, r.selector).not.toMatch(/opacity|filter|--world-wash/);
    }
  });

  it('keeps the scene still: nothing in it, or on it, animates or eases', () => {
    for (const r of all.filter((r) => /\.scene\b/.test(r.selector))) expect(r.body, r.selector).not.toMatch(/animation|transition/);
  });

  it('stands the pad on the calm colour: from the pad’s top down nothing of the world shows, over every layer', () => {
    const band = body(BAND);
    expect(band).toMatch(/bottom\s*:\s*0/);
    expect(band).toMatch(/z-index\s*:\s*1/);
    expect(band).toMatch(/background\s*:\s*linear-gradient\(to top,\s*var\(--calm[^)]*\)\s*var\(--char-bottom\),\s*transparent\)/);
    // --char-bottom is at or above the pad's top for every pad: the pad's height (pad-layout.test.ts: 10 px
    // above one row of 88 px keys, one of 104 px, two of 76 px with an 8 px gap) and the screen's 12 px under it.
    const charBottom = (selector: string) => Number(/--char-bottom\s*:\s*(\d+)px/.exec(body(selector))?.[1]);
    for (const [selector, padHeight] of [
      ['.session', 10 + 88],
      ['.session:has(.pad[data-size="6"])', 10 + 104],
      ['.session:has(.pad[data-size="21"])', 10 + 2 * 76 + 8],
      ['.session:has(.tens-ones-pad)', 10 + 2 * 76 + 8],
    ] as const) {
      expect(charBottom(selector), selector).toBeGreaterThanOrEqual(padHeight + 12);
    }
  });

  it('leaves out scenery drawn for the world only (dots that could pass for counters)', () => {
    expect(body(`${ON_A_QUESTION} .scene .play-only`)).toMatch(/display\s*:\s*none/);
  });

  it('puts the picture back on its opaque white panel, with its edge, its box as before', () => {
    const panel = body('.picture');
    expect(panel).toMatch(/background\s*:\s*var\(--panel\)/);
    expect(/--panel\s*:\s*(#[0-9a-f]{6})/i.exec(css)?.[1]).toBe('#ffffff');
    expect(panel).toMatch(/box-shadow\s*:\s*var\(--panel-edge\)/);
    // Its box: the same padding and border width as before the restyle and through it.
    expect(panel).toMatch(/padding\s*:\s*18px/);
    expect(panel).toMatch(/border\s*:\s*4px solid/);
    // No rule anywhere makes a picture's panel see-through or takes its edge away, on any screen or game.
    const pictureRules = all.filter((r) => /\.picture(?![\w-])/.test(r.selector));
    expect(pictureRules.length).toBeGreaterThan(5);
    for (const r of pictureRules) expect(r.body, r.selector).not.toMatch(/transparent|background\s*:\s*none|box-shadow\s*:\s*none|opacity|border-color/);
  });

  describe('contrast over the softened world', () => {
    /** `colour` seen through the wash: the calm colour at the wash's strength over it. */
    const washed = (colour: string, calm: string) => {
      const [c, w] = [channels(colour), channels(calm)];
      return `#${c.map((v, i) => Math.round((w[i]! * wash() + v * (1 - wash())) * 255).toString(16).padStart(2, '0')).join('')}`;
    };
    const coloursOf = (...markup: string[]) => [...new Set([...markup.join(' ').matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase()))];
    /** Every colour the world shows on a question: the sky and every layer, less what is drawn for the world only. */
    const worldOnAQuestion = (t: typeof dinosaurs) => {
      const w = t.world;
      const ground = w.ground.replace(/<g class="play-only">[\s\S]*?<\/g>/g, '');
      return coloursOf(...w.sky, w.heavens, w.far, w.farBase ?? '', ground, w.left, w.right).map((c) => washed(c, w.calm));
    };
    /** What the top bar stands on: the sky and the heavens (sun, clouds). */
    const topOnAQuestion = (t: typeof dinosaurs) => coloursOf(...t.world.sky, t.world.heavens).map((c) => washed(c, t.world.calm));
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!));
    const themes = [dinosaurs, unicorns].map((t) => [t.id, t] as const);

    it.each(themes)('%s: no colour of the softened world comes near the tens or ones colours', (_id, t) => {
      const colours = worldOnAQuestion(t);
      expect(colours.length).toBeGreaterThan(5);
      expect(colours.filter((c) => apart(c, TENS_COLOUR) < 70 || apart(c, ONES_COLOUR) < 70)).toEqual([]);
    });

    it.each(themes)('%s: the ink (icons, the character’s and the celebration card’s outlines) reads over every part of it (at least 4.5:1)', (_id, t) => {
      for (const c of worldOnAQuestion(t)) expect(contrast(INK, c), c).toBeGreaterThanOrEqual(4.5);
    });

    it.each(themes)('%s: the name tag stands out from every area of the sky it sits in (at least 3:1)', (_id, t) => {
      // The ink's own lines (a cloud's outline, washed to a mid grey) are thin lines, not areas: the solid pill is never hidden by one.
      const areas = topOnAQuestion(t).filter((c) => c !== washed(INK, t.world.calm));
      expect(areas.length).toBeGreaterThan(2);
      for (const c of areas) expect(contrast(t.profileColour, c), c).toBeGreaterThanOrEqual(3);
    });

    it('the tens and ones colours stand out from the white panel they sit on (at least 3:1)', () => {
      expect(contrast(TENS_COLOUR, '#ffffff')).toBeGreaterThanOrEqual(3);
      expect(contrast(ONES_COLOUR, '#ffffff')).toBeGreaterThanOrEqual(3);
    });
  });
});

describe('the picker in stickers, like the hub (issue #19)', () => {
  const body = (selector: string) => rules(css).filter((r) => r.selector.split(',').map((x) => x.trim()).includes(selector)).map((r) => r.body).join(';');
  /** The shadows that have a blur or a see-through colour: the old soft look. */
  const soft = (text: string) =>
    [...text.matchAll(/(?:box|text)-shadow\s*:([^;]*)/g)].flatMap((m) => m[1]!.split(/,(?![^(]*\))/)).filter((x) => /var\(--glow\)|var\(--lift\)|rgba\(|\d+px \d+px \d+px/.test(x));

  it('each card is a white sticker: an ink outline and a hard ink drop, the window inset with its own ink line', () => {
    expect(body('.card')).toMatch(/border:\s*\d+px solid var\(--sticker-ink\)/);
    expect(body('.card')).toMatch(/box-shadow:\s*0 \d+px 0 var\(--sticker-ink\)/);
    expect(soft(body('.card'))).toEqual([]);
    expect(body('.card .window::after')).toMatch(/box-shadow:\s*inset 0 0 0 \d+px var\(--sticker-ink\)/);
    for (const sel of ['.card .window', '.card[data-stands="deeper"] .window', '.card[data-stands="lighter"] .window']) {
      expect(body(sel), sel).not.toMatch(/gradient/);
    }
    // The child's name on a pill in their colour, outlined in the ink, like the name tag.
    expect(body('.card .nick')).toMatch(/background:\s*var\(--profile\)/);
    expect(body('.card .nick')).toMatch(/border:\s*\d+px solid var\(--sticker-ink\)/);
    expect(soft(body('.card .nick'))).toEqual([]);
  });

  it('the title is in sticker letters: an ink outline, a white edge and a hard drop, no soft shadow', () => {
    for (const sel of ['.picker .title-top', '.picker .title-big span']) {
      expect(body(sel), sel).toMatch(/var\(--sticker-ink\)/);
      expect(soft(body(sel)), sel).toEqual([]);
    }
  });
});

describe('the far land reaches down behind the hills', () => {
  const decl = (selector: string) => rules(css).find((r) => r.selector === selector)?.body ?? '';
  const pct = (body: string, prop: string) => Number(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([\\d.]+)%?\\s*(?:;|$)`).exec(body)?.[1]);

  it('the far land’s foot starts where the far layer ends and runs to the bottom, at any size', () => {
    // Both are set in percent of the scene's height, so this holds at every aspect ratio.
    const far = decl('.scene .far');
    const foot = decl('.scene .far-foot');
    expect(pct(far, 'bottom')).toBeGreaterThan(0);
    expect(pct(foot, 'bottom')).toBe(0);
    // One percent of overlap, so no hairline shows between the two.
    expect(pct(foot, 'height')).toBe(pct(far, 'bottom') + 1);
  });

  it('every themed screen draws the foot, in the world’s own base colour, behind the ground', () => {
    vi.useFakeTimers();
    const { root } = mountApp();
    expect(root.querySelector('.picker .scene .far-foot')).toBeNull(); // the picker's world has no far land
    click(root.querySelector('.card.sparkle'));
    const layers = [...root.querySelectorAll('.hub .scene > .layer')].map((e) => e.className);
    expect(layers.indexOf('layer far-foot')).toBe(layers.indexOf('layer far') + 1);
    expect(layers.indexOf('layer ground')).toBeGreaterThan(layers.indexOf('layer far-foot'));
    expect(root.querySelector<HTMLElement>('.hub .scene .far-foot')!.getAttribute('style')).toMatch(/background:\s*#[0-9a-f]{6}/i);
    vi.useRealTimers();
  });
});

describe('the burst’s colours', () => {
  const hueGap = (a: string, b: string) => {
    const d = Math.abs(hexToHsl(a)[0] - hexToHsl(b)[0]);
    return Math.min(d, 360 - d);
  };

  it('stay clear of the tens and ones colours (white aside)', () => {
    for (const c of CONFETTI.filter((c) => c !== '#ffffff')) {
      expect(hueGap(c, TENS_COLOUR), c).toBeGreaterThanOrEqual(40);
      expect(hueGap(c, ONES_COLOUR), c).toBeGreaterThanOrEqual(40);
    }
  });
});
