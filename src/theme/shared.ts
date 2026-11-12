/**
 * Sticker art that belongs to no one theme: the picker's world, where both
 * children start, and the ask-a-grown-up card's picture. Drawn in the same bold
 * sticker style as the themes (sticker.ts): flat fills outlined in the ink, a
 * white sticker edge and a hard drop drawn as shapes. No ids and no filters, so
 * any of it can repeat on a page as it is.
 */
import { svg } from './sky';
import { INK, inked, stickerCloud, stickerDot, stickerTwinkle } from './sticker';
import type { World } from './types';

/** The picker's world: a bright sky with an outlined sun and clouds, and green hills dotted with flowers. */
export const pickerWorld: Pick<World, 'sky' | 'heavens' | 'ground'> = {
  sky: ['#6fc6f6', '#d6f0ff'],
  heavens: svg(
    '0 0 1600 640',
    'xMidYMin slice',
    `<circle cx="1260" cy="150" r="66" ${inked('#ffd84a')}/>
     ${stickerCloud(300, 200, 1)}${stickerCloud(700, 470, 0.6)}${stickerCloud(1400, 340, 0.7)}${stickerCloud(220, 470, 0.55)}
     ${stickerTwinkle(1000, 300, 18, '#ffffff')}${stickerTwinkle(180, 360, 14, '#ffe27a')}${stickerTwinkle(1180, 290, 14, '#ffffff')}`,
  ),
  ground: svg(
    '0 0 1600 400',
    'xMidYMax slice',
    `<path d="M-20 420V200C220 130 500 120 780 176S1320 136 1620 186V420Z" ${inked('#a6ec6b')}/>
     <path d="M-20 420V290C300 236 640 244 900 280S1400 254 1620 274V420Z" ${inked('#7ad65a')}/>
     ${stickerDot(240, 352, '#ff6a8a')}${stickerDot(420, 330, '#ffd84a')}${stickerDot(700, 360, '#ffffff')}${stickerDot(1010, 340, '#ff6a8a')}${stickerDot(1240, 362, '#ffd84a')}${stickerDot(1420, 326, '#ffffff')}`,
  ),
};

/**
 * Shapes drawn three times: a hard drop in the ink, the white sticker edge, then
 * the shapes themselves. Each shape is given its attributes.
 */
type Shape = (attrs: string) => string;
function sticker(shapes: readonly (readonly [Shape, string])[]): string {
  const all = (attrs: string) => shapes.map(([shape]) => shape(attrs)).join('');
  return [
    `<g transform="translate(0 6)" opacity=".25">${all(`fill="${INK}" stroke="${INK}" stroke-width="17" stroke-linejoin="round"`)}</g>`,
    `<g>${all('fill="#fff" stroke="#fff" stroke-width="17" stroke-linejoin="round"')}</g>`,
    shapes.map(([shape, fill]) => shape(inked(fill))).join(''),
  ].join('');
}

const SKIN = '#ffd2b0';
const path = (d: string): Shape => (a) => `<path d="${d}" ${a}/>`;
const circle = (cx: number, cy: number, r: number): Shape => (a) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${a}/>`;
const bar = (x: number, y: number, w: number, h: number, turn = 0): Shape => (a) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}"${turn ? ` transform="rotate(${turn} ${x + w / 2} ${y})"` : ''} ${a}/>`;

/**
 * The ask-a-grown-up card's picture: a grown-up with a hand on a child's shoulder, and
 * a speech bubble with a question mark. Original; no words in it.
 */
export const grownUpArt = svg(
  '0 0 300 290',
  'xMidYMid meet',
  `<ellipse cx="160" cy="270" rx="110" ry="8" fill="${INK}" opacity=".14"/>
   ${sticker([
     // The grown-up: legs, an arm down to the child's shoulder, a shirt, a head and hair.
     [bar(92, 196, 22, 70), '#3d4466'],
     [bar(120, 196, 22, 70), '#3d4466'],
     [bar(72, 112, 20, 80, 14), '#5b8def'],
     [bar(146, 112, 20, 78, -34), '#5b8def'],
     [path('M80 124Q80 102 102 102H132Q154 102 154 124V206H80Z'), '#5b8def'],
     [circle(188, 178, 11), SKIN],
     [circle(117, 66, 32), SKIN],
     [path('M85 64Q85 30 117 30Q149 30 149 64Q139 48 117 48Q95 48 85 64Z'), '#7a4b32'],
     // The child: legs, an arm raised by the grown-up's hand, a shirt, a head and hair.
     [bar(198, 226, 14, 42), '#3d4466'],
     [bar(216, 226, 14, 42), '#3d4466'],
     [bar(192, 168, 14, 40, 52), '#ff8a3d'],
     [path('M194 184Q194 168 210 168H220Q236 168 236 184V234H194Z'), '#ff8a3d'],
     [circle(215, 140, 24), SKIN],
     [path('M191 140Q191 114 215 114Q239 114 239 140Q229 126 215 126Q201 126 191 140Z'), '#f2c200'],
     // The question, in a speech bubble.
     [path('M178 26Q178 8 196 8H252Q270 8 270 26V60Q270 78 252 78H214L198 96L200 78H196Q178 78 178 60Z'), '#ffffff'],
   ])}
   <g fill="${INK}"><circle cx="106" cy="68" r="4"/><circle cx="128" cy="68" r="4"/><circle cx="207" cy="142" r="3.2"/><circle cx="223" cy="142" r="3.2"/></g>
   <g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"><path d="M106 82Q117 91 128 82"/><path d="M207 152Q215 158 223 152"/></g>
   <ellipse cx="96" cy="80" rx="6" ry="3.5" fill="#ff9aa8" opacity=".7"/><ellipse cx="138" cy="80" rx="6" ry="3.5" fill="#ff9aa8" opacity=".7"/>
   <path d="M213 32Q213 20 224 20Q235 20 235 31Q235 39 224 43V50" fill="none" stroke="#e0457b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
   <circle cx="224" cy="63" r="5.5" fill="#e0457b"/>`,
);
