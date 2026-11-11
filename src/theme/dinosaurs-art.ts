/**
 * Rex's world: a sunny jungle valley with a sleepy volcano, and Rex's own
 * dinosaur. Original art, drawn here as inline SVG in the soft picture-book
 * style the owner chose: no outlines, gradient fills lit from the upper left,
 * baby proportions, the big shiny eyes, freckles on his back and coral plates.
 */
import { deep, relative } from './colour';
import { dinosaurPlaces } from './dinosaurs-places';
import { cloud, hills, linear, meadow, radial, sparkle, sun, svg, tuft, twinkle } from './sky';
import type { Colours, Pose, World } from './types';

const P = 'dinosaurs';

/** The colours the tones below were first painted for. Every tone is moved from these to the creature's own. */
const PAINTED: Colours = { body: '#a3e2a2', belly: '#fff1d6', accent: '#ff9d92' };
/** Rex's dinosaur: a fresh mint green, deep enough to stand out from pale hills and from a white card. */
const own: Colours = { body: '#4bb873', belly: '#ffeecb', accent: '#ff7d70' };

interface Bend {
  /** Turn of the whole leg at the hip, in degrees (negative swings the foot forward). */
  readonly hip: number;
  /** Turn of the lower leg at the knee, relative to the upper leg. */
  readonly knee: number;
}
const STRAIGHT: Bend = { hip: 0, knee: 0 };

/**
 * A soft, round-ended leg hanging from its hip at (hx, hy), with a plump thigh,
 * a flat oval foot and three toe beans. It can bend at the knee.
 */
function leg(hx: number, hy: number, w: number, len: number, fill: string, bean: string, bend: Bend): string {
  const knee = len * 0.5;
  const footRx = w * 0.62;
  const footRy = w * 0.27;
  const r = w / 2;
  return `<g transform="translate(${hx} ${hy}) rotate(${bend.hip})" fill="${fill}">
    <ellipse cx="0" cy="8" rx="${w * 0.64}" ry="24"/>
    <rect x="${-r}" y="0" width="${w}" height="${knee + r}" rx="${r}"/>
    <g transform="rotate(${bend.knee} 0 ${knee})">
      <rect x="${-r}" y="${knee - r}" width="${w}" height="${len - knee + r}" rx="${r}"/>
      <ellipse cx="0" cy="${len}" rx="${footRx}" ry="${footRy}"/>
      <g fill="${bean}"><ellipse cx="${-footRx * 0.53}" cy="${len + 5}" rx="5.4" ry="3.9"/><ellipse cx="0" cy="${len + 7}" rx="5.4" ry="3.9"/><ellipse cx="${footRx * 0.53}" cy="${len + 5}" rx="5.4" ry="3.9"/></g>
    </g>
    <rect x="${-r * 0.55}" y="10" width="${w * 0.18}" height="${len * 0.42}" rx="${w * 0.09}" fill="#ffffff" fill-opacity=".1"/>
  </g>`;
}

