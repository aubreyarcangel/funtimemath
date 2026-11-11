/**
 * Sparkle's world: a pastel rainbow meadow with a little castle far away, and
 * Sparkle's own unicorn. Original art, drawn here as inline SVG in the soft
 * picture-book style the owner chose: no outlines, gradient fills lit from the
 * upper left, baby proportions, the big shiny eyes, a rainbow mane and a
 * flower tucked behind her ear.
 */
import { deep, relative } from './colour';
import { cloud, flower, hills, linear, meadow, radial, rainbow, sparkle, sun, svg, twinkle } from './sky';
import type { Colours, Pose, World } from './types';

const P = 'unicorns';

/** The colours the tones below were first painted for. Every tone is moved from these to the creature's own. */
const PAINTED: Colours = { body: '#f1ebff', belly: '#fff0f5', accent: '#8cc4ff' };
/** Sparkle's unicorn: a lilac pearl, light but deep enough to stand out from a white card, with a stronger mane. */
const own: Colours = { body: '#cbbff8', belly: '#fde9f3', accent: '#7fbcff' };

const HORN_LINE = '#e3a437';
const EAR_INNER = '#ffa8cf';

interface Bend {
  readonly hip: number;
  readonly knee: number;
}
const STRAIGHT: Bend = { hip: 0, knee: 0 };

/**
 * A slender leg from its rounded top at (hx, hy): it narrows a little toward the hoof,
 * bends at a rounded knee, and ends in a hoof the width of the leg (a cap, not
 * a band), with a soft light stripe down its front.
 */
function leg(hx: number, hy: number, w: number, len: number, fill: string, hoof: string, bend: Bend): string {
  const knee = len * 0.48;
  const k = w * 0.45;
  const f = w * 0.41;
  return `<g transform="translate(${hx} ${hy}) rotate(${bend.hip})" fill="${fill}">
    <path d="M${-w / 2} ${w / 2}A${w / 2} ${w / 2} 0 0 1 ${w / 2} ${w / 2}L${k} ${knee}H${-k}Z"/>
    <circle cx="0" cy="${knee}" r="${k}"/>
    <g transform="rotate(${bend.knee} 0 ${knee})">
      <path d="M${-k} ${knee}H${k}L${f} ${len - 9}Q${f} ${len} 0 ${len}Q${-f} ${len} ${-f} ${len - 9}Z"/>
      <path d="M${-f} ${len - 13}Q0 ${len - 19} ${f} ${len - 13}V${len - 9}Q${f} ${len} 0 ${len}Q${-f} ${len} ${-f} ${len - 9}Z" fill="${hoof}"/>
      <rect x="${-f * 0.6}" y="${knee + 6}" width="${w * 0.14}" height="${len - knee - 28}" rx="${w * 0.07}" fill="#ffffff" fill-opacity=".2"/>
    </g>
  </g>`;
}

/** A leg's fill: its colour with a darker edge of the same hue down each side, so its shape reads on any ground. */
const legEdge = (id: string, fill: string, edge: string) =>
  linear(id, [[0, edge], [0.3, fill], [0.7, fill], [1, edge]], { gradientUnits: 'userSpaceOnUse', x1: -19, y1: 0, x2: 19, y2: 0 });

/** One lock of mane or tail, with a light shine. */
const lock = (x: number, y: number, turn: number, scale: number, fill: string, shine = true) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})"><path d="M-14 0Q0-12 14 0C16 24 6 42-8 52C-6 36-16 20-14 0Z" fill="${fill}"/>${shine ? '<path d="M2 4C6 18 2 30-4 40" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round"/>' : ''}</g>`;

