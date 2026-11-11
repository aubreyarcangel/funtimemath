/**
 * Sparkle's places: where each game happens in her rainbow meadow, drawn on its
 * hub tile under the game's own sky. Flash frame is a castle tower with a
 * glowing window and a spyglass peeking out; Bond builder is a rainbow bridge
 * joining two hills; Make-ten mover is a striped balloon taking a little
 * group over to a cloud. Three silhouettes: tall, wide and round. Original art
 * in the world's style: soft fills lit from the upper left, no outlines.
 */
import { placeSky, placeSvg, tones } from './places';
import { cloud, flower, linear, radial, rainbow, sparkle, twinkle } from './sky';
import type { Place } from './types';

const P = 'unicorns';
/** Her castle's colours (as on the far ridge of her world). */
const STONE = { light: '#fffafd', mid: '#f6ecfa', shade: '#e3d2f0' };
const LILAC = { light: '#ead8ff', dark: '#b996ef' };
const ROSE = { light: '#ffc4df', dark: '#f286b8' };
/** Her meadow's greens. */
const HILL = { back: '#9edba8', front: '#6cc484', top: '#a8e6b2' };
const CLOUD_UNDER = '#f4d4ec';

/** A low meadow along the bottom, with a light top edge and a few flowers. */
const meadow = (backY: number, frontY: number) => `
    <path d="M0 ${backY}C60 ${backY - 18} 110 ${backY - 14} 150 ${backY - 4}S250 ${backY - 20} 300 ${backY - 8}V250H0Z" fill="${HILL.back}"/>
    <path d="M0 ${frontY}C70 ${frontY - 14} 120 ${frontY - 10} 160 ${frontY - 2}S260 ${frontY - 16} 300 ${frontY - 6}V250H0Z" fill="${HILL.front}"/>
    <path d="M16 ${frontY - 4}C70 ${frontY - 15} 116 ${frontY - 11} 150 ${frontY - 5}" fill="none" stroke="${HILL.top}" stroke-width="4" stroke-linecap="round" opacity=".8"/>`;

