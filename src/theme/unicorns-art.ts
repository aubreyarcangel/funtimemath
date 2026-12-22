/**
 * Sparkle's world: a pink meadow with a rainbow and a little castle, and
 * Sparkle's own unicorn, one of the Sky crew (crew.ts, Interpretation 73). Original art in the bold-sticker style the owner
 * chose (issue #19, direction B): thick ink outlines, flat bright fills with a
 * shine, white sticker edges. The newcomers' drawings are in crew-kinds.ts;
 * this file gives the unicorn her colours and builds the world's layers.
 */
import { shift } from './colour';
import { CREW_VIEWBOX, type CrewPalette } from './crew-pieces';
import { skyUnicorn } from './crew';
import { unicornPlaces } from './unicorns-places';
import { daisyfoal, meadowhorn, shellfin, skyhoof } from './crew-kinds';
import { svg } from './sky';
import { INK, inked, stickerCloud, stickerDot, stickerDrop, stickerSvg } from './sticker';
import type { Colours, Pose, World } from './types';

const P = 'unicorns';

/** Sparkle's unicorn: hot pink, a cream belly, a rainbow mane, and the Sky Tiger's gold on her wings and hooves. */
const own: Colours = { body: '#ff5c9d', belly: '#fff2d7', accent: '#f5c542' };
const OWN: CrewPalette = {
  body: own.body,
  far: '#dd3f80',
  light: '#ffa3c8',
  belly: own.belly,
  trim: own.accent,
  wing: [own.accent, '#ffe48a', '#fff3c0'],
  accent: own.accent,
  mane: ['#ff4b5c', '#ff9330', '#ffd23f', '#5fd068', '#38b6ff', '#ff74bd'],
};

/** A family's unicorn: its body, and a mane, wings and hooves in its accent and lighter ones. */
function palette(c: Colours): CrewPalette {
  if (c === own) return OWN;
  const light = shift(c.accent, 14);
  return {
    body: c.body,
    far: shift(c.body, -9),
    light: shift(c.body, 8),
    belly: c.belly,
    trim: c.accent,
    wing: [light, shift(c.accent, 22), shift(c.accent, 30)],
    accent: c.accent,
    mane: [c.accent, light, c.accent, light, c.accent, light],
  };
}

/** The unicorn, facing right, standing on y = 297 of its box. Calm: reared up, a closed smile. Happy: a leap, mouth open, wings high, twinkles. */
function unicorn(pose: Pose, c: Colours = own): string {
  return stickerSvg(P, CREW_VIEWBOX, 'xMidYMax meet', (url) => skyUnicorn(pose, palette(c), url));
}

/** A drawing of a new kind of its own (Daisyfoal, Skyhoof and the rest). */
const kindOf = (draw: (sticker: string) => string) => stickerSvg(P, CREW_VIEWBOX, 'xMidYMax meet', draw);

/** A spotted egg sticker: pale pink, outlined, with lilac and sky spots. */
const EGG_PATH = 'M80 14C120 14 146 92 146 130C146 168 118 188 80 188S14 168 14 130C14 92 40 14 80 14Z';
const egg = (() => {
  const drop = stickerDrop(P);
  return svg(
    '0 0 160 200',
    'xMidYMid meet',
    `${drop.defs}
     <ellipse cx="80" cy="194" rx="50" ry="5" fill="${INK}" opacity=".14"/>
     <g filter="${drop.url}"><path d="${EGG_PATH}" fill="#fff" stroke="#fff" stroke-width="17" stroke-linejoin="round"/></g>
     <path d="${EGG_PATH}" ${inked('#ffe4f1')}/>
     <g stroke="${INK}" stroke-width="3"><circle cx="56" cy="84" r="11" fill="#c9a8ff"/><circle cx="104" cy="124" r="13" fill="#c9a8ff"/><circle cx="62" cy="150" r="8" fill="#c9a8ff"/>
       <circle cx="100" cy="66" r="7" fill="#9fe0ff"/><circle cx="42" cy="120" r="6" fill="#9fe0ff"/><circle cx="114" cy="164" r="6" fill="#ffd84a"/></g>
     <ellipse cx="56" cy="46" rx="14" ry="7" transform="rotate(-38 56 46)" fill="#fff" opacity=".8"/>`,
  );
})();

const HILL_BACK = '#a8f0c6';
const HILL_FRONT = '#7ddca6';
const BLOSSOM = '#ff8fc2';
const BLOSSOM_LIGHT = '#ffd1e8';
const TRUNK = '#c98a5c';

