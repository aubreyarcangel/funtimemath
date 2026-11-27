/**
 * The flight's sky (issue #116). The run-up, the leap, the length and the landing are the same in every sky, and
 * the course is the session's whatever the sky; a sky gives only what is around the tiger:
 * the dome's colours, how many background stars, the clouds' tint, and a scene of its own (skies/), built the first
 * time it is flown through and kept, with a big moment of its own in the middle of the flying (MOMENT_AT). Which
 * sky a flight gets is sky-rule.ts.
 *
 * Each sky keeps the way easy to see: nothing near the colours of the tiger, the stars, the rings or the hoops
 * (orange, gold, the rainbow) behind them, nothing between the camera and the tiger, and no number. None may cost
 * more to draw than the first (docs/app/measurements/64-the-rainbow-flight.md).
 */
import type * as THREE from 'three';
import type { Kit } from './materials';
import type { Painter } from './paint';
import type { SkyName } from './sky-rule';
import { aurora } from './skies/aurora';
import { cloudCanyon } from './skies/cloud-canyon';
import { cometShower } from './skies/comet-shower';
import { ringedPlanet } from './skies/ringed-planet';
import { starWhale } from './skies/star-whale';

export type Rgb = readonly [number, number, number];

/** What a sky sets of the world every sky shares. */
export interface SkyLook {
  /** The dome's colours, sRGB 0 to 1: overhead, and low down. */
  readonly top: Rgb;
  readonly low: Rgb;
  /** How many of the background stars show, 0 to 1. */
  readonly stars: number;
  /** The clouds' tint (a hex colour). */
  readonly cloudTint: number;
  /** How much lower than usual the cloud sea lies while flying (world units), to leave room for what is below. */
  readonly seaDrop: number;
}

/** The sky's own points of light, drawn with the glitter in one draw call: world positions, colours, sizes in world units, twinkle phases (0: steady). */
export interface Sparkles {
  readonly max: number;
  readonly pos: Float32Array;
  readonly col: Float32Array;
  readonly size: Float32Array;
  readonly tw: Float32Array;
  /** Shows the first `n` (all of them written). */
  show(n: number): void;
  /** Positions were changed. */
  moved(): void;
}

/** What a sky's scene is built with. */
export interface SkyContext {
  readonly kit: Kit;
  readonly paint: Painter;
  /** Where the rainbow ends (world): the rules' origin. */
  readonly end: THREE.Vector3;
  /** The flying height (world y). */
  readonly flyY: number;
  /** The flying, from where it starts to where it ends (world z). */
  readonly fromZ: number;
  readonly toZ: number;
  /** Slice 1's painted cloud. */
  readonly cloud: THREE.Texture;
  readonly sparkles: Sparkles;
  /** A small burst of sparks at `p` (world). */
  sparks(p: THREE.Vector3): void;
  /** The sky's big moment begins: its sound (a soft shimmer). */
  wonder(): void;
}

export { MOMENT_AT, MOMENT_S, flownAt, momentClock, momentZ } from './moment';

/** Each step, what a sky's scene may follow. */
export interface SkyMoment {
  /** The drawing's clock (seconds). */
  readonly time: number;
  readonly dt: number;
  /** The tiger's body and the camera (world). */
  readonly tiger: THREE.Vector3;
  readonly camera: THREE.Vector3;
  /** Whether the tiger is flying (not on the rainbow, the leap or the landing). */
  readonly flying: boolean;
  /** The view's width over its height (the iPad held sideways when not given): a sky may frame itself for a tall screen. */
  readonly aspect?: number;
}

/** A sky's own scene: added to the world once, shown while its sky is flown through. */
export interface SkyScene {
  readonly group: THREE.Object3D;
  /** Its sky is chosen: from the start, its sparkles written again. */
  enter(): void;
  update(m: SkyMoment): void;
}

export interface Sky {
  readonly look: SkyLook;
  build(ctx: SkyContext): SkyScene;
}

export const SKY: Readonly<Record<SkyName, Sky>> = { cloudCanyon, aurora, cometShower, ringedPlanet, starWhale };
