/**
 * Sparkle's places: where each game happens in her meadow, drawn on its hub
 * tile under the game's own sky. Flash frame is a castle tower with a round
 * window and a spyglass peeking out; Bond builder is a rainbow bridge from one
 * cloud to another; Make-ten mover is a striped balloon taking three friends
 * over; Match maker is a pond crossed by two rows of stepping stones, one
 * under the other, the bottom row one stone longer; Steady scale is a garden
 * post with a golden arm and a dish of flowers hung evenly from each end; Many
 * ways is three picture cards pegged on a ribbon between two posts, each with
 * two little groups of hearts; Story boxes is a big open book under the moon;
 * Equal cuts is a long iced cake cut in three on a table. Eight silhouettes: a
 * tall tower, a wide arch, a round balloon, two rows, a T with two dishes, a line
 * of cards, an open book and a row of cake blocks.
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

/**
 * Make-ten mover: a balloon in even stripes across, pink, white and yellow, taking a
 * little group of three friends over to a cloud.
 */
const balloon: Place = (sky) => {
  // The envelope is a circle-ish oval centred on (150, 84), 124 wide and 140 tall;
  // each stripe runs right across it, its edges bowed a little like the balloon.
  const across = (y: number) => 62 * Math.sqrt(1 - ((y - 84) / 70) ** 2);
  const edge = (y: number) => `${(150 - across(y)).toFixed(1)} ${y}Q150 ${y + 12} ${(150 + across(y)).toFixed(1)} ${y}`;
  const stripe = (top: number, bottom: number, fill: string) =>
    `<path d="M${edge(top)}A62 70 0 0 1 ${(150 + across(bottom)).toFixed(1)} ${bottom}Q150 ${bottom + 12} ${(150 - across(bottom)).toFixed(1)} ${bottom}A62 70 0 0 1 ${(150 - across(top)).toFixed(1)} ${top}Z" fill="${fill}"/>`;
  return placeSvg(
    'balloon-ride',
    `<rect width="300" height="250" fill="${sky}"/>
     ${cloud(250, 206, 1.15)}
     <path d="M118 140L130 172M182 140L170 172" stroke="#6a5240" stroke-width="3"/>
     <ellipse cx="150" cy="84" rx="62" ry="70" fill="#ffffff"/>
     <path d="M103.3 38A62 70 0 0 1 196.7 38Q150 50 103.3 38Z" fill="#ff7eb3"/>
     ${stripe(66, 102, '#ffc93c')}
     <path d="M103.3 130Q150 142 196.7 130A62 70 0 0 1 103.3 130Z" fill="#ff7eb3"/>
     <path d="M${edge(38)}M${edge(66)}M${edge(102)}M${edge(130)}" fill="none" stroke="${INK}" stroke-width="3"/>
     <ellipse cx="150" cy="84" rx="62" ry="70" fill="none" stroke="${INK}" stroke-width="3.5"/>
     <circle cx="136" cy="170" r="9" ${line('#ffd9e8')}/><circle cx="150" cy="166" r="9" ${line('#fff2c2')}/><circle cx="164" cy="170" r="9" ${line('#d9ecff')}/>
     <path d="M130 172H170C176 172 176 174 176 178V196C176 200 176 202 170 202H130C124 202 124 200 124 196V178C124 174 124 172 130 172Z" ${line('#c9864f')}/>`,
  );
};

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

/** A dish hung on two strings from (x, top), its rim at `y`, holding two flowers. */
const dish = (x: number, top: number, y: number) => {
  const flower = (cx: number, cy: number, petal: string) =>
    `<circle cx="${cx}" cy="${cy}" r="9" ${inked(petal, 2.5)}/><circle cx="${cx}" cy="${cy}" r="3.5" fill="#ffc93c"/>`;
  return `<path d="M${x} ${top}L${x - 28} ${y}M${x} ${top}L${x + 28} ${y}" stroke="${INK}" stroke-width="2.5"/>
     ${flower(x - 10, y - 6, '#ffffff')}${flower(x + 10, y - 8, '#fff3a6')}
     <path d="M${x - 32} ${y}H${x + 32}C${x + 30} ${y + 14} ${x + 18} ${y + 20} ${x} ${y + 20}C${x - 18} ${y + 20} ${x - 30} ${y + 14} ${x - 32} ${y}Z" ${line('#ff9ec7')}/>`;
};

