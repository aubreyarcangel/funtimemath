/**
 * The session's constellation built up over one of the tiger's acts (docs/app/82-the-tigers-acts.md): each star flies up
 * from where it was found, and when all are in, the lines and colours appear. The same picture as everywhere else
 * (my-sky.ts, constellationMarkup); the act says when, by its own clock (StarPicture in src/flight/api.ts).
 */
import type { PicturePlace, StarPicture } from '../flight/api';
import { starsOf, type Constellation } from '../rewards';
import { constellationMarkup, glideBox, type Box } from './my-sky';

const FLY_S = 0.9;
/** Between two stars sent together. */
const GAP_S = 0.14;
const SNAP_S = 0.5;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const f1 = (n: number) => Math.round(n * 100) / 100;

/** Where the picture stands on a view of `w` × `h` px: at the left as over the flight's glide, or the same at the right. */
export function pictureBox(place: PicturePlace, w: number, h: number): Box {
  if (typeof place === 'function') return place();
  const box = glideBox(w, h);
  return place === 'left' ? box : { ...box, x: w - box.x - box.size };
}

export function createStarPicture(doc: Document, host: HTMLElement, c: Constellation, place: PicturePlace, snapped: () => void): StarPicture {
  let box: Box = { x: 0, y: 0, size: 1 };
  let laid = '';
  const el = doc.createElement('div');
  el.className = 'act-picture';
  el.setAttribute('aria-hidden', 'true');
  /** Puts it in its place, again whenever the view has changed size (the iPad turned round). Stars on their way are in the box's own units. */
  const lay = () => {
    const w = host.clientWidth || 1024;
    const h = host.clientHeight || 768;
    if (laid === `${w}x${h}`) return;
    laid = `${w}x${h}`;
    box = pictureBox(place, w, h);
    el.style.left = `${f1(box.x)}px`;
    el.style.top = `${f1(box.y)}px`;
    el.style.width = el.style.height = `${f1(box.size)}px`;
  };
  lay();
  el.innerHTML = constellationMarkup(c);
  host.append(el);
  const places = starsOf(c);
  const stars = [...el.querySelectorAll('.sky-star')];
  const rest = [...el.querySelectorAll('.sky-gem, .sky-lines')];
  for (const s of stars) s.setAttribute('transform', 'scale(0)');
  for (const r of rest) r.setAttribute('opacity', '0');
  const flying: { readonly i: number; readonly x: number; readonly y: number; t: number }[] = [];
  let sinceSnap = -1;
  let time = 0;
  return {
    stars: places.length,
    get whole() {
      return flying.length === places.length && flying.every((f) => f.t >= 1);
    },
    send(from, n) {
      lay();
      const x = ((from.x * (host.clientWidth || 1024) - box.x) / box.size) * 100;
      const y = ((from.y * (host.clientHeight || 768) - box.y) / box.size) * 100;
      for (let k = 0; k < n && flying.length < places.length; k++) flying.push({ i: flying.length, x, y, t: (-k * GAP_S) / FLY_S });
    },
    snap() {
      if (sinceSnap >= 0) return;
      sinceSnap = 0;
      // Whole now, whatever was still on its way.
      for (let i = flying.length; i < places.length; i++) flying.push({ i, x: places[i]![0], y: places[i]![1], t: 1 });
      for (const f of flying) f.t = 1;
      el.classList.add('whole');
      snapped();
    },
    step(dt) {
      lay();
      time += dt;
      for (const f of flying) {
        f.t = Math.min(1, f.t + dt / FLY_S);
        const u = clamp01(f.t);
        const e = 1 - (1 - u) ** 3;
        const [px, py] = places[f.i]!;
        const up = Math.sin(Math.PI * u);
        const size = u <= 0 ? 0 : u < 1 ? 1 + 1.6 * up : 0.85 + 0.15 * Math.sin(time * 3 + f.i * 1.7);
        stars[f.i]!.setAttribute('transform', `translate(${f1(f.x + (px - f.x) * e)} ${f1(f.y + (py - f.y) * e - up * 14)}) scale(${f1(size)})`);
      }
      if (sinceSnap < 0) return;
      sinceSnap += dt;
      const k = String(f1(clamp01(sinceSnap / SNAP_S)));
      for (const r of rest) r.setAttribute('opacity', k);
      el.style.transform = `scale(${f1(1 + 0.12 * Math.sin(Math.PI * clamp01(sinceSnap / 0.6)))})`;
    },
  };
}
