/**
 * How My sky's pictures come alive (docs/app/79-the-sky-places.md): what each does when it is woken, and what two do
 * together. Moves are the browser's own animations of one element, sized by the picture itself, and leave nothing
 * changed when they end. With motion turned off a picture stays still: its sound and its name are the answer.
 */
import type { SkyPairId } from './sky-places';
import type { Note, SkySound } from './sky-sound';

export interface Stage {
  readonly sound: SkySound;
  /** Motion is turned off. */
  readonly still: boolean;
}

/** One moment of a move: across and down in % of the picture, turn in degrees, width and height as shares, how solid. */
type Pose = readonly [x?: number, y?: number, turn?: number, wide?: number, tall?: number, solid?: number];

const STILL_MS = 300;
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Plays an animation to its end. One the browser cuts off, or never starts or ends (the screen left, a page put away
 * half way), is not waited for, so no picture is left busy.
 */
export async function played(el: HTMLElement, frames: Keyframe[], ms: number, easing: string): Promise<void> {
  if (typeof el.animate !== 'function') return;
  await Promise.race([el.animate(frames, { duration: ms, easing }).finished.catch(() => undefined), pause(ms + 400)]);
}

async function move(s: Stage, el: HTMLElement, ms: number, poses: readonly Pose[], easing = 'ease-in-out'): Promise<void> {
  const body = el.querySelector<HTMLElement>('.sky-picture');
  if (s.still || !body) return pause(STILL_MS);
  const frames = poses.map(([x = 0, y = 0, turn = 0, wide = 1, tall = wide, solid = 1]) => ({
    transform: `translate(${x}%, ${y}%) rotate(${turn}deg) scale(${wide}, ${tall})`,
    opacity: solid,
  }));
  await played(body, frames, ms, easing);
}
const HOME: Pose = [];
const there = (...poses: Pose[]) => [HOME, ...poses, HOME];

/** How far the picture is from the edge of the place it stands in, in % of itself. */
function toEdge(el: HTMLElement) {
  const size = el.offsetWidth || 1;
  const w = el.parentElement?.clientWidth ?? 0;
  return { up: -((el.offsetTop + size) / size) * 100, left: -((el.offsetLeft + size) / size) * 100, right: ((w - el.offsetLeft) / size) * 100 };
}

type Act = (s: Stage, el: HTMLElement) => Promise<void>;
const beats = (times: readonly number[], f: (at: number, i: number) => Note) => times.map(f);