/** One eye: a white oval, a big iris in a deep shade of the body, a lighter crescent and two catch-lights. */
function eye(x: number, y: number, scale: number, iris: string, crescent: string): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse rx="10" ry="11.2" fill="#ffffff"/><ellipse cx="1" cy="0.5" rx="7.2" ry="8.2" fill="${iris}"/><ellipse cx="1" cy="3.5" rx="5" ry="3.6" fill="${crescent}"/><circle cx="-1.5" cy="-2.5" r="2.6" fill="#ffffff"/><circle cx="3.5" cy="3.2" r="1.1" fill="#ffffff"/></g>`;
}

/** A leg's fill: its colour with a darker edge of the same hue down each side, so its shape reads on any ground. */
const legEdge = (id: string, fill: string, edge: string) =>
  linear(id, [[0, edge], [0.3, fill], [0.7, fill], [1, edge]], { gradientUnits: 'userSpaceOnUse', x1: -31, y1: 0, x2: 31, y2: 0 });

const plate = (x: number, y: number, turn: number, w: number, h: number) =>
  `<path transform="translate(${x} ${y}) rotate(${turn})" d="M${-w} 8Q${-w + 1} ${-h * 0.68} 0 ${-h}Q${w - 1} ${-h * 0.68} ${w} 8Z"/>`;

/** The dinosaur, facing right, standing on y ≈ 364 of a 400 × 400 box. */
function dinosaur(pose: Pose, c: Colours = own): string {
  const happy = pose === 'happy';
  const t = (tone: string) => relative(c.body, PAINTED.body, tone);
  const a = (tone: string) => relative(c.accent, PAINTED.accent, tone);
  const b = (tone: string) => relative(c.belly, PAINTED.belly, tone);
  /** Eyes, mouth and nostrils keep their depth on any body. */
  const d = (tone: string) => deep(c.body, PAINTED.body, tone);
  const id = (name: string) => `${P}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const iris = d('#22382c');
  const crescent = d('#3f7d58');
  const farLeg = t('#80c788');
  const nearLeg = t('#8ed294');
  const defs = `<defs>
    ${radial(id('body'), [[0, t('#cdf2c8')], [0.5, c.body], [0.86, t('#86cd91')], [1, t('#66b473')]], { cx: 0.42, cy: 0.3, r: 0.74, fx: 0.32, fy: 0.16 })}
    ${radial(id('head'), [[0, t('#d2f4cc')], [0.42, t('#a6e3a5')], [0.86, t('#86cd91')], [1, t('#66b473')]], { cx: 0.4, cy: 0.32, r: 0.74, fx: 0.24, fy: 0.12 })}
    ${legEdge(id('near'), nearLeg, t('#70bb7d'))}
    ${legEdge(id('far'), farLeg, t('#68b274'))}
    ${linear(id('tail'), [[0, t('#94d898')], [1, t('#68b575')]])}
    ${linear(id('neck'), [[0, t('#a2e0a3')], [0.5, t('#b2e8af')], [1, t('#90d596')]], { x1: 0, y1: 0, x2: 1, y2: 0.3 })}
    ${radial(id('join'), [[0, c.body, 0.95], [0.55, c.body, 0.7], [1, c.body, 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}
    ${linear(id('plate'), [[0, c.accent], [1, a('#f57a72')]])}
  </defs>`;
  const plates = happy
    ? [plate(236, 140, -68, 12, 22), plate(220, 168, -58, 14, 27), plate(198, 192, -30, 15, 30), plate(160, 194, -6, 15, 30), plate(122, 204, -24, 14, 27), plate(84, 226, -48, 12, 23)]
    : [plate(236, 140, -68, 12, 22), plate(220, 168, -58, 14, 27), plate(198, 192, -30, 15, 30), plate(160, 194, -6, 15, 30), plate(122, 204, -24, 14, 27), plate(86, 230, -40, 12, 23), plate(62, 232, -8, 9, 17), plate(38, 236, -12, 7, 12)];
  const tail = happy
    ? `<path d="M112 236Q70 222 52 190Q46 172 52 160Q40 158 34 172Q28 200 52 228Q76 258 116 306Z" fill="${url('tail')}"/>`
    : `<path d="M112 232Q64 226 28 232Q16 234 12 242Q10 252 24 256Q64 264 116 308Z" fill="${url('tail')}"/>`;
  // Far legs behind the body, near legs in front of it. Cheering, he hops: the
  // far front leg tucks under him (it no longer pokes out behind the waving foot),
  // the near front leg waves with a bend at the knee, the back legs push off.
  const bend = happy
    ? { farBack: { hip: 18, knee: -22 }, farFront: { hip: -8, knee: 30 }, nearBack: { hip: 14, knee: -16 }, nearFront: { hip: -58, knee: -34 } }
    : { farBack: STRAIGHT, farFront: STRAIGHT, nearBack: STRAIGHT, nearFront: STRAIGHT };
  const face = happy
    ? `<g fill="none" stroke="${iris}" stroke-width="5" stroke-linecap="round"><path d="M246 118Q262 98 278 118"/><path d="M296 114Q311 95 326 114"/></g>
       <path d="M318 158Q342 168 364 153Q360 181 341 184Q323 182 318 158Z" fill="#7a3550"/>
       <ellipse cx="341" cy="176" rx="13" ry="6" fill="#ff8fb8"/><path d="M350 162.5L353 170L357 161Z" fill="#ffffff"/>`
    : `${eye(262, 112, 2.2, iris, crescent)}${eye(311, 108, 2.0, iris, crescent)}
       <path d="M318 162Q342 176 368 156" fill="none" stroke="${d('#2f5a40')}" stroke-width="3" stroke-linecap="round"/>
       <path d="M350 167L353 174L356 165.5Z" fill="#ffffff"/>`;
  const head = `<ellipse cx="282" cy="118" rx="80" ry="72" fill="${url('head')}"/>
    <ellipse cx="328" cy="146" rx="46" ry="34" fill="${t('#caf0c4')}"/>
    <ellipse cx="360" cy="133" rx="3.6" ry="2.6" transform="rotate(25 360 133)" fill="${d('#3d8a56')}"/>
    <ellipse cx="345" cy="130" rx="3.2" ry="2.3" transform="rotate(20 345 130)" fill="${d('#3d8a56')}"/>
    <ellipse cx="240" cy="142" rx="14" ry="9" fill="#ff6fa8" fill-opacity="0.7"/>
    <ellipse cx="304" cy="150" rx="10" ry="6.5" fill="#ff6fa8" fill-opacity="0.7"/>
    ${face}`;
  return svg(
    '0 0 400 400',
    'xMidYMax meet',
    `${defs}
     <ellipse cx="200" cy="364" rx="${happy ? 118 : 150}" ry="${happy ? 12 : 16}" fill="#285a28" fill-opacity="${happy ? 0.15 : 0.2}"/>
     <g transform="translate(10 ${happy ? -6 : 12})">
       <g fill="${url('plate')}">${plates.join('')}</g>
       <path d="M188 222C210 200 224 172 234 136L314 150C308 190 296 230 280 270Z" fill="${url('neck')}"/>
       ${tail}
       ${leg(150, 268, 44, 64, url('far'), b('#f1e9d4'), bend.farBack)}
       ${leg(258, 264, 44, 64, url('far'), b('#f1e9d4'), bend.farFront)}
       <ellipse cx="172" cy="262" rx="100" ry="72" fill="${url('body')}"/>
       <ellipse cx="236" cy="214" rx="46" ry="34" fill="${url('join')}"/>
       <ellipse cx="200" cy="292" rx="66" ry="36" transform="rotate(-8 200 292)" fill="${c.belly}"/>
       <g fill="none" stroke="${b('#f0d8ae')}" stroke-width="3" stroke-linecap="round"><path d="M152 282Q196 294 244 272"/><path d="M148 300Q196 314 250 290"/><path d="M160 318Q198 328 240 308"/></g>
       <g fill="${t('#79c385')}" fill-opacity="0.7"><circle cx="126" cy="226" r="7"/><circle cx="148" cy="214" r="5"/><circle cx="108" cy="248" r="4.5"/>${happy ? '' : '<circle cx="58" cy="262" r="4"/>'}</g>
       ${leg(138, 278, 48, 68, url('near'), b('#fff6ea'), bend.nearBack)}
       ${leg(228, 274, 48, 68, url('near'), b('#fff6ea'), bend.nearFront)}
       ${happy ? `<g transform="rotate(-10 270 190)">${head}</g>` : head}
     </g>
     ${happy ? twinkle(60, 88, 18, '#fff3a6') + twinkle(372, 248, 12, '#fff3a6') + twinkle(120, 128, 12, '#ffc2e0') + twinkle(346, 34, 10, '#ffc2e0') : ''}`,
  );
}