function eye(x: number, y: number, scale: number, iris: string, crescent: string): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse rx="10" ry="11.2" fill="#ffffff"/><ellipse cx="1" cy="0.5" rx="7.2" ry="8.2" fill="${iris}"/><ellipse cx="1" cy="3.5" rx="5" ry="3.6" fill="${crescent}"/><circle cx="-1.5" cy="-2.5" r="2.6" fill="#ffffff"/><circle cx="3.5" cy="3.2" r="1.1" fill="#ffffff"/></g>`;
}

/** The unicorn, facing right, standing on y ≈ 364 of a 400 × 400 box. */
function unicorn(pose: Pose, c: Colours = own): string {
  const happy = pose === 'happy';
  const t = (tone: string) => relative(c.body, PAINTED.body, tone);
  const m = (tone: string) => relative(c.accent, PAINTED.accent, tone);
  /** Eyes, mouth and nostrils keep their depth on any body. */
  const d = (tone: string) => deep(c.body, PAINTED.body, tone);
  const id = (name: string) => `${P}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const [maneA, maneB, maneC] = [c.accent, m('#b6a6ff'), m('#ffb0d6')];
  const iris = d('#262a5c');
  const crescent = d('#4f6ccf');
  const rim = t('#cdbdf4');
  const farLeg = t('#e8dffa');
  const nearLeg = t('#efe8fc');
  const defs = `<defs>
    ${radial(id('body'), [[0, t('#ffffff')], [0.48, c.body], [0.86, rim], [1, t('#bdabef')]], { cx: 0.42, cy: 0.28, r: 0.76, fx: 0.32, fy: 0.14 })}
    ${radial(id('head'), [[0, t('#ffffff')], [0.36, c.body], [0.86, t('#d3c5f6')], [1, t('#bfaef0')]], { cx: 0.4, cy: 0.32, r: 0.74, fx: 0.22, fy: 0.1 })}
    ${legEdge(id('near'), nearLeg, t('#ddd2f8'))}
    ${legEdge(id('far'), farLeg, t('#d7cbf6'))}
    ${linear(id('neck'), [[0, t('#e9e2fd')], [0.5, t('#f4f0ff')], [1, t('#e0d6f9')]], { x1: 0, y1: 0, x2: 1, y2: 0.3 })}
    ${radial(id('join'), [[0, c.body, 0.95], [0.55, c.body, 0.7], [1, c.body, 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}
    ${linear(id('horn'), [[0, '#ffc233'], [1, '#ffe690']], { x1: 0, y1: 1, x2: 0, y2: 0 })}
  </defs>`;
  const tail = happy
    ? lock(92, 236, 66, 1.85, maneB, false) + lock(96, 244, 50, 2.1, maneA) + lock(102, 256, 32, 1.8, maneC)
    : lock(92, 236, 36, 1.9, maneB, false) + lock(96, 244, 20, 2.2, maneA) + lock(102, 256, 4, 1.85, maneC);
  const mane = lock(198, 212, 34, 1.1, maneB, false) + lock(206, 186, 26, 1.3, maneA) + lock(204, 156, 24, 1.4, maneC) + lock(206, 124, 28, 1.4, maneA) + lock(216, 94, 38, 1.35, maneB) + lock(234, 70, 52, 1.25, maneA);
  // Prancing, both front legs lift with a bend at the knee and the back legs push off.
  const bend = happy
    ? { farBack: { hip: 22, knee: -10 }, farFront: { hip: -34, knee: 52 }, nearBack: { hip: 16, knee: -12 }, nearFront: { hip: -58, knee: 72 } }
    : { farBack: STRAIGHT, farFront: STRAIGHT, nearBack: STRAIGHT, nearFront: STRAIGHT };
  const farHoof = t('#dfd5f8');
  const nearHoof = t('#e4daf9');
  const face = happy
    ? `<g fill="none" stroke="${iris}" stroke-width="5" stroke-linecap="round"><path d="M242 128Q258 108 274 128"/><path d="M289 124Q304 106 319 124"/></g>
       <path d="M312 172Q334 182 356 166Q354 194 334 196Q316 194 312 172Z" fill="#7a3a6a"/><ellipse cx="334" cy="188" rx="12" ry="5.5" fill="#ff8fb8"/>`
    : `${eye(258, 122, 2.1, iris, crescent)}${eye(304, 118, 1.9, iris, crescent)}
       <path d="M314 176Q334 186 354 170" fill="none" stroke="${d('#6a4a8c')}" stroke-width="3" stroke-linecap="round"/>`;
  const head = `<g transform="translate(248 72) rotate(-22)"><path d="M-13 10Q-15-18 0-36Q15-18 13 10Z" fill="${t('#ece5fd')}"/><path d="M-6 6Q-7-12 0-24Q7-12 6 6Z" fill="${EAR_INNER}"/></g>
    <ellipse cx="276" cy="126" rx="70" ry="64" fill="${url('head')}"/>
    <ellipse cx="318" cy="162" rx="42" ry="32" transform="rotate(8 318 162)" fill="${c.belly}"/>
    <ellipse cx="350" cy="152" rx="3.4" ry="2.6" transform="rotate(30 350 152)" fill="${d('#a779c4')}"/>
    <ellipse cx="335" cy="148" rx="3" ry="2.2" transform="rotate(25 335 148)" fill="${d('#a779c4')}"/>
    <ellipse cx="236" cy="150" rx="14" ry="9" fill="#ff78ad" fill-opacity="0.62"/>
    <ellipse cx="300" cy="156" rx="10" ry="6.5" fill="#ff78ad" fill-opacity="0.62"/>
    <g transform="translate(312 72) rotate(18)"><path d="M-11 10Q-13-14 0-30Q13-14 11 10Z" fill="${t('#e4dafb')}"/><path d="M-5 6Q-6-9 0-19Q6-9 5 6Z" fill="${EAR_INNER}"/></g>
    <g transform="translate(286 70) rotate(14)"><path d="M-12 4Q-6-36 0-62Q6-36 12 4Z" fill="${url('horn')}"/><g fill="none" stroke="${HORN_LINE}" stroke-width="2.5" stroke-linecap="round"><path d="M-10-6L9-14"/><path d="M-7-22L7-29"/><path d="M-4-38L4-43"/></g></g>
    ${lock(264, 70, -28, 1.05, maneA)}${lock(250, 74, -8, 0.9, maneB, false)}
    <g transform="translate(226 78)" fill="#ffd1e6"><circle cx="0" cy="-8" r="6"/><circle cx="7.6" cy="-2.5" r="6"/><circle cx="4.7" cy="6.5" r="6"/><circle cx="-4.7" cy="6.5" r="6"/><circle cx="-7.6" cy="-2.5" r="6"/><circle r="4.5" fill="#ffe08a"/></g>
    ${face}`;
  return svg(
    '0 0 400 400',
    'xMidYMax meet',
    `${defs}
     <ellipse cx="${happy ? 204 : 196}" cy="${happy ? 366 : 364}" rx="${happy ? 112 : 140}" ry="${happy ? 12 : 15}" fill="#285a28" fill-opacity="${happy ? 0.15 : 0.2}"/>
     <g transform="translate(${happy ? '14 8' : '6 12'})">
       ${tail}
       ${leg(157, 258, 34, 80, url('far'), farHoof, bend.farBack)}
       ${leg(261, 254, 34, 80, url('far'), farHoof, bend.farFront)}
       <path d="M196 222C216 202 226 176 232 146L310 158C304 196 290 232 272 262Z" fill="${url('neck')}"/>
       ${mane}
       <ellipse cx="172" cy="262" rx="96" ry="64" fill="${url('body')}"/>
       <path d="M86 284Q172 336 262 280Q248 324 172 326Q100 326 86 284Z" fill="${rim}" fill-opacity=".45"/>
       <path d="M118 214Q150 244 138 300" fill="none" stroke="${rim}" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
       <ellipse cx="128" cy="226" rx="34" ry="16" transform="rotate(-14 128 226)" fill="#ffffff" fill-opacity=".32"/>
       <ellipse cx="244" cy="236" rx="36" ry="28" fill="${url('join')}"/>
       ${leg(131, 270, 38, 80, url('near'), nearHoof, bend.nearBack)}
       ${leg(237, 266, 38, 80, url('near'), nearHoof, bend.nearFront)}
       ${happy ? `<g transform="rotate(-10 250 200)">${head}</g>` : head}
     </g>
     ${happy ? twinkle(70, 78, 18, '#fff3a6') + twinkle(368, 52, 12, '#fff3a6') + twinkle(372, 242, 12, '#fff3a6') + twinkle(138, 116, 12, '#ffc2e0') + twinkle(30, 206, 10, '#ffc2e0') : ''}`,
  );
}

