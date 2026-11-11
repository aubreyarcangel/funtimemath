/**
 * Sparkle's world: a pastel rainbow meadow with a little castle far away, and
 * Sparkle's own unicorn, white with a rainbow mane and a golden horn. Original
 * art, drawn here as inline SVG.
 */
import { cloud, flower, hills, meadow, rainbow, sparkle, sun, svg } from './sky';
import type { Colours, Pose, World } from './types';

const INK = '#2f2346';
const CHEEK = '#ff9ccc';
const HORN = '#ffd45e';
const HORN_LINE = '#d6982a';
/** The mane's second and third colours, after the accent. */
const MANE_2 = '#b48cff';
const MANE_3 = '#7cc8ff';

const own: Colours = { body: '#fffafd', shade: '#9271c0', belly: '#ffe3f2', accent: '#ff86c4' };

/** The unicorn, facing right, standing on y = 244 of a 240 × 250 box. */
function unicorn(pose: Pose, c: Colours = own): string {
  const happy = pose === 'happy';
  const line = `stroke="${c.shade}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const leg = (x: number, raised = false) =>
    `<g${raised ? ` transform="rotate(-38 ${x + 10} 184)"` : ''}><rect x="${x}" y="178" width="22" height="62" rx="10" fill="${c.body}" ${line}/><path d="M${x} 226h22v6q0 8-8 8h-6q-8 0-8-8Z" fill="${c.accent}" ${line} stroke-width="4"/></g>`;
  const eye = happy
    ? `<path d="M176 86q11-14 22 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
    : `<ellipse cx="186" cy="84" rx="12" ry="15" fill="#fff" stroke="${c.shade}" stroke-width="3"/><circle cx="188" cy="87" r="9" fill="${INK}"/>
       <circle cx="191" cy="82" r="3.6" fill="#fff"/><circle cx="185" cy="91" r="1.8" fill="#fff"/>`;
  const lashes = `<path d="M194 72l7-7M188 69l2-9M198 78l9-3" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  const mouth = happy
    ? `<path d="M200 112q10 16 22 0Z" fill="#7a2452" stroke="${c.shade}" stroke-width="3.5" stroke-linejoin="round"/>`
    : `<path d="M202 114q8 7 16 0" fill="none" stroke="${c.shade}" stroke-width="4" stroke-linecap="round"/>`;
  const tilt = happy ? 'translate(0 -8) rotate(-6 120 240)' : '';
  return svg(
    '0 0 240 250',
    'xMidYMax meet',
    `<ellipse cx="120" cy="244" rx="${happy ? 70 : 84}" ry="7" fill="#3a2a5a" opacity=".15"/>
     <g transform="${tilt}">
       <path d="M62 150C26 136 10 170 20 198c6 16 22 18 24 8C34 196 34 176 56 168Z" fill="${c.accent}" ${line}/>
       <path d="M60 162C38 172 34 198 46 214c8 8 20 4 18-4C56 202 56 184 66 174Z" fill="${MANE_2}" ${line}/>
       ${leg(70)}${leg(94)}
       <ellipse cx="118" cy="166" rx="62" ry="40" fill="${c.body}" ${line}/>
       <path d="M80 146q24-14 56-10" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>
       ${leg(140, happy)}${leg(164)}
       <path d="M140 156C140 122 150 102 160 88L198 104C188 122 182 142 178 162Z" fill="${c.body}" ${line}/>
       <g ${line} stroke-width="4">
         <circle cx="150" cy="84" r="17" fill="${c.accent}"/><circle cx="141" cy="106" r="16" fill="${MANE_2}"/>
         <circle cx="137" cy="128" r="15" fill="${MANE_3}"/><circle cx="140" cy="148" r="12" fill="${c.accent}"/>
       </g>
       <ellipse cx="182" cy="84" rx="38" ry="34" fill="${c.body}" ${line}/>
       <path d="M158 62L164 34L182 54Z" fill="${c.body}" ${line}/><path d="M164 54L166 42L175 52Z" fill="${c.accent}"/>
       <path d="M176 54L190 8L202 56Z" fill="${HORN}" stroke="${HORN_LINE}" stroke-width="4" stroke-linejoin="round"/>
       <path d="M180 44l16-6M184 32l12-5M187 21l8-3" stroke="${HORN_LINE}" stroke-width="3" stroke-linecap="round"/>
       <g ${line} stroke-width="4"><circle cx="170" cy="58" r="12" fill="${MANE_3}"/><circle cx="160" cy="66" r="10" fill="${c.accent}"/></g>
       <ellipse cx="206" cy="104" rx="25" ry="20" fill="${c.belly}" ${line} stroke-width="4"/>
       <ellipse cx="218" cy="100" rx="3" ry="2.4" fill="${c.shade}"/>
       <ellipse cx="196" cy="100" rx="9" ry="6" fill="${CHEEK}" opacity=".75"/>
       ${eye}${lashes}${mouth}
       ${happy ? sparkle(204, 12, 0.7, HORN) + sparkle(226, 40, 0.5, '#ffffff') + sparkle(150, 30, 0.6, HORN) + sparkle(30, 110, 0.6, '#ffffff') : ''}
     </g>`,
  );
}

const egg = svg(
  '0 0 160 200',
  'xMidYMid meet',
  `<path d="M80 10C122 10 148 92 148 130C148 170 118 192 80 192S12 170 12 130C12 92 38 10 80 10Z" fill="#fdf4ff" stroke="#c9a6e8" stroke-width="5"/>
   <path d="M18 120q31-16 62 0t62 0" fill="none" stroke="#ff9ccc" stroke-width="10" stroke-linecap="round"/>
   <path d="M20 140q30-16 60 0t60 0" fill="none" stroke="#b48cff" stroke-width="10" stroke-linecap="round"/>
   ${sparkle(58, 70, 0.6, '#ffc94a', 1)}${sparkle(104, 96, 0.45, '#7cc8ff', 1)}${sparkle(98, 166, 0.45, '#ff86c4', 1)}
   <path d="M50 42q12-18 26-22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/>`,
);

