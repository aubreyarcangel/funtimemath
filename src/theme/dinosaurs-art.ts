/**
 * Rex's world: a sunny jungle valley with a sleepy volcano, and Rex's own
 * dinosaur, a round little green one with orange spikes. Original art, drawn
 * here as inline SVG.
 */
import { cloud, hills, meadow, sparkle, sun, svg, tuft } from './sky';
import type { Colours, Pose, World } from './types';

const INK = '#2b2440';
const CHEEK = '#ff8fa8';

const own: Colours = { body: '#6cc94f', shade: '#3a7f2c', belly: '#fff1bf', accent: '#ffab3b' };

/** The dinosaur, facing right, standing on y = 244 of a 240 × 250 box. */
function dinosaur(pose: Pose, c: Colours = own): string {
  const happy = pose === 'happy';
  const line = `stroke="${c.shade}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const eyes = happy
    ? `<path d="M118 90q13-15 26 0M160 88q13-15 26 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
    : `<g stroke="${c.shade}" stroke-width="3"><ellipse cx="131" cy="88" rx="14" ry="17" fill="#fff"/><ellipse cx="173" cy="86" rx="14" ry="17" fill="#fff"/></g>
       <circle cx="134" cy="91" r="10" fill="${INK}"/><circle cx="176" cy="89" r="10" fill="${INK}"/>
       <circle cx="138" cy="86" r="4" fill="#fff"/><circle cx="180" cy="84" r="4" fill="#fff"/><circle cx="131" cy="96" r="2" fill="#fff"/><circle cx="173" cy="94" r="2" fill="#fff"/>`;
  const mouth = happy
    ? `<path d="M150 124q22 28 46 0Z" fill="#7a2442" ${line} stroke-width="4"/><path d="M160 136q12 9 26 0q-13-7-26 0Z" fill="#ff7d9c"/>`
    : `<path d="M154 128q16 12 34 0" fill="none" stroke="${c.shade}" stroke-width="4.5" stroke-linecap="round"/>`;
  const arms = happy
    ? `<path d="M106 158q-26-14-24-44q12-6 15 6q0 18 16 28Z" fill="${c.body}" ${line}/><path d="M166 152q24-16 20-46q-12-4-14 8q2 18-14 28Z" fill="${c.body}" ${line}/>`
    : `<path d="M110 152q-20 6-18 26q10 4 14-6q2-10 10-12Z" fill="${c.body}" ${line}/><path d="M168 148q20 4 22 24q-10 6-15-4q-3-9-12-10Z" fill="${c.body}" ${line}/>`;
  const lift = happy ? 'translate(0 -14)' : '';
  return svg(
    '0 0 240 250',
    'xMidYMax meet',
    `<ellipse cx="132" cy="244" rx="${happy ? 62 : 80}" ry="7" fill="#1d3a12" opacity=".16"/>
     <g transform="${lift}">
       <path d="M30 168l2-20 14 10ZM48 178l6-22 14 14ZM68 176l8-22 13 16Z" fill="${c.accent}" ${line} stroke-width="4"/>
       <path d="M88 192C56 206 26 198 10 172q-2-8 6-6c20 14 44 14 70-2Z" fill="${c.body}" ${line}/>
       <path d="M94 200v28q0 12 12 12h18q10 0 10-10v-26Z" fill="${c.body}" ${line}/>
       <path d="M140 200v28q0 12 12 12h18q10 0 10-10v-26Z" fill="${c.body}" ${line}/>
       <path d="M102 240h6M114 240h6M150 240h6M162 240h6" stroke="${c.shade}" stroke-width="3" stroke-linecap="round"/>
       <path d="M98 64l-10-20 22 4ZM116 44l2-24 18 14ZM144 36l12-20 8 22ZM84 96l-20-6 16-12ZM84 126l-20 2 12-16Z" fill="${c.accent}" ${line} stroke-width="4"/>
       <ellipse cx="132" cy="174" rx="56" ry="50" fill="${c.body}" ${line}/>
       <ellipse cx="142" cy="184" rx="33" ry="36" fill="${c.belly}"/>
       <path d="M118 170q24 7 48 0M114 188q28 8 56 0M120 206q22 6 44 0" fill="none" stroke="${c.shade}" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/>
       <circle cx="98" cy="162" r="6" fill="${c.shade}" opacity=".22"/><circle cx="104" cy="186" r="4" fill="${c.shade}" opacity=".22"/>
       ${arms}
       <ellipse cx="150" cy="94" rx="62" ry="54" fill="${c.body}" ${line}/>
       <ellipse cx="172" cy="120" rx="40" ry="24" fill="${c.belly}" ${line} stroke-width="4"/>
       <path d="M118 52q14-10 30-8" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round"/>
       <ellipse cx="114" cy="114" rx="11" ry="7" fill="${CHEEK}" opacity=".7"/><ellipse cx="206" cy="108" rx="9" ry="6" fill="${CHEEK}" opacity=".7"/>
       <ellipse cx="180" cy="112" rx="3" ry="2.4" fill="${c.shade}"/><ellipse cx="194" cy="110" rx="3" ry="2.4" fill="${c.shade}"/>
       ${eyes}
       ${mouth}
       ${happy ? sparkle(36, 70, 0.8, '#ffd84a') + sparkle(214, 40, 0.7, '#ffd84a') + sparkle(222, 150, 0.5, '#ffffff') : ''}
     </g>`,
  );
}