/** Flash frame: a castle tower whose round window glows, with a little spyglass peeking out of it. */
const tower: Place = (sky) => {
  const t = tones(sky);
  const id = `${P}-tower`;
  const turret = (cx: number, top: number) => `
    <rect x="${cx - 19}" y="${top}" width="38" height="${226 - top}" rx="9" fill="url(#${id}-stone)"/>
    <path d="M${cx - 25} ${top + 6}Q${cx} ${top + 14} ${cx + 25} ${top + 6}L${cx + 4} ${top - 36}Q${cx} ${top - 42} ${cx - 4} ${top - 36}Z" fill="url(#${id}-rose)"/>
    <path d="M${cx - 12} ${top - 6}L${cx - 2} ${top - 28}" stroke="#ffffff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round" fill="none"/>
    <rect x="${cx - 6}" y="${top + 26}" width="12" height="18" rx="6" fill="${LILAC.dark}" opacity=".75"/>`;
  return placeSvg(
    'castle-tower',
    `${placeSky(id, t)}
    <defs>
      ${linear(`${id}-stone`, [[0, STONE.light], [0.55, STONE.mid], [1, STONE.shade]], { x1: 0, y1: 0, x2: 1, y2: 0 })}
      ${linear(`${id}-roof`, [[0, LILAC.light], [1, LILAC.dark]], { x1: 0.2, y1: 0, x2: 0.8, y2: 1 })}
      ${linear(`${id}-rose`, [[0, ROSE.light], [1, ROSE.dark]], { x1: 0.2, y1: 0, x2: 0.8, y2: 1 })}
      ${radial(`${id}-glow`, [[0, '#fff6c8', 0.95], [0.5, '#ffe9a0', 0.55], [1, '#ffe9a0', 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}
      ${radial(`${id}-glass`, [[0, '#fffdf0'], [0.55, '#ffe486'], [1, '#ffbf52']], { cx: 0.42, cy: 0.38, r: 0.66, fx: 0.38, fy: 0.3 })}
      ${linear(`${id}-brass`, [[0, '#ffe7b0'], [0.5, '#f0b860'], [1, '#c98a3a']])}
    </defs>
    ${cloud(46, 54, 0.19, '#ffffff', CLOUD_UNDER)}${cloud(262, 92, 0.15, '#ffffff', CLOUD_UNDER)}
    ${sparkle(252, 36, 0.55, '#ffffff')}${sparkle(30, 118, 0.4, '#ffffff')}${twinkle(274, 150, 6, '#ffffff')}
    ${meadow(204, 214)}
    ${turret(84, 126)}${turret(216, 126)}
    <rect x="106" y="80" width="88" height="150" rx="12" fill="url(#${id}-stone)"/>
    <g fill="${STONE.shade}" opacity=".7"><rect x="116" y="170" width="18" height="8" rx="4"/><rect x="164" y="184" width="20" height="8" rx="4"/><rect x="122" y="196" width="16" height="8" rx="4"/><rect x="170" y="94" width="14" height="7" rx="3.5"/></g>
    <path d="M94 88Q150 104 206 88L157 26Q150 17 143 26Z" fill="url(#${id}-roof)"/>
    <path d="M118 74L142 38" stroke="#ffffff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M150 22V6" stroke="${LILAC.dark}" stroke-width="3" stroke-linecap="round"/>
    <path d="M151 6Q162 8 172 12Q162 15 151 18Z" fill="${ROSE.dark}"/>
    <circle cx="150" cy="132" r="46" fill="url(#${id}-glow)"/>
    <circle cx="150" cy="132" r="28" fill="${LILAC.light}"/>
    <circle cx="150" cy="132" r="22" fill="url(#${id}-glass)"/>
    <path d="M150 111V153M129 132H171" stroke="#fff4d0" stroke-width="3" stroke-linecap="round" opacity=".9"/>
    <rect x="124" y="158" width="52" height="8" rx="4" fill="${LILAC.light}"/>
    ${twinkle(141, 123, 7, '#ffffff')}
    <g transform="translate(160 128) rotate(-28)">
      <rect x="0" y="-6" width="26" height="12" rx="5" fill="url(#${id}-brass)"/>
      <rect x="22" y="-8" width="24" height="16" rx="6" fill="url(#${id}-brass)"/>
      <rect x="42" y="-11" width="22" height="22" rx="7" fill="url(#${id}-brass)"/>
      <rect x="20" y="-8" width="4" height="16" rx="2" fill="${ROSE.dark}"/><rect x="40" y="-11" width="4" height="22" rx="2" fill="${ROSE.dark}"/>
      <ellipse cx="64" cy="0" rx="4.5" ry="10" fill="#dff2ff"/><ellipse cx="65" cy="-4" rx="1.6" ry="4" fill="#ffffff"/>
    </g>
    <path d="M138 230V212Q150 198 162 212V230Z" fill="${LILAC.dark}"/>
    ${flower(30, 214, 0.9, '#ffffff')}${flower(270, 212, 0.9, '#ff9ccc')}${flower(54, 224, 0.7, '#ffe27a')}`,
  );
};

