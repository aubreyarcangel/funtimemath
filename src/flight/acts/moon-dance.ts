/**
 * Moon dance (docs/app/79-the-tigers-acts.md): five stones, each a note and a move. The child makes up a dance on the
 * moon, then the tiger dances it back with star dancers, and each move sends stars up to the constellation.
 */
import { clamp, ease, lerp, smooth } from '../paint';
import { POSE_GLIDE, POSE_REAR, POSE_STAND, applyPose, blendPose, poseFly } from '../tiger';
import { starGeometry } from '../world';
import { DANCE_HINT_S, Dance, MOVES, shareOf, type Move } from './rules';
import { V, standTiger, tallness, type MakeAct } from './stage';

const TAU = Math.PI * 2;
/** Seconds between beats. */
const BEAT_S = 0.55;
/** After the dance: the picture whole and the tiger waving, before the rest card. */
const BOW_S = 3.4;

/** Each stone: its colour, its note, and the drawing on it. Any two of the notes sound well together. */
const STONES: Readonly<Record<Move, { readonly color: string; readonly hz: number; readonly icon: string }>> = {
  jump: { color: '#ff4f6d', hz: 392, icon: '<path d="M30 48V16M16 29 30 14l14 15"/>' },
  spin: { color: '#ff9f2e', hz: 440, icon: '<path d="M45 25A17 17 0 1 0 47 36M47 12v14H33"/>' },
  wave: { color: '#2fb55a', hz: 523.25, icon: '<path d="M14 40V25M23 34V15M33 34V13M43 36V19M14 38c2 12 28 14 29-4"/>' },
  wiggle: { color: '#2f8ff0', hz: 587.33, icon: '<path d="M10 38c5-22 11-22 14-8s9 14 13 0 8-14 13 0"/>' },
  flip: { color: '#a35cf0', hz: 659.25, icon: '<path d="M12 44c0-34 36-40 36-14 0 18-24 18-24 4M12 44l-6-10M12 44l11-5"/>' },
};