const egg = svg(
  '0 0 160 200',
  'xMidYMid meet',
  `<path d="M80 10C122 10 148 92 148 130C148 170 118 192 80 192S12 170 12 130C12 92 38 10 80 10Z" fill="#fff6e2" stroke="#cfa874" stroke-width="5"/>
   <g fill="#7ccf5a"><ellipse cx="56" cy="78" rx="14" ry="11"/><ellipse cx="104" cy="120" rx="18" ry="14"/><ellipse cx="62" cy="150" rx="11" ry="9"/></g>
   <g fill="#ffb54a"><ellipse cx="100" cy="62" rx="9" ry="7"/><ellipse cx="44" cy="118" rx="8" ry="7"/><ellipse cx="116" cy="164" rx="8" ry="6"/></g>
   <path d="M50 42q12-18 26-22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>`,
);

/** A palm leaning in from the left, over a fern. */
const left = svg(
  '0 0 320 520',
  'xMinYMax meet',
  `<path d="M36 520C40 400 70 260 140 150" fill="none" stroke="#9a6a3c" stroke-width="26" stroke-linecap="round"/>
   <path d="M44 470l24-6M52 410l26-4M64 350l26-2M82 290l24 0M104 232l22 4" stroke="#7d5330" stroke-width="5" stroke-linecap="round"/>
   <g fill="#4fae46" stroke="#2f7d32" stroke-width="4" stroke-linejoin="round">
     <path d="M140 150C110 110 60 100 10 120C60 112 100 128 140 150Z"/>
     <path d="M140 150C120 90 80 56 30 50C80 70 112 104 140 150Z"/>
     <path d="M140 150C160 92 210 64 270 66C214 86 172 112 140 150Z"/>
     <path d="M140 150C190 130 250 140 300 180C246 158 196 152 140 150Z"/>
     <path d="M140 150C150 100 150 60 140 20C164 60 162 110 140 150Z"/>
   </g>
   <circle cx="132" cy="160" r="11" fill="#8a5a2c"/><circle cx="150" cy="164" r="10" fill="#8a5a2c"/>
   <g fill="#5dbb52" stroke="#2f7d32" stroke-width="4" stroke-linejoin="round">
     <path d="M0 520C10 450 50 420 110 410C70 440 40 470 30 520Z"/>
     <path d="M20 520C60 470 120 456 180 470C120 476 80 492 60 520Z"/>
   </g>`,
);

/** Big fern leaves and a mossy rock on the right. */
const right = svg(
  '0 0 320 520',
  'xMaxYMax meet',
  `<path d="M150 520C130 470 150 440 210 430C280 420 320 460 320 520Z" fill="#b3a49a" stroke="#857469" stroke-width="5"/>
   <path d="M170 450q30-14 60-8" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="7" stroke-linecap="round"/>
   <path d="M210 434q30-10 54 0" fill="none" stroke="#6cc94f" stroke-width="10" stroke-linecap="round"/>
   <g fill="none" stroke="#3f9a3c" stroke-width="7" stroke-linecap="round">
     <path d="M300 520C280 400 240 320 170 260"/><path d="M320 520C320 400 300 300 260 220"/>
   </g>
   <g fill="#59b74e" stroke="#2f7d32" stroke-width="3.5" stroke-linejoin="round">
     ${[0, 1, 2, 3, 4, 5]
       .map((i) => {
         const t = i / 6;
         const x = 300 - 130 * t;
         const y = 520 - 260 * t;
         return `<path d="M${x} ${y}q-40-20-56-4q22 14 56 4Z"/><path d="M${x} ${y}q10-40 34-46q-2 30-34 46Z"/>`;
       })
       .join('')}
     ${[0, 1, 2, 3, 4]
       .map((i) => {
         const t = i / 5;
         const x = 320 - 60 * t;
         const y = 520 - 300 * t;
         return `<path d="M${x} ${y}q-38-12-50 4q22 10 50-4Z"/>`;
       })
       .join('')}
   </g>`,
);

