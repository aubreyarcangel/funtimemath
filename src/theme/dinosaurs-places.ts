/**
 * Rex's places: where each game happens in his jungle valley, drawn on its hub
 * tile under the game's own sky. Flash frame is a cave with two eyes peeking
 * out; Bond builder is a log bridge across a river; Make-ten mover is a nest
 * with eggs rolling in to fill it. Three silhouettes: a dome, a long log and a
 * bowl. Original art in the world's style: soft fills lit from the upper left,
 * no outlines.
 */
import { placeSky, placeSvg, tones } from './places';
import { cloud, linear, radial, sparkle, sun, tuft, twinkle } from './sky';
import type { Place } from './types';

const P = 'dinosaurs';
/** His valley's greens and earth. */
const GRASS = { pale: '#dcf0a4', mid: '#c4e67e', blade: '#5f9e3a' };
const FERN = { light: '#7cc76e', dark: '#4fae5a' };
const BARK = { light: '#d9a56e', mid: '#a86e3e', dark: '#7d4e2a' };
const CLOUD_UNDER = '#f2dcc0';

/** A fern of soft leaves rising from (x, y), leaning by `turn` degrees. */
const fern = (x: number, y: number, s: number, turn = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">
    <path d="M0 0C-2-14-1-26 2-38" fill="none" stroke="${FERN.dark}" stroke-width="3" stroke-linecap="round"/>
    <path d="M1-12C-12-20-22-18-28-12C-18-10-8-9 1-12Z" fill="${FERN.dark}"/>
    <path d="M1-14C12-24 24-24 30-18C20-14 10-12 1-14Z" fill="${FERN.light}"/>
    <path d="M2-26C-8-36-18-36-22-30C-14-27-6-25 2-26Z" fill="${FERN.light}"/>
    <path d="M2-28C10-38 20-40 25-35C18-31 10-28 2-28Z" fill="${FERN.dark}"/>
    <path d="M2-38C-2-46 0-52 4-56C7-50 7-44 2-38Z" fill="${FERN.light}"/>
  </g>`;

/** One of his spotted eggs, standing at (x, y) (its middle), turned by `turn` degrees. */
const egg = (gradient: string, x: number, y: number, s: number, turn = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">
    <path d="M0-23C13-23 19-6 19 4C19 16 11 22 0 22S-19 16-19 4C-19-6-13-23 0-23Z" fill="url(#${gradient})"/>
    <circle cx="-6" cy="-6" r="3.8" fill="#9fdc9c"/><circle cx="7" cy="5" r="3.2" fill="#ff9d92"/><circle cx="-4" cy="11" r="2.4" fill="#ffc24a"/>
    <ellipse cx="-8" cy="-13" rx="4" ry="2.6" transform="rotate(-30 -8 -13)" fill="#ffffff" opacity=".85"/>
  </g>`;

/** Flash frame: a round, rocky cave with two bright eyes peeking out of the dark. */
const cave: Place = (sky) => {
  const t = tones(sky);
  const id = `${P}-cave`;
  const eye = (x: number) => `<g transform="translate(${x} 164)">
      <ellipse rx="12" ry="14" fill="#ffffff"/><ellipse cx="1.5" cy="2" rx="8" ry="9.5" fill="#5a3b26"/><ellipse cx="1.5" cy="5.5" rx="5.4" ry="3.6" fill="#a7743f"/>
      <circle cx="-1.5" cy="-1.5" r="3" fill="#ffffff"/><circle cx="4.5" cy="5" r="1.3" fill="#ffffff"/>
      <path d="M-14-16H14V-5Q0-14-14-5Z" fill="#33232c"/>
    </g>`;
  return placeSvg(
    'peeking-cave',
    `${placeSky(id, t)}
    <defs>
      ${radial(`${id}-rock`, [[0, '#efe4da'], [0.55, '#d3c2b4'], [1, '#a99486']], { cx: 0.38, cy: 0.28, r: 0.8, fx: 0.32, fy: 0.2 })}
      ${radial(`${id}-dark`, [[0, '#4a3442'], [0.7, '#33232c'], [1, '#261a21']], { cx: 0.5, cy: 0.35, r: 0.7 })}
      ${linear(`${id}-ground`, [[0, GRASS.pale], [1, GRASS.mid]])}
    </defs>
    ${sun(262, 38, 17, '#fff1a6', '#fffbe0')}
    ${cloud(46, 44, 0.16, '#ffffff', CLOUD_UNDER)}
    <path d="M0 174C30 150 60 156 80 166L120 150 170 162C210 150 250 148 300 168V250H0Z" fill="#f8dcc8" opacity=".75"/>
    <path d="M0 212C80 200 220 198 300 208V250H0Z" fill="url(#${id}-ground)"/>
    <path d="M18 236C18 150 72 66 150 60C228 66 282 150 282 236Z" fill="url(#${id}-rock)"/>
    <path d="M282 236C282 160 250 104 206 78C238 116 252 170 246 236Z" fill="#8f7a6d" opacity=".22"/>
    <path d="M58 140Q78 100 118 78" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity=".45"/>
    <path d="M50 186q18-10 34-4M222 120q16 2 26 14M232 184q14-6 28 0" fill="none" stroke="#b9a596" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="34" cy="226" rx="30" ry="20" fill="url(#${id}-rock)"/><ellipse cx="268" cy="228" rx="28" ry="18" fill="url(#${id}-rock)"/>
    <path d="M94 240V182Q94 116 150 112Q206 116 206 182V240Z" fill="url(#${id}-dark)"/>
    <path d="M94 182Q94 116 150 112Q206 116 206 182" fill="none" stroke="#e9ddd2" stroke-width="5" stroke-linecap="round" opacity=".55"/>
    ${eye(132)}${eye(170)}
    ${fern(178, 68, 1, 14)}${fern(196, 74, 0.8, 34)}${fern(120, 66, 0.7, -20)}
    ${tuft(72, 236, 1.1, GRASS.blade)}${tuft(230, 238, 1.1, GRASS.blade)}${tuft(12, 214, 0.9, GRASS.blade)}
    ${sparkle(30, 112, 0.35, '#ffffff', 0.8)}`,
  );
};

/** Bond builder: a fallen log laid across a river, joining the two banks. */
const logBridge: Place = (sky) => {
  const t = tones(sky);
  const id = `${P}-log`;
  const bank = (side: 1 | -1) => {
    const x = (v: number) => 150 + side * (v - 150);
    return `<path d="M${x(-10)} 250V152Q${x(40)} 138 ${x(90)} 146Q${x(104)} 150 ${x(108)} 174L${x(114)} 250Z" fill="url(#${id}-bank)"/>
      <path d="M${x(90)} 146Q${x(104)} 150 ${x(108)} 174L${x(114)} 250H${x(102)}L${x(97)} 178Q${x(94)} 156 ${x(84)} 148Z" fill="#ecc994"/>
      <path d="M${x(4)} 152Q${x(40)} 142 ${x(80)} 146" fill="none" stroke="#f1fad2" stroke-width="4" stroke-linecap="round" opacity=".9"/>`;
  };
  return placeSvg(
    'log-bridge',
    `${placeSky(id, t)}
    <defs>
      ${linear(`${id}-bank`, [[0, '#d6eea0'], [1, '#b4d870']])}
      ${linear(`${id}-water`, [[0, '#b8e4fa'], [1, '#7cc4f0']])}
      ${linear(`${id}-bark`, [[0, BARK.light], [0.45, BARK.mid], [1, BARK.dark]])}
    </defs>
    ${cloud(56, 40, 0.17, '#ffffff', CLOUD_UNDER)}
    <path d="M204 154L236 98Q248 90 260 98L294 154Z" fill="#c9a9bd"/>
    <path d="M236 98Q248 90 260 98L256 106Q248 100 240 106Z" fill="#a9879c"/>
    <path d="M240 99Q248 94 256 99Q248 104 240 99Z" fill="#ffb069"/>
    <g fill="#ffffff" opacity=".85"><circle cx="244" cy="82" r="7"/><circle cx="252" cy="70" r="9"/><circle cx="264" cy="60" r="6"/></g>
    <path d="M0 164C60 150 120 158 160 162S260 152 300 160V250H0Z" fill="#eaf4d2"/>
    <path d="M96 250V160H204V250Z" fill="url(#${id}-water)"/>
    <path d="M118 184q11-6 22 0M160 196q11-6 22 0M124 208q11-6 22 0M166 228q11-6 22 0" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity=".85"/>
    ${bank(1)}${bank(-1)}
    <path d="M24 148C26 124 30 102 40 82" fill="none" stroke="#d9b98a" stroke-width="7" stroke-linecap="round"/>
    <path d="M26 134l8-2M28 118l8-2M32 102l8-2" stroke="#c4a070" stroke-width="3" stroke-linecap="round"/>
    <g fill="${FERN.dark}"><path d="M40 82C26 70 10 72 0 82C14 76 28 78 40 82Z"/><path d="M40 82C50 66 68 62 82 68C66 70 52 74 40 82Z"/></g>
    <g fill="${FERN.light}"><path d="M40 82C38 66 44 54 54 48C50 62 46 72 40 82Z"/><path d="M40 82C30 72 28 58 32 48C36 62 38 72 40 82Z"/></g>
    <ellipse cx="150" cy="160" rx="112" ry="5" fill="#5a3b26" opacity=".18"/>
    <rect x="36" y="124" width="228" height="30" rx="15" fill="url(#${id}-bark)"/>
    <path d="M54 131H238" stroke="#f0c690" stroke-width="4" stroke-linecap="round" opacity=".75"/>
    <path d="M80 144h22M140 140h30M200 146h18" stroke="${BARK.dark}" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    <ellipse cx="186" cy="137" rx="5" ry="3.5" fill="${BARK.dark}" opacity=".7"/>
    <ellipse cx="262" cy="139" rx="10" ry="15" fill="#f2d3a0"/>
    <ellipse cx="262" cy="139" rx="6" ry="9.5" fill="none" stroke="#d29a5c" stroke-width="2"/>
    <ellipse cx="262" cy="139" rx="2.5" ry="4" fill="#d29a5c"/>
    <g transform="translate(108 124)"><path d="M0 0C-4-8-12-12-20-10C-14-4-6-1 0 0Z" fill="${FERN.dark}"/><path d="M0 0C4-10 12-14 20-12C14-5 6-1 0 0Z" fill="${FERN.light}"/></g>
    ${tuft(64, 162, 1, GRASS.blade)}${tuft(240, 164, 1, GRASS.blade)}${tuft(16, 174, 0.9, GRASS.blade)}
    ${twinkle(150, 80, 6, '#ffffff')}${sparkle(196, 54, 0.35, '#ffffff', 0.8)}`,
  );
};

/** Make-ten mover: a twig nest with eggs in it, and two more eggs rolling in to fill it. */
const nest: Place = (sky) => {
  const t = tones(sky);
  const id = `${P}-nest`;
  const shell = `${id}-shell`;
  return placeSvg(
    'egg-nest',
    `${placeSky(id, t)}
    <defs>
      ${radial(shell, [[0, '#fffdf6'], [0.6, '#fff1d6'], [1, '#efd8b0']], { cx: 0.4, cy: 0.32, r: 0.75, fx: 0.34, fy: 0.24 })}
      ${linear(`${id}-ground`, [[0, GRASS.pale], [1, GRASS.mid]])}
      ${linear(`${id}-twigs`, [[0, '#d39a5a'], [1, '#93602f']])}
    </defs>
    ${cloud(244, 44, 0.19, '#ffffff', '#cfe6f2')}
    <path d="M6 172L40 116Q52 108 64 116L100 172Z" fill="#c2abc6" opacity=".8"/>
    <path d="M40 116Q52 108 64 116Q52 122 40 116Z" fill="#ffb069"/>
    <g fill="#ffffff" opacity=".8"><circle cx="56" cy="96" r="7"/><circle cx="64" cy="82" r="9"/><circle cx="76" cy="72" r="6"/></g>
    <path d="M0 178C80 164 220 164 300 176V250H0Z" fill="url(#${id}-ground)"/>
    <path d="M10 180C70 170 120 168 160 170" fill="none" stroke="#eef8c8" stroke-width="4" stroke-linecap="round" opacity=".9"/>
    <ellipse cx="192" cy="146" rx="74" ry="17" fill="#6e4524"/>
    ${egg(shell, 162, 136, 0.9, -8)}${egg(shell, 190, 130, 1)}${egg(shell, 218, 136, 0.9, 10)}
    <path d="M116 144Q118 200 192 202Q266 200 268 144Q232 162 192 162Q152 162 116 144Z" fill="url(#${id}-twigs)"/>
    <g fill="none" stroke-linecap="round">
      <path d="M124 158Q190 190 260 156M132 174Q192 196 252 172M146 188Q194 202 238 186" stroke="#7d4e2a" stroke-width="3" opacity=".6"/>
      <path d="M126 152Q160 176 214 170M170 180Q214 186 256 164M140 170Q170 186 200 186" stroke="#e9b878" stroke-width="3" opacity=".8"/>
    </g>
    <path d="M114 144Q192 170 270 144" fill="none" stroke="#d9a160" stroke-width="9" stroke-linecap="round"/>
    <path d="M118 140l-12-8M266 140l12-10M150 156l-6 10" stroke="#a86e3e" stroke-width="3" stroke-linecap="round"/>
    ${egg(shell, 88, 166, 0.82, 28)}${egg(shell, 46, 172, 0.78, -36)}
    <g fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity=".9"><path d="M64 156q-6 10 0 20"/><path d="M22 162q-6 10 0 20"/></g>
    <g fill="#ffffff" opacity=".75"><circle cx="16" cy="188" r="4"/><circle cx="24" cy="191" r="2.8"/><circle cx="62" cy="185" r="3.4"/></g>
    ${tuft(280, 188, 1, GRASS.blade)}${tuft(104, 190, 0.9, GRASS.blade)}
    ${twinkle(150, 96, 6, '#ffffff')}${sparkle(262, 112, 0.4, '#ffffff', 0.8)}`,
  );
};

export const dinosaurPlaces = { 'flash-frame': cave, 'bond-builder': logBridge, 'make-ten-mover': nest } as const;
