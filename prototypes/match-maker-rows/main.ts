/**
 * PROTOTYPE, throwaway. Mounts the real app (real stylesheet, world, top bar, "=" key and pad) on a fixed
 * one-question Match maker session, walks Sparkle from the picker into it, and then swaps the comparing
 * picture for one of the variants in variants.ts. Nothing under src/ is changed.
 *
 * URL: index.html?v=now|A|B|C&size=5|10|20&top=5&bottom=8&help=0|1
 * help=1 taps the wrong half first, so the help model (lines and rings) is on screen.
 * When the screen is ready, window.__ready is true and window.__info holds measurements.
 */
import '../../src/app/styles.css';
import '../../src/app/grown-up.css';
import { createApp } from '../../src/app/app';
import { fakeSpeech, passCounters } from '../../src/app/test-support';
import { buildQuestion, createChildState, createMemoryStorage, serialize, type SkillId } from '../../src/engine';
import { layoutCompare, type PictureKind } from '../../src/pictures';
import { geometry, renderVariant, type Variant } from './variants';

const q = new URLSearchParams(location.search);
const v = (q.get('v') ?? 'now') as 'now' | Variant;
const size = Number(q.get('size') ?? 10);
const top = Number(q.get('top') ?? 5);
const bottom = Number(q.get('bottom') ?? 8);
const help = q.get('help') === '1';

const SKILL: Record<number, SkillId> = { 5: 'k-compare-to-5', 10: 'k-compare-to-10', 20: 'g1-compare-to-20' };
const KIND: Record<number, PictureKind> = { 5: 'five-frame', 10: 'ten-frame', 20: 'two-ten-frames' };
const CAP: Record<number, number> = { 5: 640, 10: 1100, 20: 1100 };

const LANES = `
.lanes .picture.compare svg { position: relative; z-index: 1; pointer-events: none; }
.lanes .picture.compare .choice { left: 8px; right: 8px; height: calc(50% - 8px - var(--band, 24px) / 2); background: #e8eef9; border-radius: 26px; }
.lanes .picture.compare .choice.top { top: 8px; border-radius: 26px; }
.lanes .picture.compare .choice.bottom { bottom: 8px; border-radius: 26px; }
.lanes .picture.compare .num-btn.choice:active { background: #d5dff2; }
`;

const tick = () => new Promise((r) => setTimeout(r, 50));
async function until<T>(fn: () => T | null | undefined | false, ms = 15000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const got = fn();
    if (got) return got;
    if (Date.now() > end) throw new Error('timed out');
    await tick();
  }
}

async function run() {
  const style = document.createElement('style');
  style.textContent = LANES;
  document.head.appendChild(style);
  document.body.classList.add(`proto-${v}`);
  if (v === 'C' || v === 'D' || v === 'D2') document.body.classList.add('lanes');

  const now = Date.now();
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:sparkle', serialize(passCounters(createChildState('sparkle'), 'k-see-to-5', now)));
  const question = buildQuestion({ skill: SKILL[size]!, stage: 'counters', fact: { kind: 'compare', top, bottom, ask: 'more' }, flashMs: 3000 });
  const root = document.querySelector<HTMLElement>('#app')!;
  createApp({
    doc: document,
    root,
    storage: () => storage,
    speaker: fakeSpeech(200).speaker,
    now: () => Date.now(),
    rng: Math.random,
    reducedMotion: () => true,
    plan: () => ({ game: 'match-maker', steps: [{ type: 'question', question, meta: { kind: 'practice', hints: true, scored: true, droppedFrom: null } }] }),
  });
  (await until(() => root.querySelector<HTMLElement>('.card.sparkle'))).click();
  (await until(() => root.querySelector<HTMLElement>('.tile[data-game="match-maker"]'))).click();
  await until(() => root.querySelector('.picture.compare .num-btn.choice'));
  if (help) {
    // Asked "more": tap the half with fewer (or "=" when they differ) so the help model shows.
    const wrong = top === bottom ? '.choice.top' : top < bottom ? '.choice.top' : '.choice.bottom';
    root.querySelector<HTMLElement>(`.picture.compare ${wrong}`)!.click();
    await until(() => root.querySelector('.picture.compare [data-lines] line') && root.querySelector('.picture.compare .num-btn.choice'));
  }
  await new Promise((r) => setTimeout(r, 400));

  const panel = root.querySelector<HTMLElement>('.picture.compare')!;
  if (v !== 'now') {
    const old = panel.querySelector('svg')!;
    const svg = renderVariant(document, v, layoutCompare(KIND[size]!, top, bottom), help);
    const g = geometry(size);
    svg.style.width = `min(${CAP[size]}px, var(--fit-w), calc(var(--fit-h) * ${g.width} / ${g.height}))`;
    old.replaceWith(svg);
    // C: the white band between the lanes is a share of the strips' gap as drawn, so each lane still wraps its strip.
    const gapPx = (g.gap * svg.getBoundingClientRect().width) / g.width;
    panel.style.setProperty('--band', `${Math.max(12, gapPx * 0.45).toFixed(1)}px`);
    // D, D2: the line at ten runs from the top lane's top edge to the bottom lane's bottom edge, 6 px inside each.
    const ten = svg.querySelector<SVGLineElement>('[data-ten]');
    if (ten) {
      await new Promise((r) => requestAnimationFrame(r));
      const s = svg.getBoundingClientRect();
      const perPx = g.width / s.width;
      const topLane = panel.querySelector('.choice.top')!.getBoundingClientRect();
      const bottomLane = panel.querySelector('.choice.bottom')!.getBoundingClientRect();
      svg.style.overflow = 'visible';
      ten.setAttribute('y1', String((topLane.top + 6 - s.top) * perPx));
      ten.setAttribute('y2', String((bottomLane.bottom - 6 - s.top) * perPx));
    }
  }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const box = (e: Element | null) => {
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
  };
  (window as unknown as { __info: unknown }).__info = {
    counter: box(panel.querySelector('svg [data-cell]')),
    svg: box(panel.querySelector('svg')),
    panel: box(panel),
    same: box(root.querySelector('.same-key')),
    pad: box(root.querySelector('.pad, .number-pad, .numpad')),
    halves: [...panel.querySelectorAll('.choice')].map(box),
  };
  (window as unknown as { __ready: boolean }).__ready = true;
}

run().catch((e) => {
  document.title = `ERROR ${e}`;
  (window as unknown as { __error: string }).__error = String(e);
});