/** A blossom tree: an outlined trunk and three round puffs, its foot at (0, 0). */
const tree = (s: number) =>
  `<g transform="scale(${s})">
     <path d="M-4 -110C-2 -112 2 -112 4 -110L6 0H-6Z" ${inked(TRUNK)}/>
     <ellipse cx="-41" cy="-132" rx="41" ry="37" ${inked(BLOSSOM)}/>
     <ellipse cx="36" cy="-134" rx="43" ry="40" ${inked(BLOSSOM)}/>
     <ellipse cx="0" cy="-180" rx="50" ry="46" ${inked(BLOSSOM)}/>
     <ellipse cx="-14" cy="-139" rx="24" ry="22" ${inked(BLOSSOM_LIGHT)}/>
     <ellipse cx="26" cy="-180" rx="19" ry="18" ${inked(BLOSSOM_LIGHT)}/>
   </g>`;

const left = svg('0 0 320 520', 'xMinYMax meet', `<g transform="translate(120 470)">${tree(1.5)}</g>`);
const right = svg('0 0 320 520', 'xMaxYMax meet', `<g transform="translate(220 490)">${tree(1.1)}</g>`);

/** One band of the rainbow: an ink line under the colour, so each band is outlined. */
const band = (r: number, colour: string) =>
  `<path d="M${-r} 0A${r} ${r * 0.9} 0 0 1 ${r} 0" fill="none" stroke="${INK}" stroke-width="36"/><path d="M${-r} 0A${r} ${r * 0.9} 0 0 1 ${r} 0" fill="none" stroke="${colour}" stroke-width="26"/>`;

export const unicornWorld: World = {
  sky: ['#ffd3ef', '#ffe9f7'],
  calm: '#fdf0f5',
  fadedInk: '#6a2c6e',
  stands: 'lighter',
  farBase: HILL_BACK,
  heavens: svg(
    '0 0 1600 640',
    'xMidYMin slice',
    `<g transform="translate(80 0) scale(1.22)">
       <circle cx="990" cy="140" r="64" ${inked('#fff3a6')}/>
       ${stickerCloud(230, 159, 0.9)}${stickerCloud(720, 112, 0.7)}
     </g>`,
  ),
  far: svg(
    '0 0 1600 360',
    'xMidYMax slice',
    `<g transform="translate(760 360)">${band(300, '#ff5fa2')}${band(270, '#ffc93c')}${band(240, '#7be08f')}${band(210, '#4fb8ff')}</g>
     <g transform="translate(1190 176) scale(.85)">
       <path d="M0 0H44V200H0Z" ${inked('#ffffff')}/><path d="M-12 4L22 -64L56 4Z" ${inked('#ff7eb3')}/>
       <path d="M60 40H112V200H60Z" ${inked('#ffffff')}/><path d="M50 44L86 -16L122 44Z" ${inked('#ff7eb3')}/>
       <ellipse cx="22" cy="46" rx="10" ry="13" ${inked('#ffd23f')}/>
     </g>
     <path d="M0 330C400 316 1200 316 1600 330V360H0Z" fill="${HILL_BACK}"/>`,
  ),
  ground: svg(
    '0 0 1600 400',
    'xMidYMax slice',
    `<g transform="translate(0 -712) scale(1.356)">
       <path d="M-40 625.3C-19 584.9 44 618.6 86 617.5C128 616.5 170 617 212 619.1C254 621.2 296 625.4 338 630.1C380 634.8 422 641.5 464 647.3C506 653 548 659.8 590 664.7C632 669.6 674 674.1 716 676.5C758 678.9 800 679.7 842 678.9C884 678.2 926 675.2 968 671.9C1010 668.5 1052 663.2 1094 658.7C1136 654.3 1199 611.8 1220 645.3C1241 678.9 1430 824.2 1220 860C1010 895.8 170 899.1 -40 860C-250 820.9 -61 665.7 -40 625.3Z" ${inked(HILL_BACK)}/>
       <path d="M-40 701.8C-19 677 44 707.4 86 711.2C128 714.9 170 720.1 212 724.3C254 728.5 296 733.3 338 736.5C380 739.8 422 742.5 464 743.6C506 744.7 548 744.5 590 743.2C632 741.9 674 738.9 716 735.8C758 732.7 800 728.3 842 724.7C884 721.1 926 717 968 714.5C1010 711.9 1052 709.8 1094 709.4C1136 709 1199 686.7 1220 711.8C1241 736.9 1430 835.3 1220 860C1010 884.7 170 886.4 -40 860C-250 833.6 -61 726.6 -40 701.8Z" ${inked(HILL_FRONT)}/>
       <g class="play-only">${stickerDot(560, 776, '#ff6a8a')}${stickerDot(620, 792, '#ffffff')}${stickerDot(780, 780, '#ffd84a')}${stickerDot(400, 770, '#ffffff')}${stickerDot(920, 772, '#ff6a8a')}</g>
     </g>`,
  ),
  left,
  right,
  character: unicorn,
  colours: own,
  masteryColours: { body: '#7fe0a0', belly: '#f0fff9', accent: '#fffdf2' },
  egg,
  kinds: {
    button: kindOf(daisyfoal),
    feather: kindOf(skyhoof),
    splish: kindOf(shellfin),
    skip: kindOf(meadowhorn),
  },
  places: unicornPlaces,
};