/** A round blossom tree on the left. */
const left = svg(
  '0 0 320 520',
  'xMinYMax meet',
  `<path d="M70 520C76 440 80 380 92 300" fill="none" stroke="#b98a72" stroke-width="28" stroke-linecap="round"/>
   <path d="M88 360q30-20 50-50" fill="none" stroke="#b98a72" stroke-width="14" stroke-linecap="round"/>
   <g stroke="#e08ab8" stroke-width="5">
     <circle cx="40" cy="250" r="70" fill="#ffc3e0"/><circle cx="150" cy="230" r="80" fill="#ffd0e8"/>
     <circle cx="90" cy="170" r="80" fill="#ffc3e0"/><circle cx="190" cy="300" r="50" fill="#ffd8ec"/>
   </g>
   <g fill="#ffffff" opacity=".8"><circle cx="70" cy="140" r="9"/><circle cx="130" cy="190" r="7"/><circle cx="40" cy="230" r="8"/><circle cx="170" cy="260" r="7"/><circle cx="110" cy="250" r="6"/></g>
   ${sparkle(230, 170, 0.9, '#ffffff')}
   <g transform="translate(0 0)">${flower(30, 470, 2.2, '#ffffff')}${flower(130, 488, 1.8, '#c9b6ff')}</g>`,
);