/** Steady scale: a garden post with a golden arm, a dish of flowers hung evenly from each end. */
const flowerScales: Place = (sky) =>
  placeSvg(
    'flower-scales',
    `<rect width="300" height="250" fill="${sky}"/>
     ${cloud(250, 52, 0.9)}
     <path d="${HILL}" ${line(MEADOW)}/>
     <path d="M144 84H156V200H144Z" ${line('#ffffff')}/>
     <path d="M124 214C124 204 134 198 150 198C166 198 176 204 176 214Z" ${line('#ffffff')}/>
     <path d="M56 78H244C250 78 250 90 244 90H56C50 90 50 78 56 78Z" ${line('#ffc93c')}/>
     <circle cx="150" cy="70" r="10" ${line('#ff7eb3')}/>
     ${dish(64, 90, 146)}${dish(236, 90, 146)}`,
  );

/** One picture card pegged at (x, y), turned by `turn` degrees, with `a` pink hearts over `b` blue ones. */
const card = (x: number, y: number, turn: number, a: number, b: number) => {
  const heart = (cx: number, cy: number, fill: string) =>
    `<path d="M${cx} ${cy + 5}C${cx - 9} ${cy - 1} ${cx - 7} ${cy - 9} ${cx} ${cy - 5}C${cx + 7} ${cy - 9} ${cx + 9} ${cy - 1} ${cx} ${cy + 5}Z" fill="${fill}"/>`;
  const row = (cy: number, count: number, fill: string) => Array.from({ length: count }, (_, i) => heart(-((count - 1) * 7) + i * 14, cy, fill)).join('');
  return `<g transform="translate(${x} ${y}) rotate(${turn})">
     <path d="M-24 0H24C30 0 32 2 32 8V78C32 84 30 86 24 86H-24C-30 86 -32 84 -32 78V8C-32 2 -30 0 -24 0Z" ${line('#ffffff')}/>
     ${row(28, a, '#ff5fa2')}<path d="M-20 44H20" stroke="#ffd9e8" stroke-width="3"/>${row(62, b, '#4fb8ff')}
     <path d="M-5 -10H5V8H-5Z" ${inked('#ffc93c', 2.5)}/>
   </g>`;
};

/** Many ways: three picture cards pegged on a ribbon between two posts, each with two little groups of hearts. */
const cardLine: Place = (sky) =>
  placeSvg(
    'card-line',
    `<rect width="300" height="250" fill="${sky}"/>
     ${cloud(150, 44, 0.8)}
     <path d="${HILL}" ${line(MEADOW)}/>
     <path d="M20 70H34V212H20ZM266 70H280V212H266Z" ${line('#ffffff')}/>
     <circle cx="27" cy="66" r="9" ${line('#ff7eb3')}/><circle cx="273" cy="66" r="9" ${line('#ff7eb3')}/>
     <path d="M27 76Q150 116 273 76" fill="none" stroke="#c9864f" stroke-width="4"/>
     ${card(84, 98, -6, 3, 2)}${card(150, 106, 0, 4, 1)}${card(216, 98, 6, 2, 3)}`,
  );