const ACTS = {
  hop: (s, el) => {
    s.sound.play(...beats([0, 0.45, 0.9], (at) => ({ f: 320, to: 640, at, for: 0.22, type: 'triangle' })));
    return move(s, el, 1400, there([0, 6, 0, 1.1, 0.85], [0, -45, -6], [0, 6, 0, 1.1, 0.85], [0, -45, 6], [0, 6, 0, 1.1, 0.85], [0, -30]));
  },
  swim: (s, el) => {
    s.sound.play(...beats([0, 0.4, 0.8, 1.2], (at) => ({ f: 700, to: 1100, at, for: 0.18, vol: 0.08 })));
    return move(s, el, 2200, there([-35, -14, 10], [-70, 8, -8], [-35, 22, 8], [10, 8, -8]));
  },
  zoom: (s, el) => {
    s.sound.play({ f: 160, to: 900, for: 1.1, type: 'sawtooth', vol: 0.05 });
    const { up } = toEdge(el);
    return move(s, el, 2300, [HOME, [0, 8, 0, 1.05, 0.9], [0, up], [0, up, 0, 1, 1, 0], [0, 130, 0, 1, 1, 0], [0, 60], HOME], 'ease-in');
  },
  flutter: (s, el) => {
    s.sound.play(...beats([0, 0.3, 0.6, 0.9, 1.2], (at, i) => ({ f: 880 + i * 90, at, for: 0.2, vol: 0.06 })));
    return move(s, el, 2300, there([25, -35, 10, 0.7, 1], [50, -10, -10], [20, -50, 8, 0.7, 1], [-30, -25, -8], [-15, -5, 5, 0.7, 1]));
  },
  drive: (s, el) => {
    s.sound.play({ f: 110, to: 190, for: 1.6, type: 'sawtooth', vol: 0.05 }, { f: 440, at: 0.1, for: 0.16, type: 'square', vol: 0.05 }, { f: 440, at: 0.35, for: 0.25, type: 'square', vol: 0.05 });
    const { left, right } = toEdge(el);
    return move(s, el, 2600, [HOME, [8, 0, -3], [left], [left, 0, 0, 1, 1, 0], [right, 0, 0, 1, 1, 0], [40, 0, 2], HOME]);
  },
  ring: (s, el) => {
    s.sound.play(...beats([0, 0.4, 0.8, 1.2], (at, i) => ({ f: i % 2 ? 784 : 988, at, for: 0.6 })));
    return move(s, el, 1700, there([0, 0, 22], [0, 0, -22], [0, 0, 18], [0, 0, -18], [0, 0, 8]));
  },
  spin: (s, el) => {
    s.sound.chime(0, 4, 7, 12, 16);
    return move(s, el, 1700, [HOME, [0, 0, 180, 1.25], [0, 0, 360]]);
  },
  grow: (s, el) => {
    s.sound.chime(0, 5, 9);
    return move(s, el, 1500, there([0, 0, 0, 0.8], [0, -8, 0, 1.35], [0, 0, 0, 0.92], [0, -4, 0, 1.18]));
  },
  beat: (s, el) => {
    s.sound.play(...beats([0, 0.18, 0.75, 0.93], (at) => ({ f: 110, to: 70, at, for: 0.16, vol: 0.3 })));
    return move(s, el, 1500, there([0, 0, 0, 1.25], HOME, [0, 0, 0, 1.3], HOME));
  },
  crawl: (s, el) => {
    s.sound.play({ f: 196, to: 262, for: 3.2, type: 'triangle', vol: 0.05 });
    return move(s, el, 4200, there([10, 0, 0, 1.08, 0.96], [16, 0, 0, 0.94, 1.03], [26, 0, 0, 1.08, 0.96], [30]));
  },
  rock: (s, el) => {
    s.sound.chime(7, 4, 7);
    return move(s, el, 2000, there([-10, -6, -14], [10, 0, 14], [-8, -6, -10], [6, 0, 8]));
  },
} satisfies Record<string, Act>;

/** Which pictures do which; every other one grows. */
export const DOES: Readonly<Record<keyof typeof ACTS, readonly string[]>> = {
  hop: ['bunny', 'cat', 'paw-print', 'snowman', 'crown', 'penguin', 'dog', 'robot', 'astronaut'],
  swim: ['fish', 'turtle', 'duck', 'whale', 'octopus', 'crab', 'seahorse'],
  zoom: ['rocket', 'balloon', 'flying-saucer', 'comet'],
  flutter: ['butterfly', 'kite', 'bee', 'ladybug', 'owl', 'satellite'],
  drive: ['car', 'train', 'bicycle', 'sled'],
  ring: ['bell', 'key', 'drum'],
  spin: ['sun', 'flower', 'planet', 'starfish', 'snowflake', 'lollipop', 'umbrella'],
  beat: ['heart'],
  crawl: ['snail', 'hedgehog'],
  rock: ['sailing-boat', 'moon'],
  grow: [],
};
const actOf = (id: string): Act => ACTS[(Object.keys(DOES) as (keyof typeof ACTS)[]).find((a) => DOES[a].includes(id)) ?? 'grow'];

/** A picture is woken: it does what it does, once. */
export const wake = (s: Stage, el: HTMLElement): Promise<void> => actOf(el.dataset.constellation ?? '')(s, el);

/** Two pictures with nothing of their own to do together. */
export const greet = async (s: Stage, a: HTMLElement, b: HTMLElement): Promise<void> => void (await Promise.all([ACTS.hop(s, a), ACTS.hop(s, b)]));

/** Stands `a` by `b`: `dx` and `dy` from its centre, in pictures. */
function stand(a: HTMLElement, b: HTMLElement, dx: number, dy: number) {
  a.style.left = `${b.offsetLeft + dx * b.offsetWidth}px`;
  a.style.top = `${b.offsetTop + dy * b.offsetHeight}px`;
}
const both = async (...moves: Promise<void>[]) => void (await Promise.all(moves));

