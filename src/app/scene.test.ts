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
import { buildQuestion, createMemoryStorage, type QuestionSpec } from '../engine';
import { click, mountApp, padButton, pageMarkup, planOf, questionStep, seeQuestion, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'styles.css'), 'utf8');
/** The phone layouts (app.md Interpretation 61): held to the same motion rules as the app's own stylesheet. */
const phoneCss = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'phone.css'), 'utf8');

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
    // And the ink its faded world's outlines take behind a question (Interpretation 71).
    expect(section(root).style.getPropertyValue('--faded-ink')).toBe(dinosaurs.world.fadedInk);
  });

  it('the character stays calm while a question is asked and answered, and cheers with the celebration', async () => {
    const { root } = mountApp({ plan: () => planOf(questionStep(seeQuestion({ count: 3, flashMs: 500 })), questionStep(seeQuestion({ count: 1, flashMs: 500 }))) });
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
    const plan = () => planOf(questionStep(seeQuestion({ count: 3, flashMs: 500 })), { type: 'playBreak' }, questionStep(seeQuestion({ count: 1, flashMs: 500 })));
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
    const plan = () => planOf(questionStep(seeQuestion({ count: 3, flashMs: 500 })), { type: 'playBreak' }, questionStep(seeQuestion({ count: 1, flashMs: 500 })));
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

  it('the world behind a question depends only on the screen, never on the question or its state (issue #37)', async () => {
    // Every part of a question has data-scene "calm": while it is presented, flashed and asked, after a wrong
    // answer (the help, Make-ten mover's work card), in the celebration and while it moves on. Only the play
    // break is "world". The screen's style and the scene's drawing never change with the question either.
    // Questions as different as they come, each followed from the hub to the end of its session (the rest
    // card), through a wrong answer where it has one: a five frame, two ten frames (a teen), an equation with
    // no picture, ten ten frames with the tens and ones pad (followed until it is asked), and Make-ten
    // mover's 8 + 5 with its work card.
    const seen = new Map<string, Set<string>>();
    const scenes = new Map<string, Set<string>>();
    const states = new Set<string>();
    const follow = async (root: HTMLElement, world: string, answers: readonly number[] | null) => {
      const sample = () => {
        const s = root.querySelector<HTMLElement>('.screen.session');
        if (!s) return false;
        // Everything that decides the world on screen: the flag, the screen's own style (the calm colour and
        // the profile's), and the scene's drawing (the copy numbers of its ids aside).
        if (!seen.has(world)) [seen, scenes].forEach((m) => m.set(world, new Set()));
        seen.get(world)!.add(`${s.dataset.scene}|${s.getAttribute('style')}`);
        scenes.get(world)!.add(pageMarkup(s.querySelector<HTMLElement>(':scope > .scene')!));
        if (s.querySelector('.celebrate')) states.add(`${world}: celebration`);
        if (s.querySelector('.numerals.with-work .work:not(.place)')) states.add(`${world}: work card`);
        return true;
      };
      const left = answers ? [...answers] : null;
      const key = (v: number) => root.querySelector<HTMLElement>(`.pad:not(.off) .num-btn[data-value="${v}"]`);
      for (let i = 0; i < 3000 && sample(); i++) {
        if (left === null && root.querySelector('.pad:not(.off) .num-btn')) return;
        if (left && left.length > 0 && !root.querySelector('.celebrate') && key(left[0]!)) {
          states.add(`${world}: asked`);
          click(key(left.shift()!));
        }
        await vi.advanceTimersByTimeAsync(10);
      }
      expect(left, `${world}: every answer given`).toEqual([]);
      expect(root.querySelector('.screen.session'), `${world}: the session ended`).toBeNull();
    };
    const teen = buildQuestion({ skill: 'k-teens', stage: 'counters', fact: { kind: 'teen', ones: 4 }, flashMs: 500 });
    const flash: [QuestionSpec, readonly number[] | null][] = [
      [seeQuestion({ count: 3, flashMs: 500 }), [4, 3, 2]],
      [teen, [teen.expected[0]! - 1, ...teen.expected]],
      [buildQuestion({ skill: 'k-see-to-5', stage: 'missing', fact: { kind: 'see', count: 2, target: 5 }, flashMs: 500 }), [2, 3]],
      [buildQuestion({ skill: 'k-see-21-to-50', stage: 'counters', fact: { kind: 'quantity', n: 34 }, flashMs: 500 }), null],
    ];
    for (const [q, answers] of flash) {
      const { root } = mountApp({ plan: () => planOf(questionStep(q)) });
      click(root.querySelector('.card.rex'));
      click(root.querySelector('.tile'));
      await follow(root, 'rex', answers);
    }
    // Make-ten mover: 2 fills the ten; 12 is a wrong total, so the work card joins; then 13.
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
    const add = buildQuestion({ skill: 'g1-add-across-10', stage: 'counters', fact: { kind: 'add', a: 8, b: 5 }, flashMs: 500 });
    const { root } = mountApp({ storage, games: ['flash-frame', 'bond-builder', 'make-ten-mover'], plan: () => ({ game: 'make-ten-mover', steps: [questionStep(add)] }) });
    click(root.querySelector('.card.sparkle'));
    click(root.querySelector('.tile[data-game="make-ten-mover"]'));
    await follow(root, 'sparkle', [2, 12, 13]);

    expect([...states].sort()).toEqual(['rex: asked', 'rex: celebration', 'sparkle: asked', 'sparkle: celebration', 'sparkle: work card']);
    for (const world of ['rex', 'sparkle']) {
      expect(seen.get(world)!.size, world).toBe(1);
      expect([...seen.get(world)!][0], world).toMatch(/^calm\|/);
      expect(scenes.get(world)!.size, world).toBe(1);
    }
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
  /** The app's stylesheet and the phone's, which adds one animation: Bond builder's part sliding up out of a stacked split. */
  const sheet = `${css}\n${phoneCss}`;
  /** A selector that starts at a screen outside a session (My sky among them): `.hub …`, never `.hub-x` or `.session .hub`. */
  const OUTSIDE = /^\.(picker|hub|rest|grown-up|flight|my-sky)(?![\w-])/;
  /** In the happy mood (after a right answer, in the play break) only the character and the burst may move. */
  const HAPPY = /^\.screen\[data-mood="happy"\] \.(character|burst)(?![\w-])/;
  /** Pieces that exist only after a right answer or in the play break: whole class names. */
  const AFTER = /\.(celebrate|burst|play-break)(?![\w-])/;
  const allowedMotion = (s: string) => OUTSIDE.test(s) || HAPPY.test(s) || AFTER.test(s) || s === '.split .moving' || s === '.picture.stacked .split .moving' || s === '.make-ten .moving' || s === '.make-ten .moving > g' || s === '.picture.shift-ten .moving' || s === '.picture.shift-ten .moving > g' || s === '.picture.ten-pair .moving' || s === '.picture.ten-pair .moving > g' || s === '.take-across-ten .moving .piece' || s === '.take-across-ten .moving .shadow' || s === '.take-across-ten .moving' || s === '.make-ten-mover .picture .held' || s === '.br-board[data-mode="cross"] .br-walker'; // the last only after a bridge fits
  const selectors = (r: { selector: string }) => r.selector.split(',').map((s) => s.trim());

  it('every animation is scoped to a place where motion is allowed', () => {
    const animated = rules(sheet).filter((r) => /animation(-name)?\s*:/.test(r.body) && !/animation\s*:\s*none/.test(r.body));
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
    const body = (selector: string) => rules(sheet).filter((r) => selectors(r).includes(selector)).map((r) => r.body).join(';');
    // The scene is the world wherever it stands; only a question's screen washes it (the wash below never matches the play break).
    expect(body('.scene')).toMatch(/background:\s*linear-gradient\(180deg,\s*var\(--sky-top\)/);
    for (const r of rules(sheet).filter((r) => /\.scene/.test(r.selector) && /\.session/.test(r.selector))) {
      for (const s of selectors(r)) expect(s, s).toMatch(/^\.session:not\(\[data-scene="world"\]\) /);
    }
    // A floater is a white sticker disc: an ink outline and a hard ink drop.
    expect(body('.floater')).toMatch(/border:\s*\d+px solid var\(--sticker-ink\)/);
    expect(body('.floater')).toMatch(/box-shadow:\s*0 \d+px 0 var\(--sticker-ink\)/);
    // Nothing that moves all the time carries a filter.
    for (const r of rules(sheet).filter((r) => /animation[^;]*infinite/.test(r.body))) expect(r.body, r.selector).not.toMatch(/(^|;)\s*filter\s*:/);
  });

  /**
   * Steady scale's beam, pans, stands and pointer: the scale is let go, and seen to move, only after the verdict, after the
   * missing number, or as help (docs/teaching/steady-scale.md, "Throughout"; the view sets the new state once the drawing is
   * on the page, src/games/steady-scale/view.ts). Exactly these selectors; reduced motion stops them.
   */
  const LET_GO = ['.ss-scale .balance-beam', '.ss-scale .balance-pan', '.ss-scale .balance-stand', '.ss-scale .balance-pointer'];

  it('nothing on a session screen eases between states (no transitions), but the scale let go', () => {
    const bad = rules(sheet)
      .filter((r) => /transition\s*:/.test(r.body) && !/transition\s*:\s*none/.test(r.body))
      .flatMap(selectors)
      .filter((s) => !OUTSIDE.test(s) && !LET_GO.includes(s));
    expect(bad).toEqual([]);
  });

  it('the scale let go eases only its moves and its fades (transform, opacity), never with !important', () => {
    // The beam, pans and pointer move or fade; the plate's mark changes its fill at once (src/pictures/balance.ts), unanimated.
    const eased = rules(sheet).filter((r) => /transition\s*:/.test(r.body) && selectors(r).some((s) => LET_GO.includes(s)));
    expect(new Set(eased.flatMap(selectors).filter((s) => LET_GO.includes(s)))).toEqual(new Set(LET_GO));
    for (const r of eased) {
      const declared = [...r.body.matchAll(/(?:^|;)\s*(transition(?:-property)?)\s*:\s*([^;]+)/g)];
      expect(declared.map((d) => d[1]), r.selector).toEqual(['transition']);
      for (const [, , value] of declared) {
        expect(value, r.selector).not.toMatch(/!important/);
        const properties = value!.split(/,(?![^(]*\))/).map((t) => t.trim().split(/\s+/)[0]);
        for (const property of properties) expect(['transform', 'opacity'], `${r.selector}: ${property}`).toContain(property);
      }
    }
  });

  /** A selector that is, or is inside, the picture or the button that carries it. */
  const PICTURE = /\.picture|\.split|\.make-ten|\.take-across-ten|\.frames|\.ff-stage|\.bb-stage|\.mtm-stage|\[data-present\]|\.split-tap/;
  const movesOnPress = (selector: string, body: string) => /:active/.test(selector) && /transform|translate|scale|rotate|top\s*:|margin/.test(body) && PICTURE.test(selector);

  it('the maths picture is never moved by a press (only controls press down)', () => {
    const bad = rules(sheet)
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
    // These two rules, on every element, are what stop every move and the highlighted group's rise (`.held`)
    // with reduced motion; no rule of a picture's own is needed or relied on.
    // Each stops transitions too: the scale let go is the one thing on a session screen that eases (LET_GO above), and its
    // transitions are not !important, so these rules, on every element, hold its beam, pans, stands and pointer still.
    const off = rules(sheet).filter((r) => /animation\s*:\s*none\s*!important/.test(r.body) && /transition\s*:\s*none\s*!important/.test(r.body));
    const everyElement = (r: { selector: string }, scope: string) => selectors(r).includes(`${scope}*`.trim());
    expect(off.some((r) => r.media.includes('prefers-reduced-motion') && everyElement(r, ''))).toBe(true);
    expect(off.some((r) => everyElement(r, '[data-motion="reduced"] '))).toBe(true);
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

/**
 * Throws on any colour in theme markup that is not written as #rrggbb (a 3- or 8-digit hex, rgb(), hsl(), a
 * named colour), so a colour check can never skip one silently. `none` and a gradient's url() are not colours.
 */
function assertReadableColours(markup: string): void {
  if (/^#[0-9a-f]{6}$/i.test(markup.trim())) return;
  const values = [...markup.matchAll(/\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*(?:=\s*"([^"]*)"|:\s*([^;"]+))/g)].map((m) => (m[1] ?? m[2]!).trim());
  for (const v of values) if (!/^(#[0-9a-f]{6}|none|url\(#[^)]+\))$/i.test(v)) throw new Error(`a colour the checks cannot read: ${v}`);
  if (/rgba?\(|hsla?\(|#[0-9a-f]{3,4}(?![0-9a-f])|#[0-9a-f]{8}(?![0-9a-f])/i.test(markup)) throw new Error(`a colour the checks cannot read in: ${markup.slice(0, 80)}`);
  if (!/[<"=]/.test(markup) && markup.trim() !== '') throw new Error(`not a colour: ${markup}`);
}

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

describe('the world behind a question (owner’s decisions from the live site, issue #37; app.md Interpretation 56)', () => {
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
    // "Soft", the owner's pick from pictures (2026-11-12): the world is there, and paler than on the hub.
    expect(wash()).toBe(0.6);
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
    expect(band).toMatch(/background\s*:\s*linear-gradient\(to top,\s*var\(--calm[^)]*\)\s*var\(--band\),\s*transparent\)/);
    expect(band).toMatch(/height\s*:\s*calc\(var\(--band\) \+ \d+px\)/);
    // The band's flat part reaches above the pad's top, the safe-area inset included, with room to spare.
    // The pad's top, from the screen's bottom edge: the screen's bottom padding (12 px and the inset,
    // --pad-b) and the pad's height (pad-layout.test.ts: 10 px above one row of 88 px keys, one of 104 px,
    // two of 76 px with an 8 px gap).
    // padding: top right bottom left; the third is the bottom.
    const side = String.raw`calc\(\d+px \+ var\(--pad-\w\)\)`;
    expect(new RegExp(String.raw`padding\s*:\s*${side}\s+${side}\s+(${side})`).exec(body('.screen'))?.[1]).toBe('calc(12px + var(--pad-b))');
    const flat = /--band\s*:\s*calc\(var\(--char-bottom\) \+ var\(--pad-b\) \+ (\d+)px\)/.exec(band);
    expect(flat, 'the band is --char-bottom and the inset, and a margin').not.toBeNull();
    const charBottom = (selector: string) => Number(/--char-bottom\s*:\s*(\d+)px/.exec(body(selector))?.[1]);
    for (const [selector, padHeight] of [
      ['.session', 10 + 88],
      ['.session:has(.pad[data-size="6"])', 10 + 104],
      ['.session:has(.pad[data-size="21"])', 10 + 2 * 76 + 8],
      ['.session:has(.tens-ones-pad)', 10 + 2 * 76 + 8],
    ] as const) {
      // Both sides hold the same inset, so it cancels: what is left is the margin above the pad's top.
      const bandTop = charBottom(selector) + Number(flat![1]);
      const padTop = 12 + padHeight;
      expect(bandTop - padTop, selector).toBeGreaterThanOrEqual(12);
    }
  });

  it('stands the character above the pad whatever the safe-area inset (issue #45)', () => {
    // The pad rises with the inset (the screen's bottom padding holds --pad-b), so the character must too:
    // its bottom is --char-bottom and the inset, and nothing else. With no inset it is where it always was.
    // Every rule that can set `bottom` on a question screen's character: any selector naming `.session`
    // whose last compound is the character itself.
    const onTheCharacter = (s: string) => /\.session\b/.test(s) && /\.character$/.test(s.trim().split(/\s*[\s>+~]\s*/).at(-1)!);
    const bottoms = all.flatMap((r) =>
      selectorsOf(r).filter(onTheCharacter).flatMap((s) =>
        [...r.body.matchAll(/(?:^|;)\s*bottom\s*:\s*([^;]+?)\s*(?=;|$)/g)].map((m) => [s, m[1]!] as const),
      ),
    );
    expect(bottoms.length, 'the character has a bottom rule').toBeGreaterThan(0);
    for (const [s, value] of bottoms) {
      expect(value, s).toMatch(/^calc\(/);
      expect(value, s).toMatch(/var\(\s*--char-bottom\s*\)/);
      expect(value, s).toMatch(/var\(\s*--pad-b\s*\)/);
    }
    // And --char-bottom, measured from the screen's bottom edge less the inset, is at or above the pad's top
    // for every pad (the same pad heights as the band's test), so the inset cancels on both sides.
    const charBottom = (selector: string) => Number(/--char-bottom\s*:\s*(\d+)px/.exec(body(selector))?.[1]);
    for (const [selector, padHeight] of [
      ['.session', 10 + 88],
      ['.session:has(.pad[data-size="6"])', 10 + 104],
      ['.session:has(.pad[data-size="21"])', 10 + 2 * 76 + 8],
      ['.session:has(.tens-ones-pad)', 10 + 2 * 76 + 8],
    ] as const) {
      expect(charBottom(selector) - (12 + padHeight), selector).toBeGreaterThanOrEqual(0);
    }
  });

  it('leaves out scenery drawn for the world only (dots that could pass for counters)', () => {
    expect(body(`${ON_A_QUESTION} .scene .play-only`)).toMatch(/display\s*:\s*none/);
  });

  it('puts the picture back on its opaque white panel, with its edge, its box as before', () => {
    const panel = body('.picture');
    expect(panel).toMatch(/background\s*:\s*var\(--panel\)/);
    expect(/--panel\s*:\s*(#[0-9a-f]{6})/i.exec(css)?.[1]).toBe('#ffffff');
    // Its edge, since Interpretation 69: a sticker's, an ink outline over a hard ink drop, with no soft shadow.
    expect(panel).toMatch(/border\s*:\s*4px solid var\(--sticker-ink\)/);
    expect(panel).toMatch(/box-shadow\s*:\s*var\(--sticker-drop\)/);
    expect(/--sticker-drop\s*:\s*0 \d+px 0 var\(--sticker-ink\)\s*;/.exec(css)).not.toBeNull();
    // Its box: the same padding and border width as before the restyle and through it.
    expect(panel).toMatch(/padding\s*:\s*18px/);
    expect(panel).toMatch(/border\s*:\s*4px solid/);
    // No rule anywhere makes the panel itself see-through or takes its edge away, on any screen or in any game:
    // every rule whose selector lands on the panel (`.picture`, `.session .picture`, a game's `.picture.x`, or a
    // pseudo-element of it). Pieces inside the panel (a game's tap halves, its drawing) are not the panel.
    const onThePanel = all.flatMap((r) => selectorsOf(r).filter(targetsThePanel).map((s) => [s, r.body] as const));
    expect(onThePanel.map(([s]) => s)).toEqual(expect.arrayContaining(['.picture', '.picture.compare']));
    for (const [s, b] of onThePanel) expect(b, s).not.toMatch(/transparent|background(-color)?\s*:(?!\s*var\(--panel\))|box-shadow\s*:\s*none|opacity|border-color|visibility\s*:\s*hidden|display\s*:\s*none/);
  });

  /** Whether a selector lands on a picture's panel itself: its last compound (outside :has() and :not()) is a `.picture`. */
  const targetsThePanel = (selector: string) => {
    let s = selector;
    while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, '');
    const last = s.trim().split(/\s*[\s>+~]\s*/).at(-1)!;
    return /\.picture(?![\w-])/.test(last) && !/\.picture\.room\b/.test(last);
  };

  it('the panel check itself tells the panel from what is inside it or next to it', () => {
    for (const s of ['.picture', '.session .picture', '.picture.compare', '.mtm-stage .picture', '.bb-stage.written-bond .picture', '.session:not([data-scene="world"]) .picture::after']) {
      expect(targetsThePanel(s), s).toBe(true);
    }
    for (const s of ['.picture.compare .choice', '.picture svg', '.picture.ten-frame svg', '.ff-stage:not(.written):has(.picture.two-ten-frames)', '.picture.room *', '.split-tap', '.picturebook']) {
      expect(targetsThePanel(s), s).toBe(false);
    }
  });

  describe('contrast over the softened world', () => {
    /** `colour` seen through the wash: the calm colour at the wash's strength over it. */
    const washed = (colour: string, calm: string) => {
      const [c, w] = [channels(colour), channels(calm)];
      return `#${c.map((v, i) => Math.round((w[i]! * wash() + v * (1 - wash())) * 255).toString(16).padStart(2, '0')).join('')}`;
    };
    const coloursOf = (...markup: string[]) => {
      for (const m of markup) assertReadableColours(m);
      return [...new Set([...markup.join(' ').matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase()))];
    };
    /** A layer as a question draws it: its ink outlines in the world's faded ink (the rule below, Interpretation 71). */
    const asOnAQuestion = (t: typeof dinosaurs, markup: string) => markup.replaceAll(`stroke="${INK}"`, `stroke="${t.world.fadedInk}"`);
    /** Every colour the world shows on a question: the sky and every layer, less what is drawn for the world only. */
    const worldOnAQuestion = (t: typeof dinosaurs) => {
      const w = t.world;
      const ground = w.ground.replace(/<g class="play-only">[\s\S]*?<\/g>/g, '');
      const layers = [w.heavens, w.far, w.farBase ?? '', ground, w.left, w.right].map((m) => asOnAQuestion(t, m));
      return coloursOf(...w.sky, ...layers).map((c) => washed(c, w.calm));
    };
    /** What the top bar stands on: the sky and the heavens (sun, clouds). */
    const topOnAQuestion = (t: typeof dinosaurs) => coloursOf(...t.world.sky, asOnAQuestion(t, t.world.heavens)).map((c) => washed(c, t.world.calm));
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!));
    const themes = [dinosaurs, unicorns].map((t) => [t.id, t] as const);

    it('the colour reader fails loudly on a colour it cannot read, rather than skip it', () => {
      for (const bad of ['<circle fill="#a3c"/>', '<path stroke="rgb(1, 2, 3)"/>', '<rect fill="purple"/>', '<g style="fill: hsl(10 50% 50%)"/>', '<stop stop-color="#7a3fc2cc"/>', 'teal']) {
        expect(() => coloursOf(bad), bad).toThrow();
      }
      expect(coloursOf('#7fd3ff', '<path fill="none" stroke="#2b2340"/><g fill="url(#x-1)"/>')).toEqual(['#7fd3ff', '#2b2340']);
    });

    it.each(themes)('%s: no round shape shown on a question is near the tens or ones colours, at any strength of the world', (_id, t) => {
      // Unwashed: the guard holds even at full strength. A circle, or an ellipse no more than a third longer
      // than it is wide, could be read as a counter; its fill keeps the same distance as every scene colour.
      const w = t.world;
      const layers = [w.heavens, w.far, w.ground.replace(/<g class="play-only">[\s\S]*?<\/g>/g, ''), w.left, w.right];
      const round = layers.flatMap((m) => [...m.matchAll(/<(circle|ellipse)\b[^>]*>/g)].map((x) => x[0]));
      const near = round.filter((shape) => {
        const rx = Number(/\b(?:r|rx)="([\d.]+)"/.exec(shape)?.[1]);
        const ry = Number(/\b(?:r|ry)="([\d.]+)"/.exec(shape)?.[1]);
        return Math.max(rx, ry) / Math.min(rx, ry) <= 4 / 3;
      });
      expect(near.length, 'there are round shapes to check (the sun, the blossom puffs)').toBeGreaterThan(0);
      for (const shape of near) {
        const [fill] = coloursOf(/\bfill="([^"]+)"/.exec(shape)?.[1] ?? 'no fill');
        expect(apart(fill!, TENS_COLOUR), shape).toBeGreaterThanOrEqual(70);
        expect(apart(fill!, ONES_COLOUR), shape).toBeGreaterThanOrEqual(70);
      }
    });

    it.each(themes)('%s: no colour of the softened world comes near the tens or ones colours', (_id, t) => {
      const colours = worldOnAQuestion(t);
      expect(colours.length).toBeGreaterThan(5);
      expect(colours.filter((c) => apart(c, TENS_COLOUR) < 70 || apart(c, ONES_COLOUR) < 70)).toEqual([]);
    });

    it.each(themes)('%s: the ink (icons, the character’s and the celebration card’s outlines) reads over every part of it (at least 4.5:1)', (_id, t) => {
      for (const c of worldOnAQuestion(t)) expect(contrast(INK, c), c).toBeGreaterThanOrEqual(4.5);
    });

    // The faded world's outlines are a pale shade of the world's own colour, not grey (owner's choice, 2026-11-27,
    // Interpretation 71): the same stickers seen from further away. Under the wash the ink itself is a grey
    // (chroma 8 in Rex's world, 15 in Sparkle's); the faded ink keeps a hue of its own.
    it('draws the scene’s ink outlines in the world’s faded ink on a question, and only on a question', () => {
      const redrawn = all.filter((r) => /\[stroke=/.test(r.selector));
      expect(redrawn.map((r) => r.selector)).toEqual([`${ON_A_QUESTION} .scene [stroke="${INK}"]`]);
      expect(redrawn[0]!.body).toMatch(/^\s*stroke\s*:\s*var\(--faded-ink\)\s*;?\s*$/);
    });

    const tints = [
      ['dinosaurs', 'a soft teal', dinosaurs, 160, 200],
      ['unicorns', 'a soft plum', unicorns, 285, 330],
    ] as const;
    it.each(tints)('%s: its faded outlines are %s, not a grey', (_id, _name, t, from, to) => {
      const seen = washed(t.world.fadedInk, t.world.calm);
      const [h] = hexToHsl(seen);
      expect(h, seen).toBeGreaterThanOrEqual(from);
      expect(h, seen).toBeLessThanOrEqual(to);
      const c = rgb(seen);
      expect(Math.max(...c) - Math.min(...c), `${seen}: its chroma`).toBeGreaterThanOrEqual(24);
      // Still a line that sits back: no darker than the washed ink it replaces, and the ink reads over it.
      expect(contrast(seen, '#000000')).toBeGreaterThanOrEqual(contrast(washed(INK, t.world.calm), '#000000'));
      expect(contrast(INK, seen)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(themes)('%s: the name tag stands out from every area of the sky it sits in (at least 3:1)', (_id, t) => {
      // The outlines (a cloud's, in the faded ink under the wash) are thin lines, not areas: the solid pill is never hidden by one.
      const areas = topOnAQuestion(t).filter((c) => c !== washed(t.world.fadedInk, t.world.calm));
      expect(areas.length).toBeGreaterThan(2);
      for (const c of areas) expect(contrast(t.profileColour, c), c).toBeGreaterThanOrEqual(3);
    });

    // The controls on a question (the top bar's buttons, the pad's keys, Match maker's "=" key) wear the sticker
    // ink as their edge and drop since Interpretation 69, as the hub's do, so their edge is the ink itself: it reads over
    // every part of the softened world at 4.5:1 or more (above), where the old #c3c9dd edge held only 1.28.
    it('edges every control on a question in the sticker ink, which is the theme’s ink', () => {
      expect(/--sticker-ink\s*:\s*(#[0-9a-f]{6})/i.exec(css)?.[1]).toBe(INK);
      expect(css).not.toMatch(/--quiet-edge/);
      for (const sel of ['.num-btn', '.mm-row .same-key']) {
        expect(body(sel), sel).toMatch(/border\s*:\s*3px solid var\(--sticker-ink\)/);
        expect(body(sel), sel).toMatch(/box-shadow\s*:\s*0 \d+px 0 var\(--sticker-ink\)/);
      }
      expect(body('.session .topbar .icon-btn')).toMatch(/box-shadow\s*:\s*0 \d+px 0 var\(--sticker-ink\)/);
      expect(body('.session .topbar .who')).not.toMatch(/transparent|box-shadow\s*:\s*none/);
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
    expect(body('.window::after')).toMatch(/box-shadow:\s*inset 0 0 0 \d+px var\(--sticker-ink\)/);
    for (const sel of ['.window', '.window[data-stands="deeper"]', '.window[data-stands="lighter"]']) {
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

describe('the celebration card in stickers (app.md Interpretation 72)', () => {
  /** Every rule of both stylesheets, the phone's media blocks included. */
  const all = [...rules(css), ...rules(phoneCss)];
  /** A selector that lands on the card itself (`.celebrate`, `.celebrate.with-work`, `.bb-stage > .celebrate`), not on a piece inside it. */
  const onTheCard = (s: string) => /\.celebrate(?![\w-])[^\s>+~]*$/.test(s.trim());
  const cardRules = all.flatMap((r) => r.selector.split(',').map((x) => x.trim()).filter(onTheCard).map((s) => [s, r.body] as const));

  it('the card check itself tells the card from what is in it', () => {
    for (const s of ['.celebrate', '.session .celebrate', '.celebrate.with-work', '.screen.session .main .bb-stage.written-bond > .celebrate']) expect(onTheCard(s), s).toBe(true);
    for (const s of ['.celebrate .rainbow', '.celebrate .critter svg', '.session .mm-stage .celebrate .maths.compare:not(.same)', '.celebrated']) expect(onTheCard(s), s).toBe(false);
  });

  it('wears an ink outline over a hard ink drop, with no blurred shadow, at every size', () => {
    const card = rules(css).find((r) => r.selector === '.celebrate')!.body;
    expect(card).toMatch(/border\s*:\s*\d+px solid var\(--sticker-ink\)/);
    expect(card).toMatch(/box-shadow\s*:\s*var\(--sticker-drop\)/);
    expect(cardRules.length).toBeGreaterThan(5);
    for (const [s, b] of cardRules) {
      // A shadow on the card is the sticker's hard drop and nothing else: no blur, no soft glow.
      const shadow = /box-shadow\s*:\s*([^;]+)/.exec(b)?.[1]?.trim();
      if (shadow !== undefined) expect(shadow, s).toMatch(/^(var\(--sticker-drop\)|0 \d+px 0 var\(--sticker-ink\))$/);
      expect(b, s).not.toMatch(/--glow|border-color/);
      const border = /(?:^|;)\s*border\s*:\s*([^;]+)/.exec(b)?.[1];
      if (border !== undefined) expect(border, s).toMatch(/solid var\(--sticker-ink\)/);
    }
  });

  it('draws the rainbow as a whole arch in its own box, and keeps that box inside the card beside the character', () => {
    const rainbow = all.filter((r) => r.selector.split(',').some((x) => /\.celebrate \.rainbow$/.test(x.trim())));
    // The arch fills its box exactly: centred at the bottom, as wide and tall as the box, its outer band ending at the box's edge.
    const drawn = rainbow.map((r) => r.body).join(';');
    expect(drawn).toMatch(/radial-gradient\(ellipse farthest-side at 50% 100%,[^;]*#ff6f8e [\d.]+% 100%, transparent 100%\)/);
    // Nothing rounds or clips the box (the old arch was cut off by the card's round corner).
    for (const r of rainbow) expect(r.body, r.selector).not.toMatch(/border-radius|overflow|clip/);
    expect(drawn).toMatch(/left\s*:\s*calc\(-1 \* var\(--arch-out\)\)/);
    expect(drawn).toMatch(/right\s*:\s*calc\(-1 \* var\(--arch-out\)\)/);
    // At every size the arch reaches out from the character less than the card's padding on the left and the gap
    // to the maths on the right, and the card's padding and gap are those two.
    const px = (b: string, name: string) => Number(new RegExp(`${name}\\s*:\\s*([\\d.]+)px`).exec(b)?.[1]);
    const sized = cardRules.filter(([, b]) => /--arch-out/.test(b));
    expect(sized.length).toBeGreaterThanOrEqual(3);
    for (const [s, b] of sized) {
      expect(px(b, '--arch-out'), s).toBeLessThan(px(b, '--cel-pad'));
      expect(px(b, '--arch-out'), s).toBeLessThan(px(b, '--cel-gap'));
    }
    for (const [s, b] of cardRules) {
      const gap = /(?:^|;)\s*gap\s*:\s*([^;]+)/.exec(b)?.[1]?.trim();
      if (gap !== undefined) expect(gap, s).toBe('var(--cel-gap)');
      const padding = /(?:^|;)\s*padding(-left)?\s*:\s*([^;]+)/.exec(b)?.[2]?.trim();
      if (padding !== undefined) expect(padding, s).toMatch(/var\(--cel-pad\)$/);
    }
  });
});