/** An egg with soft rainbow bands and little stars: lit from the upper left, no outline. */
const egg = svg(
  '0 0 160 200',
  'xMidYMid meet',
  `<defs>${radial(`${P}-egg`, [[0, '#ffffff'], [0.6, '#f6f0ff'], [1, '#d8c8f4']], { cx: 0.4, cy: 0.32, r: 0.75, fx: 0.34, fy: 0.22 })}</defs>
   <ellipse cx="80" cy="190" rx="54" ry="8" fill="#285a28" fill-opacity=".16"/>
   <path d="M80 10C122 10 148 92 148 130C148 170 118 190 80 190S12 170 12 130C12 92 38 10 80 10Z" fill="url(#${P}-egg)"/>
   <path d="M18 120q31-16 62 0t62 0" fill="none" stroke="#ffb0d6" stroke-width="10" stroke-linecap="round" stroke-opacity=".85"/>
   <path d="M20 140q30-16 60 0t60 0" fill="none" stroke="#8cc4ff" stroke-width="10" stroke-linecap="round" stroke-opacity=".85"/>
   ${twinkle(58, 72, 11, '#ffd877')}${twinkle(104, 96, 8, '#b6a6ff')}${twinkle(98, 166, 8, '#ffb0d6')}
   <ellipse cx="56" cy="44" rx="16" ry="9" transform="rotate(-38 56 44)" fill="#ffffff" fill-opacity=".9"/>`,
);