export const dinosaurWorld: World = {
  sky: ['#69bff2', '#fde9bd'],
  heavens: svg(
    '0 0 1600 640',
    'xMidYMin slice',
    [
      sun(1160, 120, 64, '#ffe680', '#fff4c2'),
      cloud(320, 150, 1, '#ffffff', '#cfe6f2'),
      cloud(800, 96, 0.7, '#ffffff', '#cfe6f2'),
      cloud(1380, 300, 0.75, '#ffffff', '#cfe6f2'),
      cloud(560, 380, 0.55, '#fffaf0', '#f2dcc0'),
      // Two far-off gliding reptiles, just shapes against the sky.
      `<g fill="none" stroke="#6c7fa8" stroke-width="5" stroke-linecap="round" opacity=".45"><path d="M940 220q18-16 34 0q16-16 34 0"/><path d="M1020 270q12-10 22 0q10-10 22 0"/></g>`,
      sparkle(700, 240, 0.7, '#ffffff', 0.7),
    ].join(''),
  ),
  far: svg(
    '0 0 1600 360',
    'xMidYMax slice',
    `<path d="M0 300C140 220 260 230 380 260S600 210 760 250 1000 220 1200 250 1500 220 1600 240V360H0Z" fill="#a9cfe0" opacity=".8"/>
     <path d="M880 360L1040 130Q1100 108 1160 130L1330 360Z" fill="#a98ba0"/>
     <path d="M1040 130Q1100 108 1160 130L1150 150Q1100 132 1050 150Z" fill="#8a6b80"/>
     <path d="M1060 132Q1100 118 1140 132Q1100 144 1060 132Z" fill="#ffb069"/>
     <path d="M1000 210L1040 130M1200 220L1160 130" stroke="#c4a8b8" stroke-width="10" stroke-linecap="round" opacity=".6"/>
     <g fill="#ffffff" opacity=".85"><circle cx="1096" cy="92" r="22"/><circle cx="1122" cy="64" r="28"/><circle cx="1160" cy="34" r="22"/><circle cx="1196" cy="20" r="14"/></g>
     <path d="M0 330C200 290 420 300 640 320S1100 300 1300 312 1600 300 1600 300V360H0Z" fill="#8fd07a"/>`,
  ),
  ground: svg(
    '0 0 1600 400',
    'xMidYMax slice',
    hills('#9fd877', '#77c457', '#5cb346', '#caf0a0') +
      meadow(300, 390, ['#ffffff', '#ffc24a', '#ff8f6b', '#fff07a'], '#36802d') +
      // A nest of spotted eggs on the near hill.
      `<g transform="translate(1250 300)"><ellipse cx="0" cy="18" rx="60" ry="16" fill="#a8743f"/><ellipse cx="-20" cy="0" rx="18" ry="24" fill="#fff6e2" stroke="#cfa874" stroke-width="3"/><ellipse cx="16" cy="2" rx="17" ry="22" fill="#fff6e2" stroke="#cfa874" stroke-width="3"/><circle cx="-24" cy="-6" r="5" fill="#7ccf5a"/><circle cx="20" cy="-4" r="4" fill="#ffb54a"/><path d="M-60 18q60 22 120 0" fill="none" stroke="#8a5a2c" stroke-width="6" stroke-linecap="round"/></g>` +
      tuft(1180, 330, 1.4, '#36802d') +
      tuft(1320, 326, 1.2, '#36802d'),
  ),
  left,
  right,
  character: dinosaur,
  colours: own,
  masteryColours: { body: '#ffd34d', shade: '#b07a12', belly: '#fff6d6', accent: '#ff7eb6' },
  egg,
};