/** A spotted egg: soft cream, lit from the upper left, no outline. */
const egg = svg(
  '0 0 160 200',
  'xMidYMid meet',
  `<defs>${radial(`${P}-egg`, [[0, '#fffdf6'], [0.6, '#fff1d6'], [1, '#e9c48c']], { cx: 0.4, cy: 0.32, r: 0.75, fx: 0.34, fy: 0.22 })}</defs>
   <ellipse cx="80" cy="190" rx="54" ry="8" fill="#285a28" fill-opacity=".16"/>
   <path d="M80 10C122 10 148 92 148 130C148 170 118 190 80 190S12 170 12 130C12 92 38 10 80 10Z" fill="url(#${P}-egg)"/>
   <g fill="#a3e2a2" fill-opacity=".85"><ellipse cx="56" cy="80" rx="14" ry="11"/><ellipse cx="104" cy="122" rx="18" ry="14"/><ellipse cx="62" cy="150" rx="11" ry="9"/></g>
   <g fill="#ff9d92" fill-opacity=".8"><ellipse cx="100" cy="62" rx="9" ry="7"/><ellipse cx="42" cy="118" rx="8" ry="7"/><ellipse cx="116" cy="164" rx="8" ry="6"/></g>
   <ellipse cx="56" cy="44" rx="16" ry="9" transform="rotate(-38 56 44)" fill="#ffffff" fill-opacity=".85"/>`,
);

/** A palm leaning in from the left, over a fern: soft fills, no outlines. */
const left = svg(
  '0 0 320 520',
  'xMinYMax meet',
  `<path d="M24 520C28 400 60 258 132 146L152 156C86 262 58 404 52 520Z" fill="#ecd8ad"/>
   <path d="M34 470l26-6M42 410l28-4M56 350l28-2M76 290l26 0M100 232l24 4" stroke="#e0c794" stroke-width="6" stroke-linecap="round"/>
   <g fill="#b4da72">
     <path d="M140 150C110 110 60 100 10 120C60 112 100 128 140 150Z"/>
     <path d="M140 150C120 90 80 56 30 50C80 70 112 104 140 150Z"/>
     <path d="M140 150C160 92 210 64 270 66C214 86 172 112 140 150Z"/>
     <path d="M140 150C190 130 250 140 300 180C246 158 196 152 140 150Z"/>
     <path d="M140 150C150 100 150 60 140 20C164 60 162 110 140 150Z"/>
   </g>
   <g fill="#d0ea9c"><path d="M140 150C110 118 66 110 24 120C68 116 104 130 140 150Z"/><path d="M140 150C162 100 206 74 258 72C210 90 172 116 140 150Z"/><path d="M140 150C146 104 146 68 140 32C156 70 154 112 140 150Z"/></g>
   <circle cx="132" cy="160" r="11" fill="#c79a62"/><circle cx="150" cy="164" r="10" fill="#c79a62"/><circle cx="128" cy="156" r="3.5" fill="#ffffff" fill-opacity=".35"/>
   <g fill="#b4da72"><path d="M0 520C10 450 50 420 110 410C70 440 40 470 30 520Z"/><path d="M20 520C60 470 120 456 180 470C120 476 80 492 60 520Z"/></g>
   <g fill="#d0ea9c"><path d="M6 512C20 462 52 436 96 424C64 448 42 476 30 512Z"/></g>`,
);

