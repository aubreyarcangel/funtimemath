/**
 * The scale, drawn in code: a base and an upright post, a beam that turns on a pivot at the top of the post,
 * and two white pans that hang from the beam's ends on cords and stay flat while it turns. Each pan carries
 * its quantity as counters on the shared ten frames (src/pictures), or under a plain cover with numeral cards.
 *
 * Held, the pans rest on two plain stands, so a flat held beam never says "same". Let go, the stands drop
 * away and the beam goes down on the side with more, always by the same angle, or stays flat with its pointer
 * standing straight in the marked notch. The turn is a CSS transition (none under reduced motion).
 *
 * Identifiers say first/second; the first pan is drawn on the reader's left.
 */
import { COVER_COLOUR, layoutFrame, type FrameLayout } from '../../pictures';
import { HIGHLIGHT_EDGE, HIGHLIGHT_FILL, renderFrames } from '../../pictures/render';
import { frameBoxAt, markSecondPart } from '../shared/parts';
import { TILT_DEGREES, type Part, type SideIndex, type Tilt } from './model';

export interface PanView {
  /** The parts on the pan, blank filled where it can be (a null part counts as nothing). */
  readonly parts: readonly Part[];
  /** Numeral cards (numerals step): a number, or null for the empty card. Null: no cards. */
  readonly cards: readonly Part[] | null;
  /** Which card is the child's (drawn dashed), if any. */
  readonly childCard: number | null;
  /** The frame is under a cover. */
  readonly covered: boolean;
  /** The pan's value written under it, once shown. */
  readonly value: number | null;
  /** The child's pan: a gold ring. */
  readonly ring: boolean;
  /** The child taps this pan's boxes (make, counters step). */
  readonly tappable: boolean;
}

export interface EquationView {
  /** Each side's parts, the blank filled with the child's number once there is one. */
  readonly sides: readonly [readonly Part[], readonly Part[]];
  /** Where the blank the child fills is (which side, which part); it is drawn on gold. */
  readonly blank: { readonly side: SideIndex; readonly part: number } | null;
}

export interface ScaleView {
  readonly pans: readonly [PanView, PanView];
  /** Frames on each pan at least: 1 for ranges 5 and 10, 2 (one above the other) for range 20. */
  readonly minFrames: 1 | 2;
  readonly beam: 'held' | Tilt;
  readonly equation: EquationView | null;
}

export interface Scale {
  readonly el: HTMLElement;
  /** Draw the view. `animate` false (a new question): no turn, no drop, the picture is at once as it should be. */
  render(view: ScaleView, animate?: boolean): void;
}

const NS = 'http://www.w3.org/2000/svg';
const W = 1000;
const CX = W / 2;
const ARM = 300;
const PAN_X: readonly [number, number] = [CX - ARM, CX + ARM];
const FRAME_W = 280;
/** renderFrames' own units: a cell is 100, the pad 6, the gap between stacked frames 40. */
const R_CELL = 100;
const R_PAD = 6;
const R_GAP = 40;
const R_W = 5 * R_CELL + 2 * R_PAD;
const K = FRAME_W / R_W;
const CARD_W = 96;
const CARD_H = 100;
const EQ_FONT = 78;
const INK = '#23345c';
const STAND_FILL = '#dfe5f1';

function el<T extends keyof SVGElementTagNameMap>(doc: Document, tag: T, attrs: Record<string, string | number> = {}, ...kids: Element[]): SVGElementTagNameMap[T] {
  const node = doc.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  node.append(...kids);
  return node;
}

function text(doc: Document, x: number, y: number, size: number, content: string, cls = ''): SVGTextElement {
  const t = el(doc, 'text', { x, y, 'font-size': size, 'text-anchor': 'middle', class: cls });
  t.textContent = content;
  return t;
}

const sum = (parts: readonly Part[]) => parts.reduce<number>((a, p) => a + (p ?? 0), 0);

/** The frames for a count: the shared layout; past 20 (only after a pick far too big) a third frame of ones. */
function frameLayout(frames: number, count: number): FrameLayout {
  if (frames === 1) return layoutFrame('ten-frame', count);
  if (frames === 2) return layoutFrame('two-ten-frames', count);
  const head = layoutFrame('two-ten-frames', Math.min(count, 20));
  const tail = layoutFrame('ten-frame', Math.max(0, count - 20));
  return { kind: 'two-ten-frames', count, more: 0, frames: [...head.frames, ...tail.frames] };
}

