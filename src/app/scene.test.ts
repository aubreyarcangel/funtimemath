// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunnerState } from '../session';
import { poseFor } from './scene';
import { click, mountApp, padButton, planOf, qstep, seeQuestion } from './test-support';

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
    vi.setSystemTime(new Date(2026, 10, 10, 10));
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
  });

  it('the character stays calm while a question is asked and answered, and cheers with the celebration', async () => {
    const { root } = mountApp({ plan: () => planOf(qstep(seeQuestion({ count: 3, flashMs: 500 })), qstep(seeQuestion({ count: 1, flashMs: 500 }))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(3000);
    click(root.querySelector('.tile'));
    expect(root.querySelector('.session .scene')).not.toBeNull();
    expect(root.querySelector('.session .character')).not.toBeNull();
    const moods: string[] = [];
    for (const value of [3, 2]) {
      for (let i = 0; i < 400 && !padButton(root, value); i++) {
        moods.push(section(root).dataset.mood!);
        await vi.advanceTimersByTimeAsync(10);
      }
      moods.push(section(root).dataset.mood!);
      click(padButton(root, value));
    }
    expect(new Set(moods)).toEqual(new Set(['calm']));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    expect(section(root).dataset.mood).toBe('happy');
    expect(root.querySelector('.session .burst')).not.toBeNull();
    // The next question: calm again, and the burst is gone.
    for (let i = 0; i < 400 && root.querySelector('.celebrate'); i++) await vi.advanceTimersByTimeAsync(10);
    expect(section(root).dataset.mood).toBe('calm');
    expect(root.querySelector('.session .burst')).toBeNull();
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
  /**
   * Where motion may play (docs/design.md §3): the celebration and its burst,
   * the play break, the screens outside a session, the character's happy pose,
   * and Bond builder's split, which is a presentation step before the question.
   */
  const ALLOWED = ['.picker', '.hub', '.rest', '.grown-up', '[data-mood="happy"]', '.celebrate', '.burst', '.play-break', '.split .moving'];

  it('every animation is scoped to a place where motion is allowed', () => {
    const animated = rules(css).filter((r) => /animation(-name)?\s*:/.test(r.body) && !/animation\s*:\s*none/.test(r.body));
    expect(animated.length).toBeGreaterThan(0);
    const bad = animated.flatMap((r) =>
      r.selector
        .split(',')
        .map((s) => s.trim())
        .filter((s) => !ALLOWED.some((a) => s.includes(a))),
    );
    expect(bad).toEqual([]);
  });

  it('nothing on a session screen eases between states (no transitions)', () => {
    const bad = rules(css)
      .filter((r) => /transition\s*:/.test(r.body) && !/transition\s*:\s*none/.test(r.body))
      .flatMap((r) => r.selector.split(',').map((s) => s.trim()))
      .filter((s) => !['.picker', '.hub', '.rest', '.grown-up'].some((a) => s.includes(a)));
    expect(bad).toEqual([]);
  });

  it('reduced motion, from the device or the app, turns every animation off', () => {
    const off = rules(css).filter((r) => /animation\s*:\s*none\s*!important/.test(r.body));
    expect(off.some((r) => r.media.includes('prefers-reduced-motion') && r.selector.includes('*'))).toBe(true);
    expect(off.some((r) => r.selector.includes('[data-motion="reduced"]') && r.selector.includes('*'))).toBe(true);
  });
});