export const moonDance: MakeAct = (run) => {
  const { tiger, world, sound, kit, doc, flyY, fromZ } = run.stage;
  const top = V(0, flyY - 16, fromZ + 130);
  world.moon.place(top);
  // Turned so the nest is in front, to the right of the tiger.
  world.moon.group.rotation.y = Math.PI;
  const spot = top.clone().add(V(0.75, -0.03, 0.9));
  const dance = new Dance();
  const picture = run.picture('right');

  // The star dancers, who join in when the dance is danced back.
  const gold = kit.toon({ color: 0xffd447, sheen: 0.6 });
  const crew = Array.from({ length: 6 }, (_, i) => {
    const mesh = kit.part(run.group, starGeometry(), gold, { maxW: 0.06, hull: true });
    mesh.visible = false;
    const k = i % 3;
    return { mesh, i, x: (i < 3 ? 1 : -1) * (3.6 + k * 1.5), z: 1.2 + k * 1.7 };
  });

  const pads = run.add(doc.createElement('div'));
  pads.className = 'act-pads';
  const stones = MOVES.map((name, i) => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', name);
    b.style.setProperty('--stone', STONES[name].color);
    b.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true">${STONES[name].icon}</svg>`;
    // On the touch itself, so the note is under the finger; a click with no touch (a keyboard, a switch) counts too.
    b.addEventListener('pointerdown', () => press(i));
    b.addEventListener('click', (e) => {
      if (e.detail === 0) press(i);
    });
    pads.append(b);
    return b;
  });
  const light = (i: number) => {
    const b = stones[i]!;
    b.classList.remove('hit');
    void b.offsetWidth; // the animation starts again
    b.classList.add('hit');
  };
  function press(i: number) {
    if (dance.mode !== 'make') return;
    light(i);
    sound.note(STONES[MOVES[i]!].hz, false);
    dance.press(i);
  }

  let beat = -1;
  let sent = 0;
  let crewIn = 0;
  let wave = 0;
  let snapped: number | null = null;
  let showAt: number | null = null;
  run.hooks.flying?.();

  function camera(dt: number, t: number, still: boolean) {
    const tall = tallness(run);
    const swing = showAt === null ? 0 : Math.sin((t - showAt) * 0.55) * 2.6;
    const k = still ? 1 : 1 - Math.exp(-3 * dt);
    run.eye.lerp(V(spot.x - 0.5 + swing, top.y + lerp(3.4, 4.6, tall), top.z - lerp(10.8, 14.5, tall)), k);
    run.lookAt.lerp(V(spot.x - 0.35, top.y + lerp(1.9, 2.5, tall), spot.z), k);
  }
  function pose(t: number) {
    const bop = Math.abs(Math.sin((t / BEAT_S) * Math.PI));
    let p = POSE_STAND();
    p.lift = -0.05 + 0.07 * bop;
    p.flex = 0.12 * bop;
    p.head += 0.12 * bop;
    p.wRaise = 0.75 + 0.15 * bop;
    p.wYaw = 0.1;
    p.tSway = 0.5;
    let yaw = Math.PI - 0.45;
    let y = 0;
    let pitch = 0;
    let roll = 0;
    const m = dance.move ? { name: MOVES[dance.move.i]!, u: clamp(dance.move.u, 0, 1) } : wave > 0 ? { name: 'wave' as const, u: (wave / 0.95) % 1 } : null;
    if (m) {
      const { u } = m;
      const mid = Math.sin(Math.PI * u);
      const shake = Math.sin(u * TAU * 3) * mid;
      if (m.name === 'jump') {
        y = 10 * u * (1 - u);
        p = blendPose(p, poseFly((u * 2.5) % 1), smooth(mid * 1.6));
      } else if (m.name === 'spin') {
        yaw += TAU * 2 * ease(u);
        y = 0.5 * mid;
        p = blendPose(p, POSE_REAR(), smooth(mid * 1.5) * 0.7);
      } else if (m.name === 'wave') {
        p = blendPose(p, POSE_REAR(), smooth(mid * 2));
        p.fl[0]! += 0.7 * shake;
        p.fr[0]! -= 0.7 * shake;
        p.wRaise += 0.3 * shake;
      } else if (m.name === 'wiggle') {
        // A play bow: the forepaws out, the tail up, all of it wiggling.
        yaw += 0.38 * shake;
        roll = 0.16 * Math.sin(u * TAU * 3 + 1) * mid;
        p.fl = [0.9, 1.25, 1.5];
        p.fr = [0.75, 1.15, 1.5];
        p.pitch = 0.2 * mid;
        p.tLift = 0.35 + mid;
        p.lift = 0;
        p.head = -0.2;
      } else {
        y = 12.4 * u * (1 - u);
        pitch = -TAU * ease(u);
        p = blendPose(p, POSE_GLIDE(), smooth(mid * 1.6));
      }
    }
    standTiger(run, V(spot.x, spot.y + y, spot.z), yaw, pitch, roll);
    applyPose(tiger, p, run.time);
    tiger.head.rotation.y = -0.2;
  }

  camera(0, 0, true);
  return {
    step(dt, t) {
      camera(dt, t, false);
      const b = Math.floor(t / BEAT_S);
      if (b !== beat && snapped === null) {
        beat = b;
        sound.beat(b % 2 === 0);
      }
      for (const e of dance.step(dt)) {
        if (e.kind === 'move') {
          if (e.move === 0) sound.hop();
          else if (e.move === 4) sound.whoosh();
          else sound.flap();
          if (e.back) {
            showAt ??= t;
            light(e.move);
            sound.note(STONES[MOVES[e.move]!].hz, true);
            world.glitter.burst(spot.clone().add(V(0, 2, 0)), 30, 6, 1.1, 0.4, true);
            const share = shareOf(picture.stars, dance.shown, dance.dance.length);
            picture.send(run.at(spot.clone().add(V(0, 2.4, 0))), share - sent);
            sent = share;
          }
        } else if (e.kind === 'landed') {
          if (e.move === 0 || e.move === 4) {
            sound.tap(1);
            world.glitter.burst(spot.clone().add(V(0, 0.1, 0)), 26, 4, 0.8, 0.35, true);
          }
        } else if (e.kind === 'watch') {
          pads.classList.add('off');
          run.hooks.watching?.();
        }
      }
      pads.classList.toggle('hint', dance.mode === 'make' && dance.made.length === 0 && dance.idle > DANCE_HINT_S);
      if (dance.mode === 'over') {
        if (wave > 0 && wave < 2.8) wave += dt;
        else if (wave >= 2.8) wave = -1;
        if (snapped === null && picture.whole) {
          snapped = t;
          wave = 0.001;
          pads.remove();
          picture.snap();
          sound.land();
        }
      }
      pose(t);
      if (showAt !== null) crewIn = Math.min(1, crewIn + dt * 1.5);
      for (const c of crew) {
        c.mesh.visible = crewIn > 0;
        const hop = Math.abs(Math.sin((t / BEAT_S + c.i * 0.5) * Math.PI * 0.5));
        c.mesh.position.set(spot.x + c.x, top.y - (c.x * c.x + c.z * c.z) / 40 + 0.8 + hop * 0.9 * crewIn + (1 - crewIn) * 9, spot.z + c.z);
        c.mesh.rotation.set(0, Math.sin(t * 3 + c.i) * 0.6, Math.sin((t / BEAT_S) * Math.PI + c.i) * 0.3);
        c.mesh.scale.setScalar(0.01 + 0.95 * crewIn);
      }
      world.moon.egg.rotation.z = Math.sin((t / BEAT_S) * Math.PI) * 0.13;
      return snapped !== null && t - snapped >= BOW_S;
    },
  };
};