/** What each pair does: the pair's first picture, then its second. Whoever calls puts both back afterwards. */
export const TOGETHER: Readonly<Record<SkyPairId, (s: Stage, a: HTMLElement, b: HTMLElement) => Promise<void>>> = {
  'fish+sailing-boat': (s, fish, boat) => {
    stand(fish, boat, 0.9, 0.3);
    s.sound.play({ f: 300, to: 1200, at: 0.1, for: 0.8 });
    return both(ACTS.rock(s, boat), move(s, fish, 2600, there([-45, -120, 20], [-90, -150], [-140, -120, -20], [-185], [-90, 15])));
  },
  'duck+turtle': (s, duck, turtle) => {
    stand(duck, turtle, 0, -0.6);
    return both(ACTS.swim(s, duck), ACTS.swim(s, turtle));
  },
  'octopus+whale': (s, octopus, whale) => {
    stand(octopus, whale, -0.1, -0.7);
    s.sound.play({ f: 200, to: 900, for: 0.7 }, { f: 900, to: 300, at: 1.5, for: 0.6 });
    return both(move(s, octopus, 2400, there([0, -90, 10], [0, -70, -10], [0, -95, 10], [0, -70, -10])), move(s, whale, 2400, there([0, 10, 0, 1.12, 0.88], HOME, [0, 5, 0, 1.06, 0.94], HOME)));
  },
  'bunny+mushroom': (s, bunny, mushroom) => {
    stand(bunny, mushroom, 0, -0.7);
    s.sound.play(...beats([0.1, 0.8, 1.5], (at) => ({ f: 180, to: 760, at, for: 0.5, type: 'triangle', vol: 0.2 })));
    return both(
      move(s, bunny, 2200, [HOME, [0, -80], [0, 8], [0, -110, 180], [0, 8, 360], [0, -80, 360], [0, 0, 360]]),
      move(s, mushroom, 2200, there(HOME, [0, 10, 0, 1.15, 0.8], HOME, [0, 10, 0, 1.15, 0.8], HOME)),
    );
  },
  'butterfly+flower': (s, butterfly, flower) => {
    stand(butterfly, flower, 0, -0.55);
    s.sound.play(...beats([0, 0.3, 0.6, 0.9, 1.2, 1.5], (at, i) => ({ f: 784 + (i % 3) * 130, at, for: 0.25, vol: 0.07 })));
    return both(move(s, butterfly, 2600, there([70, 20, 20, 0.7, 1], [40, 90], [-40, 90, 0, 0.7, 1], [-70, 20, -20], [0, 0, 0, 0.7, 1])), ACTS.rock(s, flower));
  },
  'kite+tree': async (s, kite, tree) => {
    stand(kite, tree, 0.25, -0.45);
    s.sound.play({ f: 400, to: 200, for: 0.5, type: 'triangle' });
    await both(move(s, kite, 1300, there([0, 0, 12], [0, 0, -12], [0, 0, 12], [0, 0, -12])), ACTS.rock(s, tree));
    await ACTS.flutter(s, kite);
  },
  'acorn+hedgehog': (s, acorn, hedgehog) => {
    stand(acorn, hedgehog, -0.85, 0.2);
    s.sound.play(...beats([0, 0.35, 0.7, 1.05, 1.4], (at, i) => ({ f: 220 + i * 40, at, for: 0.2, type: 'triangle' })));
    return both(move(s, acorn, 2400, [HOME, [-60, 0, -360], [40, 0, 180], [0, 0, 0]]), move(s, hedgehog, 2400, [HOME, [-60, 0, -360, 0.85], [40, 0, 180, 0.85], [0, 0, 0]]));
  },
  'crown+cat': async (s, crown, cat) => {
    stand(crown, cat, 0, -0.62);
    s.sound.chime(0, 4, 7, 12);
    await move(s, crown, 400, [[0, -40], HOME]);
    await greet(s, crown, cat);
  },
  'key+house': async (s, key, house) => {
    stand(key, house, 0.7, 0.2);
    s.sound.play({ f: 900, for: 0.08, type: 'square', vol: 0.06 }, { f: 700, at: 0.15, for: 0.08, type: 'square', vol: 0.06 });
    await move(s, key, 1000, there([-20], [-20, 0, 90], [-20]));
    await ACTS.grow(s, house);
  },
  'dog+bicycle': (s, dog, bicycle) => {
    stand(dog, bicycle, 0, -0.55);
    return both(ACTS.drive(s, bicycle), ACTS.drive(s, dog));
  },
  'car+train': (s, car, train) => {
    stand(car, train, 0, 0.75);
    return both(ACTS.drive(s, train), ACTS.drive(s, car));
  },
  'balloon+gift': (s, balloon, gift) => {
    stand(balloon, gift, 0, -0.85);
    return both(ACTS.zoom(s, balloon), ACTS.zoom(s, gift));
  },
  'party-hat+cupcake': async (s, hat, cupcake) => {
    stand(hat, cupcake, 0, -0.7);
    s.sound.chime(0, 0, 2, 0, 5, 4);
    await move(s, hat, 400, [[0, -40], HOME]);
    await greet(s, hat, cupcake);
  },
  'drum+bell': (s, drum, bell) => {
    stand(drum, bell, -0.9, 0.1);
    s.sound.play(...beats([0, 0.4, 0.6, 0.8, 1.2, 1.4], (at) => ({ f: 120, to: 60, at, for: 0.15, vol: 0.3 })));
    return both(ACTS.ring(s, bell), move(s, drum, 1700, there([0, 6, 0, 1.1, 0.9], HOME, [0, 6, 0, 1.1, 0.9], HOME, [0, 6, 0, 1.1, 0.9])));
  },
  'sun+snowman': async (s, sun, snowman) => {
    stand(sun, snowman, -0.75, -0.45);
    s.sound.play({ f: 700, to: 150, for: 1.6 });
    await both(ACTS.spin(s, sun), move(s, snowman, 1900, [HOME, [0, 42, 0, 1.4, 0.15], [0, 42, 0, 1.45, 0.12]]));
    s.sound.chime(0, 7, 12);
    await move(s, snowman, 700, [[0, 42, 0, 1.45, 0.12], [0, -12, 0, 0.9, 1.15], HOME]);
  },
  'penguin+sled': (s, penguin, sled) => {
    stand(penguin, sled, 0, -0.55);
    s.sound.play({ f: 900, to: 300, for: 1.4 });
    return both(ACTS.drive(s, penguin), ACTS.drive(s, sled));
  },
  'bear+mug': async (s, bear, mug) => {
    stand(mug, bear, 0.75, 0.2);
    s.sound.play(...beats([0.3, 0.6, 0.9], (at) => ({ f: 260, to: 180, at, for: 0.18, type: 'triangle' })));
    await move(s, mug, 1300, there([-35, 0, -35], [-35, 0, -45], [-35, 0, -35]));
    await ACTS.grow(s, bear);
  },
  'rocket+planet': (s, rocket, planet) => {
    stand(rocket, planet, -1, 0);
    s.sound.play({ f: 200, to: 600, for: 1.2, type: 'sawtooth', vol: 0.05 }, { f: 600, to: 200, at: 1.2, for: 1.2, type: 'sawtooth', vol: 0.05 });
    return both(move(s, rocket, 2600, [HOME, [100, -100, 90], [200, 0, 180], [100, 100, 270], [0, 0, 360]], 'linear'), ACTS.spin(s, planet));
  },
  'robot+flying-saucer': async (s, robot, saucer) => {
    stand(robot, saucer, 0, 0.8);
    s.sound.play({ f: 300, to: 1400, for: 1.2, type: 'triangle' });
    await both(move(s, robot, 1300, [HOME, [0, -30, 180, 0.6], [0, -80, 360, 0.1, 0.1, 0]]), ACTS.rock(s, saucer));
    s.sound.chime(12, 7, 4);
    await move(s, robot, 700, [[0, -80, 0, 0.1, 0.1, 0], [0, 10, 0, 1.1], HOME]);
  },
  'astronaut+moon': (s, astronaut, moon) => {
    stand(astronaut, moon, 0, -0.6);
    s.sound.play(...beats([0, 1.3], (at) => ({ f: 200, to: 500, at, for: 1, type: 'triangle' })));
    return both(move(s, astronaut, 2900, there([20, -120, 15], [0, 6, 0, 1.1, 0.85], [-20, -120, -15], [0, 6, 0, 1.1, 0.85])), ACTS.rock(s, moon));
  },
};
