/**
 * Rex's world: a sunny valley with a little volcano, and Rex's own dragon, one of the Sky crew
 * (crew.ts, Interpretation 73).
 * Original art in the bold-sticker style the owner chose (issue #19, direction
 * B): thick ink outlines, flat bright fills with a shine, white sticker edges.
 * The newcomers' drawings are in crew-kinds.ts; this file gives the dragon
 * its colours and builds the world's layers.
 */
import { relative, shift } from './colour';
import { CREW_VIEWBOX, type CrewPalette } from './crew-pieces';
import { skyDragon } from './crew';
import { acorntail, cliffswooper, thornfrill, treetopper } from './crew-kinds';
import { dinosaurPlaces } from './dinosaurs-places';
import { svg } from './sky';
import { INK, inked, stickerBush, stickerCloud, stickerDot, stickerDrop, stickerSvg } from './sticker';
import type { Colours, Pose, World } from './types';

const P = 'dinosaurs';

/** Rex's dragon: green, a cream belly, and the Sky Tiger's gold on its wings and spikes. */
const own: Colours = { body: '#3cb54a', belly: '#fff2d7', accent: '#f5c542' };
/** Its far legs, a shade deeper than its body, and the shine on its head. */
const OWN_FAR = '#2f9a3c';
const OWN_LIGHT = '#8be38a';

function palette(c: Colours): CrewPalette {
  return {
    body: c.body,
    far: relative(c.body, own.body, OWN_FAR),
    light: relative(c.body, own.body, OWN_LIGHT),
    belly: c.belly,
    trim: c.accent,
    wing: [c.accent, shift(c.accent, 7), shift(c.accent, 16)],
    accent: c.accent,
    mane: [],
  };
}

/** The dragon, facing right, standing on y = 297 of its box. Calm: reared up, a closed smile. Happy: a leap, mouth open, wings high, twinkles. */
function dragon(pose: Pose, c: Colours = own): string {
  return stickerSvg(P, CREW_VIEWBOX, 'xMidYMax meet', (url) => skyDragon(pose, palette(c), url));
}

/** A drawing of a new kind of its own (Thornfrill, Treetopper and the rest). */
const kindOf = (draw: (sticker: string) => string) => stickerSvg(P, CREW_VIEWBOX, 'xMidYMax meet', draw);

/** A spotted egg sticker: cream, outlined, with green and orange spots. */
const EGG_PATH = 'M80 14C120 14 146 92 146 130C146 168 118 188 80 188S14 168 14 130C14 92 40 14 80 14Z';
const egg = (() => {
  const drop = stickerDrop(P);
  return svg(
    '0 0 160 200',
    'xMidYMid meet',
    `${drop.defs}
     <ellipse cx="80" cy="194" rx="50" ry="5" fill="${INK}" opacity=".14"/>
     <g filter="${drop.url}"><path d="${EGG_PATH}" fill="#fff" stroke="#fff" stroke-width="17" stroke-linejoin="round"/></g>
     <path d="${EGG_PATH}" ${inked('#fff6dc')}/>
     <g stroke="${INK}" stroke-width="3"><ellipse cx="56" cy="84" rx="13" ry="10" fill="${own.body}"/><ellipse cx="104" cy="124" rx="16" ry="12" fill="${own.body}"/><ellipse cx="62" cy="150" rx="10" ry="8" fill="${own.body}"/>
       <ellipse cx="100" cy="66" rx="8" ry="6" fill="${own.accent}"/><ellipse cx="42" cy="120" rx="7" ry="6" fill="${own.accent}"/><ellipse cx="114" cy="164" rx="7" ry="5" fill="${own.accent}"/></g>
     <ellipse cx="56" cy="46" rx="14" ry="7" transform="rotate(-38 56 46)" fill="#fff" opacity=".8"/>`,
  );
})();

// The layers. Each is drawn as it stands on a 1180 × 820 screen, then fitted to its layer's box.
const HILL_BACK = '#a6ec6b';
const HILL_FRONT = '#7ad65a';
const LEAF = '#4fc35a';