/** Story boxes: a big open storybook on the hill at night, stars rising from its pages. */
const storybook: Place = (sky) => {
  const star = (x: number, y: number, s: number, fill: string) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -14L4 -4L14 -4L6 3L9 13L0 7L-9 13L-6 3L-14 -4L-4 -4Z" ${line(fill)}/>`;
  return placeSvg(
    'storybook',
    `<rect width="300" height="250" fill="${sky}"/>
     <path d="M246 20C226 24 216 46 226 64C236 80 258 82 270 70C250 70 236 44 246 20Z" ${line('#fff3c4')}/>
     <circle cx="40" cy="40" r="4" fill="#ffffff"/><circle cx="96" cy="22" r="3" fill="#ffffff"/><circle cx="176" cy="30" r="3" fill="#ffffff"/><circle cx="270" cy="112" r="4" fill="#fff3c4"/><circle cx="24" cy="100" r="3" fill="#ffffff"/>
     <path d="${HILL}" ${line('#6cc04a')}/>
     <path d="M46 128C84 118 124 122 150 138C176 122 216 118 254 128V220C216 210 176 214 150 228C124 214 84 210 46 220Z" ${line('#ff7eb3')}/>
     <path d="M58 122C92 112 126 116 150 132V216C126 202 92 200 58 208Z" ${line('#ffffff')}/>
     <path d="M242 122C208 112 174 116 150 132V216C174 202 208 200 242 208Z" ${line('#ffffff')}/>
     <path d="M74 142C96 137 116 139 134 147M74 160C96 155 116 157 134 165M74 178C96 173 116 175 134 183" fill="none" stroke="#ffb6d3" stroke-width="5" stroke-linecap="round"/>
     <path d="M196 148C184 136 170 150 196 178C222 150 208 136 196 148Z" ${line('#ff6a8a')}/>
     ${star(116, 86, 1.1, '#ffd23f')}${star(156, 64, 0.8, '#ff9ccb')}${star(188, 94, 1, '#ffd23f')}`,
  );
};

/** Equal cuts: a long iced cake on a table in the meadow, cut into three, its pieces a little apart. */
const cutCake: Place = (sky) => {
  const piece = (x: number) =>
    `<path d="M${x} 104H${x + 62}V172H${x}Z" ${line('#ffd98f')}/><path d="M${x} 134H${x + 62}V146H${x}Z" ${line('#ff7eb3')}/><path d="M${x - 3} 92H${x + 65}V112Q${x + 57} 126 ${x + 48} 112Q${x + 40} 124 ${x + 31} 112Q${x + 22} 126 ${x + 14} 112Q${x + 6} 122 ${x - 3} 112Z" ${line('#ffffff')}/><path d="M${x + 31} 92C${x + 18} 80 ${x + 20} 66 ${x + 31} 72C${x + 42} 66 ${x + 44} 80 ${x + 31} 92Z" ${line('#ff5c7a')}/>`;
  return placeSvg(
    'cut-cake',
    `<rect width="300" height="250" fill="${sky}"/>
     ${cloud(64, 52, 0.9)}${cloud(238, 44, 0.7)}
     <path d="${HILL}" ${line(MEADOW)}/>
     <path d="M66 184H88V226H66ZM212 184H234V226H212Z" ${line('#c9864f')}/>
     <path d="M28 172H272V190H28Z" ${line('#fff3a6')}/>
     ${piece(42)}${piece(119)}${piece(196)}`,
  );
};

/** Bridge builder: a jetty of painted planks running out over a lake, a flag at its end. Not a bridge: Bond builder's place is one. */
const jetty: Place = (sky) => {
  const plank = (y: number, half: number, fill: string) => `<path d="M${150 - half} ${y}H${150 + half}V${y + 24}H${150 - half}Z" ${line(fill)}/>`;
  return placeSvg(
    'jetty',
    `<rect width="300" height="250" fill="${sky}"/>
     ${cloud(60, 54, 0.8)}${cloud(244, 62, 0.7)}
     <path d="M-10 112H310V260H-10Z" ${line('#9fe2ff')}/>
     <path d="M18 150q15 -8 30 0M250 142q15 -8 30 0M30 206q15 -8 30 0M246 200q15 -8 30 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
     <path d="M150 104V26" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M153 26L206 44L153 62Z" ${line('#ff7eb3')}/>
     ${plank(100, 40, '#fff3a6')}${plank(124, 50, '#ffc2d8')}${plank(148, 60, '#fff3a6')}${plank(172, 70, '#ffc2d8')}${plank(196, 80, '#fff3a6')}${plank(220, 90, '#ffc2d8')}`,
  );
};

export const unicornPlaces = {
  'flash-frame': tower,
  'bond-builder': rainbowBridge,
  'make-ten-mover': balloon,
  'match-maker': steppingStones,
  'steady-scale': flowerScales,
  'many-ways': cardLine,
  'story-boxes': storybook,
  'equal-cuts': cutCake,
  'bridge-builder': jetty,
} as const;
