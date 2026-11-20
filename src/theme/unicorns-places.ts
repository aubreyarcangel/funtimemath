/**
 * Sparkle's places: where each game happens in her meadow, drawn on its hub
 * tile under the game's own sky. Flash frame is a castle tower with a round
 * window and a spyglass peeking out; Bond builder is a rainbow bridge from one
 * cloud to another; Make-ten mover is a striped balloon taking three friends
 * over; Match maker is a pond crossed by two rows of stepping stones, one
 * under the other, the bottom row one stone longer. Four silhouettes: a tall
 * tower, a wide arch, a round balloon and two rows.
 * Original art in the world's bold-sticker style: flat fills, ink outlines.
 */
import { placeSvg } from './places';
import { INK, inked } from './sticker';
import type { Place } from './types';

const MEADOW = '#a8f0c6';
const line = (fill: string) => inked(fill, 3.5);

const HILL =
  'M-10 210C5 198 46.7 188.7 80 188C113.3 187.3 151.7 206 190 206C228.3 206 290 179 310 188C330 197 363.3 248 310 260C256.7 272 43.3 268.3 -10 260C-63.3 251.7 -25 222 -10 210Z';

/** A small outlined cloud, about 76 × 28, its foot centred on (x, y). */
const cloud = (x: number, y: number, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s}) translate(-60 -209.4)" d="M24.7 207.8C19.1 206.1 24.9 201.6 26.4 199.4C27.9 197.1 31.7 196.4 34 194.3C36.2 192.2 37.2 189 39.8 186.8C42.5 184.5 46.3 182 49.9 180.9C53.6 179.8 58 179.3 61.7 180C65.3 180.7 69.2 183.1 71.8 185.1C74.3 187 74.4 190.5 76.8 191.8C79.2 193.1 83.2 191.5 86 192.6C88.8 193.8 91.9 196 93.6 198.5C95.3 201 101.7 205.9 96.1 207.8C90.5 209.6 71.9 209.4 60 209.4C48.1 209.4 30.3 209.4 24.7 207.8Z" ${line('#ffffff')}/>`;

/** Flash frame: a castle tower with a glowing round window and a spyglass peeking out of it. */
const tower: Place = (sky) =>
  placeSvg(
    'castle-tower',
    `<rect width="300" height="250" fill="${sky}"/>
     ${cloud(60, 72.8)}
     <path d="${HILL}" ${line(MEADOW)}/>
     <path d="M108 80H192V230H108Z" ${line('#ffffff')}/>
     <path d="M96 86L150 8L204 86Z" ${line('#ff7eb3')}/>
     <circle cx="150" cy="132" r="26" ${line('#fff3a6')}/>
     <path d="M162 126L214 108L218 120L166 140Z" ${line('#8a6a52')}/>
     <ellipse cx="216" cy="114" rx="7" ry="9" ${line('#c9a0e0')}/>
     <path d="M134 230V206Q150 186 166 206V230Z" ${line('#ff418f')}/>`,
  );

/** Bond builder: a rainbow bridge from one cloud to another over the meadow. */
const rainbowBridge: Place = (sky) =>
  placeSvg(
    'rainbow-bridge',
    `<rect width="300" height="250" fill="${sky}"/>
     <path d="M40 196A110 118 0 0 1 260 196" fill="none" stroke="#ff5fa2" stroke-width="16"/>
     <path d="M56 196A94 102 0 0 1 244 196" fill="none" stroke="#ffc93c" stroke-width="16"/>
     <path d="M72 196A78 86 0 0 1 228 196" fill="none" stroke="#7be08f" stroke-width="16"/>
     <path d="M88 196A62 70 0 0 1 212 196" fill="none" stroke="#4fb8ff" stroke-width="16"/>
     <path d="M32 196A118 126 0 0 1 268 196M104 196A46 54 0 0 1 196 196" fill="none" stroke="${INK}" stroke-width="4"/>
     <path d="M-10 212C5 200.3 46.7 190.7 80 190C113.3 189.3 151.7 208 190 208C228.3 208 290 181.3 310 190C330 198.7 363.3 248.3 310 260C256.7 271.7 43.3 268 -10 260C-63.3 252 -25 223.7 -10 212Z" ${line(MEADOW)}/>
     ${cloud(60, 209.4)}${cloud(240, 209.4)}`,
  );

/** Make-ten mover: a striped balloon taking a little group of three friends over to a cloud. */
const balloon: Place = (sky) =>
  placeSvg(
    'balloon-ride',
    `<rect width="300" height="250" fill="${sky}"/>
     ${cloud(250, 206, 1.15)}
     <path d="M118 140L130 172M182 140L170 172" stroke="#6a5240" stroke-width="3"/>
     <ellipse cx="150" cy="84" rx="62" ry="70" ${line('#ffffff')}/>
     <ellipse cx="150" cy="84" rx="22" ry="70" ${line('#ff7eb3')}/>
     <path d="M104 52Q150 30 196 52M92 96Q150 120 208 96" fill="none" stroke="#ff7eb3" stroke-width="10" opacity=".85"/>
     <circle cx="136" cy="170" r="9" ${line('#ffd9e8')}/><circle cx="150" cy="166" r="9" ${line('#fff2c2')}/><circle cx="164" cy="170" r="9" ${line('#d9ecff')}/>
     <path d="M130 172H170C176 172 176 174 176 178V196C176 200 176 202 170 202H130C124 202 124 200 124 196V178C124 174 124 172 130 172Z" ${line('#c9864f')}/>`,
  );

/** Match maker: a pond crossed by two rows of round stepping stones, a row over a row, one extra at the end. */
const steppingStones: Place = (sky) => {
  const stone = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="11" ${line('#f3e8ff')}/><ellipse cx="${x - 6}" cy="${y - 3}" rx="6" ry="2.5" fill="#ffffff"/>`;
  const row = (y: number, count: number) => Array.from({ length: count }, (_, i) => stone(62 + i * 44, y)).join('');
  return placeSvg(
    'stepping-stones',
    `<rect width="300" height="250" fill="${sky}"/>
     ${cloud(240, 60)}
     <path d="M-10 96C60 84 240 84 310 94V260H-10Z" ${line(MEADOW)}/>
     <path d="M14 250C8 170 40 108 150 104C260 108 292 170 286 250Z" ${line('#9fe2ff')}/>
     ${row(132, 4)}${row(174, 5)}
     <path d="M30 206q12-6 24 0M244 210q12-6 24 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`,
  );
};

export const unicornPlaces = { 'flash-frame': tower, 'bond-builder': rainbowBridge, 'make-ten-mover': balloon, 'match-maker': steppingStones } as const;