/** Big fern leaves and a smooth rock on the right: soft fills, no outlines. */
const right = svg(
  '0 0 320 520',
  'xMaxYMax meet',
  `<defs>${radial(`${P}-rock`, [[0, '#ded4cb'], [0.7, '#bfb1a6'], [1, '#a89a90']])}</defs>
   <path d="M150 520C130 470 150 440 210 430C280 420 320 460 320 520Z" fill="url(#${P}-rock)"/>
   <path d="M210 434q30-10 54 0" fill="none" stroke="#7cc76e" stroke-width="10" stroke-linecap="round"/>
   <g fill="none" stroke="#3f9a4c" stroke-width="7" stroke-linecap="round"><path d="M300 520C280 400 240 320 170 260"/><path d="M320 520C320 400 300 300 260 220"/></g>
   <g fill="#4fae5a">
     ${[0, 1, 2, 3, 4, 5]
       .map((i) => {
         const t = i / 6;
         const x = 300 - 130 * t;
         const y = 520 - 260 * t;
         return `<path d="M${x} ${y}q-40-20-56-4q22 14 56 4Z"/><path d="M${x} ${y}q10-40 34-46q-2 30-34 46Z" fill="#7cc76e"/>`;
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
  stands: 'deeper',
  farBase: '#d0ea90',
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
    `<path d="M0 300C140 220 260 230 380 260S600 210 760 250 1000 220 1200 250 1500 220 1600 240V360H0Z" fill="#e4f0f2" opacity=".9"/>
     <path d="M880 360L1040 130Q1100 108 1160 130L1330 360Z" fill="#a98ba0"/>
     <path d="M1040 130Q1100 108 1160 130L1150 150Q1100 132 1050 150Z" fill="#8a6b80"/>
     <path d="M1060 132Q1100 118 1140 132Q1100 144 1060 132Z" fill="#ffb069"/>
     <path d="M1000 210L1040 130M1200 220L1160 130" stroke="#c4a8b8" stroke-width="10" stroke-linecap="round" opacity=".6"/>
     <g fill="#ffffff" opacity=".85"><circle cx="1096" cy="92" r="22"/><circle cx="1122" cy="64" r="28"/><circle cx="1160" cy="34" r="22"/><circle cx="1196" cy="20" r="14"/></g>
     <path d="M0 330C200 290 420 300 640 320S1100 300 1300 312 1600 300 1600 300V360H0Z" fill="#d0ea90"/>`,
  ),
  ground: svg(
    '0 0 1600 400',
    'xMidYMax slice',
    hills('#dcf0a4', '#d0ea90', '#c4e67e', '#eaf7c4') +
      meadow(300, 390, ['#ffffff', '#ffc24a', '#ff8f6b', '#fff07a'], '#36802d') +
      // A nest of spotted eggs on the near hill.
      `<g transform="translate(1250 300)"><ellipse cx="0" cy="18" rx="60" ry="16" fill="#a8743f"/><ellipse cx="-20" cy="0" rx="18" ry="24" fill="#fff3dc"/><ellipse cx="16" cy="2" rx="17" ry="22" fill="#fbe9c8"/><circle cx="-24" cy="-6" r="5" fill="#a3e2a2"/><circle cx="20" cy="-4" r="4" fill="#ff9d92"/><ellipse cx="-26" cy="-10" rx="5" ry="3" fill="#ffffff" fill-opacity=".8"/><path d="M-60 18q60 22 120 0" fill="none" stroke="#8a5a2c" stroke-width="6" stroke-linecap="round"/></g>` +
      tuft(1180, 330, 1.4, '#36802d') +
      tuft(1320, 326, 1.2, '#36802d'),
  ),
  left,
  right,
  character: dinosaur,
  colours: own,
  masteryColours: { body: '#e886d6', belly: '#fff0f6', accent: '#fffdf2' },
  egg,
  places: dinosaurPlaces,
};