/** Palm on the left: an outlined trunk and five leaves. */
const left = svg(
  '0 0 320 520',
  'xMinYMax meet',
  `<g transform="translate(-8 20) scale(1.5) translate(-4 -414)">
     <path d="M71.2 720C69 698 73.8 630.2 77.8 588C81.8 545.8 90.3 486.8 95.4 467C100.5 447.2 109 449 108.6 469.2C108.2 489.4 96.1 546.2 93.2 588C90.3 629.8 94.7 698 91 720C87.3 742 73.4 742 71.2 720Z" ${inked('#d9a05b')}/>
     <path d="M102 464.8C102 460.4 71.8 427.2 56.8 428.2C41.7 429.2 11.5 466.4 11.5 470.8C11.5 475.2 41.7 455.6 56.8 454.6C71.8 453.6 102 469.2 102 464.8Z" ${inked(LEAF)}/>
     <path d="M102 464.8C102 460.4 90.1 418 84.1 414.4C78.2 410.9 66.3 438.9 66.3 443.3C66.3 447.7 78.2 437.3 84.1 440.8C90.1 444.4 102 469.2 102 464.8Z" ${inked(LEAF)}/>
     <path d="M102 464.8C102 460.4 119.4 419.6 128.1 416.8C136.8 413.9 154.3 443.5 154.3 447.9C154.3 452.3 136.8 440.3 128.1 443.2C119.4 446 102 469.2 102 464.8Z" ${inked(LEAF)}/>
     <path d="M102 464.8C102 460.4 134.7 430.5 151.1 433.2C167.5 435.8 200.2 476.4 200.2 480.8C200.2 485.2 167.5 462.2 151.1 459.6C134.7 456.9 102 469.2 102 464.8Z" ${inked(LEAF)}/>
     <path d="M102 464.8C102 460.4 134.7 444.8 151.1 454.6C167.5 464.4 200.2 519.2 200.2 523.6C200.2 528 167.5 490.8 151.1 481C134.7 471.2 102 469.2 102 464.8Z" ${inked(LEAF)}/>
   </g>`,
);

/** A fan of leaves on the right. */
const right = svg('0 0 320 520', 'xMaxYMax meet', stickerBush(230, 500, 1.6, LEAF));

export const dinosaurWorld: World = {
  sky: ['#7fd3ff', '#bdeaff'],
  calm: '#fff6e4',
  fadedInk: '#005a6e',
  stands: 'deeper',
  farBase: HILL_BACK,
  heavens: svg(
    '0 0 1600 640',
    'xMidYMin slice',
    `<g transform="translate(80 0) scale(1.22)">
       <circle cx="960" cy="150" r="70" ${inked('#ffd84a')}/>
       ${stickerCloud(220, 172, 1)}${stickerCloud(660, 114, 0.75)}
     </g>`,
  ),
  far: svg(
    '0 0 1600 360',
    'xMidYMax slice',
    `<g transform="translate(0 -507) scale(1.356) translate(890 640) scale(.72) translate(-890 -640)">
       <path d="M700 640L850 380L910 380L1080 640Z" ${inked('#ff8a5c')}/>
       <path d="M850 382C842.7 386.3 861 406 866 408C871 410 875 393.7 880 394C885 394.3 891 412 896 410C901 408 917.7 386.7 910 382C902.3 377.3 857.3 377.7 850 382Z" ${inked('#ffd84a')}/>
     </g>
     <path d="M0 330C400 316 1200 316 1600 330V360H0Z" fill="${HILL_BACK}"/>`,
  ),
  ground: svg(
    '0 0 1600 400',
    'xMidYMax slice',
    `<g transform="translate(0 -712) scale(1.356)">
       <path d="M-40 600C-19 554.5 44 590.2 86 586.7C128 583.3 170 580.2 212 579.3C254 578.4 296 579 338 581.3C380 583.5 422 587.9 464 592.7C506 597.5 548 604.2 590 610C632 615.8 674 622.5 716 627.3C758 632.1 800 636.5 842 638.7C884 641 926 641.6 968 640.7C1010 639.8 1052 636.7 1094 633.3C1136 629.8 1199 582.2 1220 620C1241 657.8 1430 820 1220 860C1010 900 170 903.3 -40 860C-250 816.7 -61 645.5 -40 600Z" ${inked(HILL_BACK)}/>
       <path d="M-40 666.6C-19 635.8 44 671.4 86 675.3C128 679.2 170 684.9 212 690C254 695 296 701.1 338 705.4C380 709.8 422 714 464 716.1C506 718.3 548 719.1 590 718.4C632 717.6 674 714.9 716 711.7C758 708.5 800 703.4 842 699C884 694.7 926 689.3 968 685.6C1010 681.9 1052 678.4 1094 676.9C1136 675.4 1199 646.1 1220 676.6C1241 707.1 1430 829.4 1220 860C1010 890.6 170 892.2 -40 860C-250 827.8 -61 697.4 -40 666.6Z" ${inked(HILL_FRONT)}/>
       <g class="play-only">${stickerDot(560, 770, '#ff6a8a')}${stickerDot(620, 790, '#ffd84a')}${stickerDot(760, 776, '#ffffff')}${stickerDot(380, 760, '#ffd84a')}${stickerDot(900, 760, '#ff6a8a')}</g>
     </g>`,
  ),
  left,
  right,
  character: dragon,
  colours: own,
  masteryColours: { body: '#e886d6', belly: '#fff0f6', accent: '#fffdf2' },
  egg,
  kinds: {
    bramble: kindOf(thornfrill),
    maple: kindOf(treetopper),
    kite: kindOf(cliffswooper),
    clonk: kindOf(acorntail),
  },
  places: dinosaurPlaces,
};