/** Candy mushrooms and a flowering bush on the right. */
const right = svg(
  '0 0 320 520',
  'xMaxYMax meet',
  `<g stroke="#9271c0" stroke-width="4" stroke-linejoin="round">
     <path d="M150 520C130 440 190 400 250 410C310 420 330 470 320 520Z" fill="#9fdcae"/>
     <rect x="208" y="380" width="28" height="70" rx="12" fill="#fff4e6"/>
     <path d="M170 392q52-70 104 0Z" fill="#c9a2ff"/>
     <rect x="112" y="440" width="22" height="50" rx="10" fill="#fff4e6"/>
     <path d="M88 448q35-48 70 0Z" fill="#ff9ccc"/>
   </g>
   <g fill="#fff"><circle cx="206" cy="368" r="8"/><circle cx="240" cy="356" r="6"/><circle cx="116" cy="434" r="6"/><circle cx="134" cy="426" r="4"/></g>
   ${flower(190, 470, 2, '#ffffff')}${flower(276, 458, 2.2, '#ffe27a')}${flower(240, 496, 1.8, '#ff9ccc')}
   ${sparkle(150, 360, 0.8, '#ffffff')}${sparkle(290, 320, 0.6, '#ffe27a')}`,
);

export const unicornWorld: World = {
  sky: ['#9fd3ff', '#ffe0f1'],
  heavens: svg(
    '0 0 1600 640',
    'xMidYMin slice',
    [
      sun(1170, 110, 56, '#fff3b8', '#fffbe8'),
      rainbow(800, 760, 600, 30, 0.55, ['#ff9fb1', '#ffc995', '#fff09a', '#aee8a4', '#9fd6f7', '#c7b0f7']),
      cloud(330, 150, 1, '#ffffff', '#f4d4ec'),
      cloud(840, 96, 0.7, '#ffffff', '#f4d4ec'),
      cloud(1380, 300, 0.8, '#ffffff', '#f4d4ec'),
      sparkle(980, 230, 1.2, '#ffffff'),
      sparkle(250, 340, 0.9, '#fff3a6'),
      sparkle(1460, 170, 1, '#ffffff'),
      sparkle(640, 260, 0.7, '#ffe0f4'),
      sparkle(1240, 420, 0.6, '#ffffff'),
      sparkle(420, 470, 0.5, '#ffffff'),
    ].join(''),
  ),
  far: svg(
    '0 0 1600 360',
    'xMidYMax slice',
    `<path d="M0 300C120 200 240 190 360 250S560 170 700 230 900 180 1040 240 1300 170 1600 250V360H0Z" fill="#d6c6f2" opacity=".85"/>
     <path d="M1060 330Q1180 230 1300 330Z" fill="#c2e8c8"/>
     <g transform="translate(1180 230)" stroke="#a88ad6" stroke-width="3" stroke-linejoin="round">
       <rect x="-46" y="-30" width="92" height="56" fill="#fff6fb"/>
       <rect x="-62" y="-60" width="26" height="86" fill="#fff6fb"/><rect x="36" y="-60" width="26" height="86" fill="#fff6fb"/>
       <path d="M-66-60L-49-96L-32-60ZM32-60L49-96L66-60Z" fill="#ff9ccc"/>
       <rect x="-16" y="-62" width="32" height="40" fill="#fff6fb"/><path d="M-20-62L0-104L20-62Z" fill="#c9a2ff"/>
       <path d="M-10 26v-20q10-12 20 0v20Z" fill="#c9a2ff"/>
     </g>
     <path d="M1180 126v-24" stroke="#a88ad6" stroke-width="3"/><path d="M1180 102l20 7-20 7Z" fill="#ff86c4"/>
     <path d="M0 330C200 290 420 300 640 320S1100 300 1300 312 1600 300 1600 300V360H0Z" fill="#bfeac4"/>`,
  ),
  ground: svg(
    '0 0 1600 400',
    'xMidYMax slice',
    hills('#c6efc0', '#a5e2a6', '#8ad491', '#e8fbe0') + meadow(300, 390, ['#ffffff', '#ff9ccc', '#ffe27a', '#c9b6ff'], '#4f9e57'),
  ),
  left,
  right,
  character: unicorn,
  colours: own,
  masteryColours: { body: '#ffe27a', shade: '#b07a12', belly: '#fff6d6', accent: '#ff86c4' },
  egg,
};
