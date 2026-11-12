/**
 * Rex's places: where each game happens in his valley, drawn on its hub tile
 * under the game's own sky. Flash frame is a cave with two eyes peeking out;
 * Bond builder is a log bridge across a river; Make-ten mover is a nest with
 * eggs rolling in to fill it; Match maker is a sandy flat with two rows of
 * footprints, one under the other, the bottom row one print longer. Four
 * silhouettes: a dome, a long log, a bowl and two rows.
 * Original art in the world's bold-sticker style: flat fills, ink outlines.
 */
import { placeSvg, tones } from './places';
import { INK, inked } from './sticker';
import type { Place } from './types';

const GRASS = '#7ad65a';
const LEAF = '#4fc35a';
const WOOD = '#c9864f';
const line = (fill: string) => inked(fill, 3.5);

/** A five-leaf tuft rising from (x, y), mirrored when `flip`. */
const tuft = (x: number, y: number, s: number, flip = false) => {
  const leaf = (dx: number, dy: number, ry: number, turn: number) =>
    `<ellipse cx="${dx}" cy="${dy}" rx="6" ry="${ry}" transform="rotate(${turn} ${dx} ${dy})" ${line(LEAF)}/>`;
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${leaf(-14, 4, 17, -70)}${leaf(-9, -3, 17, -40)}${leaf(-1, -10, 21, -10)}${leaf(9, -6, 17, 20)}${leaf(16, -1, 17, 50)}</g>`;
};

/** A low hill along the bottom of a place. */
const HILL =
  'M-10 206C5 193.3 46.7 184.7 80 184C113.3 183.3 151.7 202 190 202C228.3 202 290 174.3 310 184C330 193.7 363.3 247.3 310 260C256.7 272.7 43.3 269 -10 260C-63.3 251 -25 218.7 -10 206Z';

/** Flash frame: a round, rocky cave with two bright eyes peeking out of the dark. */
const cave: Place = (sky) => {
  const t = tones(sky);
  return placeSvg(
    'peeking-cave',
    `<rect width="300" height="250" fill="${sky}"/>
     <circle cx="240" cy="56" r="30" ${line(t.pale)}/>
     <path d="M8 212C-35.7 200 16.3 162.7 30 140C43.7 117.3 70 89 90 76C110 63 129.7 62 150 62C170.3 62 192 63 212 76C232 89 256.7 117.3 270 140C283.3 162.7 335.7 200 292 212C248.3 224 51.7 224 8 212Z" ${line('#c9b8a8')}/>
     <ellipse cx="200" cy="120" rx="40" ry="22" ${line('#a99686')} opacity="0.4"/>
     <path d="M96 214C79 205 93 175 102 160C111 145 134 124 150 124C166 124 189 145 198 160C207 175 221 205 204 214C187 223 113 223 96 214Z" ${line('#3a2f4a')}/>
     <ellipse cx="134" cy="172" rx="12" ry="13" ${line('#fff8e8')}/><ellipse cx="166" cy="172" rx="12" ry="13" ${line('#fff8e8')}/>
     <ellipse cx="137" cy="174" rx="6" ry="7" fill="${INK}"/><ellipse cx="169" cy="174" rx="6" ry="7" fill="${INK}"/>
     <circle cx="135" cy="171" r="2" fill="#fff"/><circle cx="167" cy="171" r="2" fill="#fff"/>
     <path d="${HILL}" ${line(GRASS)}/>
     ${tuft(36, 200, 1)}${tuft(264, 200, 1, true)}`,
  );
};

/** Bond builder: a log laid across a river between two grassy banks. */
const logBridge: Place = (sky) => {
  const t = tones(sky);
  return placeSvg(
    'log-bridge',
    `<rect width="300" height="250" fill="${sky}"/>
     <circle cx="60" cy="50" r="26" ${line(t.pale)}/>
     <path d="M-10 170H310V260H-10Z" ${line('#9fe2ff')}/>
     <path d="M30 200q15 -8 30 0M200 220q15 -8 30 0M120 236q15 -8 30 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
     <path d="M-10 146C1.7 125.7 41 135.7 60 138C79 140.3 95.3 139.7 104 160C112.7 180.3 131 243.3 112 260C93 276.7 10.3 279 -10 260C-30.3 241 -21.7 166.3 -10 146Z" ${line(GRASS)}/>
     <path d="M310 146C298.3 125.7 259 135.7 240 138C221 140.3 204.7 139.7 196 160C187.3 180.3 169 243.3 188 260C207 276.7 289.7 279 310 260C330.3 241 321.7 166.3 310 146Z" ${line(GRASS)}/>
     <path d="M69 132C99.5 129.2 204.5 129.2 235 132C255 134 252 140 252 149C252 158 255 164 235 166C204.5 168.8 99.5 168.8 69 166C49 164 52 158 52 149C52 140 49 134 69 132Z" ${line(WOOD)}/>
     <ellipse cx="250" cy="149" rx="14" ry="17" ${line('#ffd9a0')}/>
     <ellipse cx="250" cy="149" rx="6" ry="8" ${line(WOOD)}/>
     ${tuft(24, 134, 0.9)}${tuft(282, 134, 0.9, true)}`,
  );
};

/** One of his spotted eggs, standing at (x, y) (its middle), turned by `turn` degrees. */
const egg = (x: number, y: number, s: number, turn = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">
     <path d="M0-23C13-23 19-6 19 4C19 16 11 22 0 22S-19 16-19 4C-19-6-13-23 0-23Z" ${line('#fff6dc')}/>
     <circle cx="-6" cy="-6" r="3.8" fill="#5fd068"/><circle cx="7" cy="5" r="3.2" fill="#ff8a3d"/><circle cx="-4" cy="11" r="2.4" fill="#ffd84a"/>
   </g>`;

/** Make-ten mover: a twig nest of eggs, with two more eggs rolling in to fill it. */
const nest: Place = (sky) => {
  const t = tones(sky);
  return placeSvg(
    'egg-nest',
    `<rect width="300" height="250" fill="${sky}"/>
     <circle cx="246" cy="48" r="26" ${line(t.pale)}/>
     <path d="${HILL}" ${line(GRASS)}/>
     ${egg(112, 136, 1.2, -8)}${egg(150, 130, 1.25)}${egg(188, 136, 1.2, 8)}
     <path d="M70 150C72 196 112 214 150 214C188 214 228 196 230 150C200 162 100 162 70 150Z" ${line(WOOD)}/>
     <path d="M84 168Q150 184 216 168M96 188Q150 202 204 188" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
     ${egg(40, 168, 1, -30)}${egg(262, 170, 1, 30)}
     <path d="M8 172h14M12 160h10M278 174h14M280 162h10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
     ${tuft(28, 204, 0.9)}${tuft(274, 204, 0.9, true)}`,
  );
};

/** One three-toed footprint pressed into the sand at (x, y), toes up. */
const print = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})">
     <ellipse cx="0" cy="6" rx="10" ry="11" ${inked('#8a5a36', 2.5)}/>
     <ellipse cx="-11" cy="-10" rx="4.6" ry="8.5" transform="rotate(-24 -11 -10)" ${inked('#8a5a36', 2.5)}/>
     <ellipse cx="0" cy="-14" rx="4.6" ry="9" ${inked('#8a5a36', 2.5)}/>
     <ellipse cx="11" cy="-10" rx="4.6" ry="8.5" transform="rotate(24 11 -10)" ${inked('#8a5a36', 2.5)}/>
   </g>`;

/** Match maker: a sandy flat where two dinosaurs walked side by side, a row of prints over a row of prints, one extra at the end. */
const footprints: Place = (sky) => {
  const t = tones(sky);
  const row = (y: number, count: number) => Array.from({ length: count }, (_, i) => print(62 + i * 44, y)).join('');
  return placeSvg(
    'footprint-flat',
    `<rect width="300" height="250" fill="${sky}"/>
     <circle cx="56" cy="44" r="24" ${line(t.pale)}/>
     <path d="M-10 92C60 80 240 78 310 90V260H-10Z" ${line('#f6d79a')}/>
     ${row(124, 4)}${row(170, 5)}
     ${tuft(24, 96, 0.8)}${tuft(278, 94, 0.8, true)}`,
  );
};

export const dinosaurPlaces = { 'flash-frame': cave, 'bond-builder': logBridge, 'make-ten-mover': nest, 'match-maker': footprints } as const;