/** A round blossom tree on the left: soft fills, no outlines. */
const left = svg(
  '0 0 320 520',
  'xMinYMax meet',
  `<defs>${radial(`${P}-bloom`, [[0, '#bd7495'], [0.6, '#b0668b'], [1, '#98557a']], { cx: 0.42, cy: 0.35, r: 0.7, fx: 0.36, fy: 0.25 })}</defs>
   <path d="M58 520C66 440 72 380 84 300H104C92 380 88 440 84 520Z" fill="#c49a84"/>
   <path d="M90 360q30-20 50-50" fill="none" stroke="#c49a84" stroke-width="14" stroke-linecap="round"/>
   <g fill="url(#${P}-bloom)"><circle cx="40" cy="250" r="70"/><circle cx="190" cy="300" r="50"/><circle cx="150" cy="230" r="80"/><circle cx="90" cy="170" r="80"/></g>
   <g fill="#ffffff" opacity=".75"><circle cx="70" cy="140" r="9"/><circle cx="130" cy="190" r="7"/><circle cx="40" cy="230" r="8"/><circle cx="170" cy="260" r="7"/><circle cx="110" cy="250" r="6"/></g>
   ${twinkle(230, 170, 16, '#ffffff')}
   ${flower(30, 470, 2.2, '#ffffff')}${flower(130, 488, 1.8, '#c9b6ff')}`,
);

/** Candy mushrooms and a flowering bush on the right: soft fills, no outlines. */
const right = svg(
  '0 0 320 520',
  'xMaxYMax meet',
  `<path d="M150 520C130 440 190 400 250 410C310 420 330 470 320 520Z" fill="#a8e2b5"/>
   <path d="M170 450C190 420 226 412 256 418" fill="none" stroke="#ffffff" stroke-opacity=".4" stroke-width="10" stroke-linecap="round"/>
   <rect x="208" y="380" width="28" height="70" rx="12" fill="#fff4e6"/><path d="M170 392q52-70 104 0Z" fill="#cfaaff"/><path d="M186 384q30-42 60-36" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/>
   <rect x="112" y="440" width="22" height="50" rx="10" fill="#fff4e6"/><path d="M88 448q35-48 70 0Z" fill="#ffa6d0"/>
   <g fill="#fff"><circle cx="206" cy="368" r="8"/><circle cx="240" cy="356" r="6"/><circle cx="116" cy="434" r="6"/><circle cx="134" cy="426" r="4"/></g>
   ${flower(190, 470, 2, '#ffffff')}${flower(276, 458, 2.2, '#ffe27a')}${flower(240, 496, 1.8, '#ff9ccc')}
   ${sparkle(150, 360, 0.8, '#ffffff')}${sparkle(290, 320, 0.6, '#ffe27a')}`,
);

export const unicornWorld: World = {
  sky: ['#86bdf7', '#ffe0f1'],
  stands: 'lighter',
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
    `<path d="M0 300C120 200 240 190 360 250S560 170 700 230 900 180 1040 240 1300 170 1600 250V360H0Z" fill="#7d74c9" opacity=".92"/>
     <path d="M1060 330Q1180 230 1300 330Z" fill="#6cc194"/>
     <g transform="translate(1180 230)">
       <rect x="-46" y="-30" width="92" height="56" fill="#fff6fb"/><rect x="10" y="-30" width="36" height="56" fill="#efe4f7"/>
       <rect x="-62" y="-60" width="26" height="86" fill="#fff6fb"/><rect x="36" y="-60" width="26" height="86" fill="#efe4f7"/>
       <path d="M-66-60L-49-96L-32-60ZM32-60L49-96L66-60Z" fill="#ffa6d0"/>
       <rect x="-16" y="-62" width="32" height="40" fill="#fff6fb"/><path d="M-20-62L0-104L20-62Z" fill="#cfaaff"/>
       <path d="M-10 26v-20q10-12 20 0v20Z" fill="#cfaaff"/>
     </g>
     <path d="M1180 126v-24" stroke="#cfaaff" stroke-width="3"/><path d="M1180 102l20 7-20 7Z" fill="#ff86c4"/>
     <path d="M0 330C200 290 420 300 640 320S1100 300 1300 312 1600 300 1600 300V360H0Z" fill="#3f9d6e"/>`,
  ),
  ground: svg(
    '0 0 1600 400',
    'xMidYMax slice',
    hills('#58b385', '#449f72', '#389566', '#8fd9ae') + meadow(300, 390, ['#ffffff', '#ff9ccc', '#ffe27a', '#c9b6ff'], '#4f9e57'),
  ),
  left,
  right,
  character: unicorn,
  colours: own,
  masteryColours: { body: '#7fe0a0', belly: '#f0fff9', accent: '#ffc94d' },
  egg,
};