/** Bond builder: a rainbow bridge from one hill to another, its feet in soft clouds. */
const rainbowBridge: Place = (sky) => {
  const t = tones(sky);
  const id = `${P}-bridge`;
  const hill = (side: 1 | -1) => {
    const x = (v: number) => 150 + side * (v - 150);
    return `<path d="M${x(-10)} 250V160C${x(14)} 138 ${x(42)} 128 ${x(70)} 132C${x(100)} 137 ${x(116)} 162 ${x(124)} 204L${x(132)} 250Z" fill="url(#${id}-hill)"/>
      <path d="M${x(20)} 146C${x(36)} 136 ${x(54)} 132 ${x(72)} 134" fill="none" stroke="${HILL.top}" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
  };
  return placeSvg(
    'rainbow-bridge',
    `${placeSky(id, t)}
    <defs>
      ${linear(`${id}-hill`, [[0, '#8fdc9c'], [1, '#55b46e']])}
      ${linear(`${id}-stream`, [[0, '#d9f1ff'], [1, '#a9dcff']])}
    </defs>
    ${cloud(54, 42, 0.17, '#ffffff', CLOUD_UNDER)}${cloud(250, 30, 0.13, '#ffffff', CLOUD_UNDER)}
    <path d="M0 184C50 160 100 168 150 176S250 158 300 172V250H0Z" fill="#a9b4ee" opacity=".85"/>
    <path d="M112 250C122 222 138 200 150 192C162 200 178 222 188 250Z" fill="url(#${id}-stream)"/>
    <path d="M140 214q10-5 20 0M134 232q16-6 32 0" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    ${hill(1)}${hill(-1)}
    <path d="M58 140A92 92 0 0 1 242 140" fill="none" stroke="#ffffff" stroke-width="66" opacity=".22"/>
    ${rainbow(150, 140, 96, 10, 1, ['#ff8fa8', '#ffbe7a', '#ffe679', '#a8e39a', '#8fd0f5', '#c3a8f5'])}
    <path d="M70 92A82 82 0 0 1 150 48" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    ${cloud(79, 144, 0.22, '#ffffff', CLOUD_UNDER, 1)}${cloud(221, 144, 0.22, '#ffffff', CLOUD_UNDER, 1)}
    ${sparkle(150, 30, 0.6, '#ffffff')}${sparkle(112, 70, 0.35, '#ffffff')}${sparkle(196, 74, 0.4, '#ffffff')}${twinkle(26, 112, 6, '#ffffff')}${twinkle(274, 108, 7, '#ffffff')}
    ${flower(24, 190, 0.85, '#ffffff')}${flower(46, 206, 0.75, '#ff9ccc')}${flower(276, 192, 0.85, '#ffe27a')}${flower(256, 210, 0.75, '#ffffff')}`,
  );
};

/** Make-ten mover: a striped balloon taking a little group of friends over to a cloud. */
const balloon: Place = (sky) => {
  const t = tones(sky);
  const id = `${P}-balloon`;
  const friend = (x: number, fill: string) =>
    `<circle cx="${x}" cy="158" r="7.5" fill="${fill}"/><circle cx="${x - 2.5}" cy="155" r="2.2" fill="#ffffff" opacity=".9"/><circle cx="${x - 2.4}" cy="159" r="1.2" fill="#3b3157"/><circle cx="${x + 2.4}" cy="159" r="1.2" fill="#3b3157"/>`;
  // The envelope's gores, from the outside in, each a narrower lens from the crown to the skirt.
  const gore = (half: number) => `M112 16C${112 - half * 0.7} 26 ${112 - half} 52 ${112 - half} 80C${112 - half} 106 ${112 - half * 0.55} 126 ${112 - half * 0.3} 140H${112 + half * 0.3}C${112 + half * 0.55} 126 ${112 + half} 106 ${112 + half} 80C${112 + half} 52 ${112 + half * 0.7} 26 112 16Z`;
  return placeSvg(
    'balloon-ride',
    `${placeSky(id, t)}
    <defs>
      ${radial(`${id}-shade`, [[0, '#ffffff', 0], [0.6, '#ffffff', 0], [1, '#4a5a8a', 0.28]], { cx: 0.38, cy: 0.32, r: 0.72, fx: 0.32, fy: 0.24 })}
      ${linear(`${id}-basket`, [[0, '#f0c48c'], [1, '#c98a4f']])}
    </defs>
    ${cloud(38, 196, 0.16, '#ffffff', '#d6e4fb')}
    ${cloud(238, 178, 0.56, '#ffffff', '#cfdcf7', 1)}
    <path d="M262 124V98" stroke="${LILAC.dark}" stroke-width="3" stroke-linecap="round"/>
    <path d="M263 98Q274 101 283 105Q274 109 263 112Z" fill="${ROSE.dark}"/>
    ${twinkle(214, 108, 8, '#ffffff')}${sparkle(274, 40, 0.6, '#ffffff')}${sparkle(208, 30, 0.35, '#ffffff')}${sparkle(30, 40, 0.4, '#ffffff')}
    <g stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".85" fill="none"><path d="M22 94H44"/><path d="M14 112H38"/><path d="M24 130H44"/></g>
    <path d="${gore(62)}" fill="#ffffff"/>
    <path d="${gore(40)}" fill="${ROSE.dark}"/>
    <path d="${gore(18)}" fill="${LILAC.light}"/>
    <path d="${gore(62)}" fill="url(#${id}-shade)"/>
    <ellipse cx="80" cy="56" rx="9" ry="17" transform="rotate(24 80 56)" fill="#ffffff" opacity=".85"/>
    <path d="M93 140H131L127 149H97Z" fill="${ROSE.dark}"/>
    <path d="M98 148L102 164M126 148L122 164" stroke="#a8825e" stroke-width="2.5" stroke-linecap="round"/>
    ${friend(102, '#ffffff')}${friend(122, '#ffd0e6')}${friend(112, '#e2d2ff')}
    <rect x="92" y="161" width="40" height="8" rx="4" fill="#b97a42"/>
    <path d="M95 168H129L125 190Q124 194 119 194H105Q100 194 99 190Z" fill="url(#${id}-basket)"/>
    <path d="M97 176H127M98 184H126" stroke="#f8dcae" stroke-width="2" stroke-linecap="round" opacity=".7"/>`,
  );
};

export const unicornPlaces = { 'flash-frame': tower, 'bond-builder': rainbowBridge, 'make-ten-mover': balloon } as const;