const frameUnitsH = (frames: number) => frames * 2 * R_CELL + (frames - 1) * R_GAP + 2 * R_PAD;

/** The beam's angle, in degrees, clockwise: the first pan goes down for a negative angle. */
function angleOf(beam: ScaleView['beam']): number {
  if (beam === 'first') return -TILT_DEGREES;
  if (beam === 'second') return TILT_DEGREES;
  return 0;
}

/** How far a pan's hanging point moves when the beam turns by `deg`. */
function panShift(side: SideIndex, deg: number): { dx: number; dy: number } {
  const t = (deg * Math.PI) / 180;
  return side === 0 ? { dx: ARM * (1 - Math.cos(t)), dy: -ARM * Math.sin(t) } : { dx: ARM * (Math.cos(t) - 1), dy: ARM * Math.sin(t) };
}

interface Pose {
  readonly deg: number;
  readonly released: boolean;
  readonly balanced: boolean;
}

export function createScale(doc: Document, onTapBox: (side: SideIndex, index: number) => void): Scale {
  const wrap = doc.createElement('div');
  wrap.className = 'scale';
  let pose: Pose = { deg: 0, released: false, balanced: false };

  const apply = (svg: SVGSVGElement, p: Pose, pivotY: number) => {
    svg.classList.toggle('released', p.released);
    svg.classList.toggle('balanced', p.released && p.balanced);
    const beam = svg.querySelector<SVGGElement>('[data-beam]');
    if (beam) beam.style.transform = `rotate(${p.deg}deg)`;
    for (const side of [0, 1] as const) {
      const pan = svg.querySelector<SVGGElement>(`[data-pan="${side}"]`);
      const { dx, dy } = panShift(side, p.deg);
      if (pan) pan.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
    }
    svg.style.setProperty('--pivot-y', `${pivotY}px`);
  };

  return {
    el: wrap,
    render(view, animate = true) {
      const counts = view.pans.map((p) => sum(p.parts));
      const frames = Math.max(view.minFrames, ...counts.map((c) => Math.ceil(c / 10)));
      const hasCards = view.pans.some((p) => p.cards !== null);
      const eqBand = view.equation ? 150 : 0;
      const pivotY = 92 + eqBand;
      const yokeY = pivotY + 48;
      const frameTop = yokeY + 20 + (hasCards ? CARD_H + 16 : 0);
      const frameH = frameUnitsH(frames) * K;
      const trayTop = frameTop + frameH + 12;
      const trayBottom = trayTop + 22;
      const floor = trayBottom + 92;
      const height = floor + 28;

      const svg = el(doc, 'svg', { viewBox: `0 0 ${W} ${height}`, class: 'scale-svg', role: 'img', 'aria-label': 'A scale with two pans' });

      if (view.equation) svg.append(equation(doc, view.equation, pivotY - 104));

      // The stand: base and post, and the dial behind the pivot.
      svg.append(
        el(doc, 'path', { d: `M${CX - 120} ${floor + 26} L${CX - 60} ${floor} L${CX + 60} ${floor} L${CX + 120} ${floor + 26} Z`, fill: INK }),
        el(doc, 'rect', { x: CX - 12, y: pivotY, width: 24, height: floor - pivotY, fill: INK }),
        el(
          doc,
          'g',
          { class: 'dial' },
          el(doc, 'path', { d: arc(CX, pivotY, 66, -30, 30), fill: 'none', stroke: INK, 'stroke-width': 7, 'stroke-linecap': 'round' }),
          el(doc, 'path', { class: 'notch', d: `M${CX - 15} ${pivotY - 86} L${CX + 15} ${pivotY - 86} L${CX} ${pivotY - 62} Z`, stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round' }),
        ),
      );

      // The stands the pans rest on while the beam is held.
      for (const side of [0, 1] as const) {
        svg.append(el(doc, 'rect', { class: 'stand', x: PAN_X[side] - 70, y: trayBottom, width: 140, height: floor - trayBottom, rx: 8, fill: STAND_FILL, stroke: INK, 'stroke-width': 5 }));
      }

      // The pans, each moving with its end of the beam.
      view.pans.forEach((pan, i) => {
        const side = i as SideIndex;
        svg.append(drawPan(doc, side, pan, frames, { pivotY, yokeY, frameTop, frameH, trayTop, trayBottom }, onTapBox));
      });

      // The beam, its pointer and the pivot, over the pans' hangers.
      svg.append(
        el(
          doc,
          'g',
          { 'data-beam': '', class: 'beam' },
          el(doc, 'path', { class: 'needle', d: `M${CX - 7} ${pivotY} L${CX} ${pivotY - 64} L${CX + 7} ${pivotY} Z`, fill: INK }),
          el(doc, 'rect', { x: CX - ARM - 16, y: pivotY - 9, width: 2 * ARM + 32, height: 18, rx: 9, fill: INK }),
          el(doc, 'circle', { cx: PAN_X[0], cy: pivotY, r: 9, fill: '#ffffff', stroke: INK, 'stroke-width': 4 }),
          el(doc, 'circle', { cx: PAN_X[1], cy: pivotY, r: 9, fill: '#ffffff', stroke: INK, 'stroke-width': 4 }),
        ),
        el(doc, 'circle', { cx: CX, cy: pivotY, r: 15, fill: '#ffffff', stroke: INK, 'stroke-width': 6 }),
      );

      const next: Pose = { deg: view.beam === 'held' ? 0 : angleOf(view.beam), released: view.beam !== 'held', balanced: view.beam === 'flat' };
      if (!animate) pose = next;
      // Start where the last picture stood, then move to the new pose: the stands drop and the beam turns.
      apply(svg, pose, pivotY);
      wrap.replaceChildren(svg);
      void svg.getBoundingClientRect();
      apply(svg, next, pivotY);
      pose = next;
    },
  };
}

function arc(cx: number, cy: number, r: number, fromDeg: number, toDeg: number): string {
  const pt = (d: number) => {
    const t = ((d - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(t)).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`;
  };
  return `M${pt(fromDeg)} A${r} ${r} 0 0 1 ${pt(toDeg)}`;
}

interface PanGeometry {
  readonly pivotY: number;
  readonly yokeY: number;
  readonly frameTop: number;
  readonly frameH: number;
  readonly trayTop: number;
  readonly trayBottom: number;
}

function drawPan(doc: Document, side: SideIndex, pan: PanView, frames: number, g: PanGeometry, onTapBox: (side: SideIndex, index: number) => void): SVGGElement {
  const cx = PAN_X[side];
  const group = el(doc, 'g', { 'data-pan': side, class: 'pan' });
  if (pan.ring) {
    group.append(el(doc, 'rect', { 'data-ring': '', x: cx - 178, y: g.yokeY - 18, width: 356, height: g.trayBottom - g.yokeY + 34, rx: 26, fill: 'none', stroke: HIGHLIGHT_FILL, 'stroke-width': 12 }));
  }
  // The hanger: from the beam's end down to a bar, then a cord at each end of the bar down to the pan.
  group.append(
    el(doc, 'line', { x1: cx, y1: g.pivotY, x2: cx, y2: g.yokeY, stroke: INK, 'stroke-width': 5 }),
    el(doc, 'rect', { x: cx - 152, y: g.yokeY - 4, width: 304, height: 8, rx: 4, fill: INK }),
    el(doc, 'line', { x1: cx - 148, y1: g.yokeY, x2: cx - 148, y2: g.trayTop + 2, stroke: INK, 'stroke-width': 4 }),
    el(doc, 'line', { x1: cx + 148, y1: g.yokeY, x2: cx + 148, y2: g.trayTop + 2, stroke: INK, 'stroke-width': 4 }),
    el(doc, 'path', { d: `M${cx - 166} ${g.trayTop} L${cx + 166} ${g.trayTop} L${cx + 146} ${g.trayBottom} L${cx - 146} ${g.trayBottom} Z`, fill: '#ffffff', stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round' }),
  );

  // The frame(s): the shared picture, nested at the pan's size.
  const count = sum(pan.parts);
  const layout = frameLayout(frames, count);
  const pic = renderFrames(doc, layout, { counters: pan.covered ? 'hidden' : 'shown', arrangement: 'stacked' });
  pic.setAttribute('x', String(cx - FRAME_W / 2));
  pic.setAttribute('y', String(g.frameTop));
  pic.setAttribute('width', String(FRAME_W));
  pic.setAttribute('height', String(g.frameH));
  pic.setAttribute('overflow', 'visible');
  // The second part's counters carry a white centre dot, so the first part's end can be seen.
  const first = pan.parts.length > 1 ? (pan.parts[0] ?? 0) : count;
  if (!pan.covered) markSecondPart(pic, first, count);
  if (pan.tappable) {
    for (let i = 0; i < frames * 10; i++) {
      const { x, y } = frameBoxAt(i);
      const box = el(doc, 'rect', { 'data-tap': i, class: 'tap', x, y, width: R_CELL, height: R_CELL, fill: '#000000', 'fill-opacity': 0 });
      box.addEventListener('click', () => onTapBox(side, i));
      pic.append(box);
    }
  }
  group.append(pic);
  if (pan.covered) {
    group.append(el(doc, 'rect', { 'data-cover': '', x: cx - FRAME_W / 2 - 6, y: g.frameTop - 6, width: FRAME_W + 12, height: g.frameH + 12, rx: 18, fill: COVER_COLOUR }));
  }

  if (pan.cards) {
    const n = pan.cards.length;
    const gap = 40;
    const x0 = cx - (n * CARD_W + (n - 1) * gap) / 2;
    pan.cards.forEach((v, i) => {
      const x = x0 + i * (CARD_W + gap);
      const y = g.yokeY + 14;
      const mine = pan.childCard === i;
      group.append(
        el(doc, 'rect', { 'data-card': i, x, y, width: CARD_W, height: CARD_H, rx: 14, fill: '#ffffff', stroke: INK, 'stroke-width': 5, ...(mine ? { 'stroke-dasharray': '12 9' } : {}) }),
      );
      if (v !== null) group.append(text(doc, x + CARD_W / 2, y + CARD_H / 2 + 26, 72, String(v), 'numeral'));
    });
  }

  if (pan.value !== null) group.append(text(doc, cx, g.trayBottom + 58, 54, String(pan.value), 'numeral value'));
  return group;
}

/** The equation along the beam line: the first side over the first pan, "=" over the post, the second over the other pan. */
function equation(doc: Document, eq: EquationView, baseline: number): SVGGElement {
  const g = el(doc, 'g', { class: 'equation' });
  const digit = EQ_FONT * 0.58;
  const gap = EQ_FONT * 0.24;
  const tokenW = (t: Part | '+') => (t === '+' ? EQ_FONT * 0.6 : t === null ? EQ_FONT * 0.9 : Math.max(String(t).length * digit, EQ_FONT * 0.9));
  eq.sides.forEach((parts, i) => {
    const tokens: (Part | '+')[] = parts.flatMap((p, j) => (j === 0 ? [p] : ['+' as const, p]));
    const widths = tokens.map(tokenW);
    let x = PAN_X[i as SideIndex] - (widths.reduce((a, b) => a + b, 0) + gap * (tokens.length - 1)) / 2;
    tokens.forEach((t, j) => {
      const w = widths[j] ?? 0;
      const mid = x + w / 2;
      const isBlank = eq.blank !== null && eq.blank.side === i && j === eq.blank.part * 2;
      if (isBlank) {
        g.append(el(doc, 'rect', { 'data-blank': '', x: mid - w / 2 - 6, y: baseline - EQ_FONT * 0.82, width: w + 12, height: EQ_FONT * 0.98, rx: 12, fill: HIGHLIGHT_FILL, stroke: HIGHLIGHT_EDGE, 'stroke-width': 5, 'stroke-dasharray': '12 8' }));
      }
      if (t !== null) g.append(text(doc, mid, baseline, EQ_FONT, t === '+' ? '+' : String(t), 'numeral'));
      x += w + gap;
    });
  });
  g.append(text(doc, CX, baseline, EQ_FONT, '=', 'numeral'));
  return g;
}
