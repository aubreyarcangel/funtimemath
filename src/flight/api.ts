/**
 * All the app sees of the flight (docs/app/64-the-rainbow-flight.md). Nothing here imports
 * Three.js: the drawing is loaded with `import()` in a chunk of its own, once a session is under
 * way, and only where the browser can draw it. The one thing taken in that is not a type is the
 * rule for which sky and course a flight goes through (sky-rule.ts), a few lines of plain logic.
 */
import type { FlightPart } from './rules';
import type { ActName, FlightWay, SkyName } from './sky-rule';

export type { ActName, FlightPart, FlightWay, SkyName };
/** Which sky and course a session's flight goes through, from how many sessions the profile had finished before it. */
export { actFor, skyFor, wayFor } from './sky-rule';

/** How a part ended: by itself ('ended'), or because it could no longer be drawn ('failed': the drawing context was lost). */
export type FlightEnd = 'ended' | 'failed';

/** One part being played. */
export interface FlightRun {
  /** Resolves once, when the part has ended by itself or failed; never when it is stopped. */
  readonly ended: Promise<FlightEnd>;
  /** The page was hidden: the clock and the sound stop where they are. */
  pause(): void;
  /** The page is seen again: it carries on from where it was. */
  resume(): void;
  /** Stops it at once, for good, and takes its drawing and sound away. */
  stop(): void;
}

/** A point on the flight's view, as fractions of its width and height from its top left. */
export interface ViewPoint {
  readonly x: number;
  readonly y: number;
}

/** Where an act wants the session's picture: in the open sky at the top left or right, or in a box of its own (px of the view), asked for again when the view changes size. */
export type PicturePlace = 'left' | 'right' | (() => { readonly x: number; readonly y: number; readonly size: number });

/** The session's constellation as the app draws it over an act (src/app/star-picture.ts), built up star by star. */
export interface StarPicture {
  /** How many stars it has. */
  readonly stars: number;
  /** Every star sent has reached its place, and none is left to send. */
  readonly whole: boolean;
  /** Sends the next `n` stars up from a point of the view. More than are left sends those left. */
  send(from: ViewPoint, n: number): void;
  /** Draws its lines and colours, and says its name. Once only. */
  snap(): void;
  /** Moves it on, by the act's own clock. */
  step(dt: number): void;
}

/** What an act needs of the session's constellation. The flight's chunk knows nothing else of it: not its name, not the roster. */
export interface ActStars {
  /** Its strokes in a square of 100, x across and y down: what Star tracks draws. */
  readonly strokes: readonly (readonly (readonly [number, number])[])[];
  /** Draws it over the view, with no star in it yet. */
  picture(place: PicturePlace): StarPicture;
}

export interface FlightHooks {
  /** The child's part begins (the whole flight and the acts): the moment to say what to do. */
  readonly flying?: () => void;
  /** Moon dance only: the child's dance is about to be danced back. */
  readonly watching?: () => void;
  /** The session's constellation, for the acts that are not the flight. Without it the flight is played instead. */
  readonly stars?: ActStars;
  /**
   * The glide down to the moon begins (the whole flight only), the tiger at `tiger` on the view. What it returns, if
   * anything, is called every frame from then on with the seconds into the landing, by the flight's own clock (it stops
   * with the flight, pauses with it and keeps to its speed): the app draws the constellation over the view with it
   * (docs/app/65-a-constellation-from-each-flight.md). The flight knows nothing of what is drawn; a throw from it is
   * caught and that drawing is not asked again, so it can never stop the flight.
   */
  readonly gliding?: (tiger: ViewPoint) => ((seconds: number) => void) | void;
}

export interface Flight {
  /** Plays a part the `way` given (its act, sky and course), drawn to fill `host`. Throws when it cannot be drawn. */
  play(host: HTMLElement, part: FlightPart, way: FlightWay, hooks?: FlightHooks): FlightRun;
}

/** Loads the flight; resolves to null when it cannot be drawn here or did not load. Never rejects. */
export type LoadFlight = () => Promise<Flight | null>;

/** Whether the browser can draw in 3D at all (WebGL); the probe's context is given back at once. */
export function canDraw3d(doc: Document): boolean {
  try {
    const canvas = doc.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl || typeof gl.getExtension !== 'function') return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** The app's flight: nothing without WebGL; otherwise the drawing's chunk, built ready to play, or nothing if that fails. */
export function loadFlight(doc: Document): Promise<Flight | null> {
  if (!canDraw3d(doc)) return Promise.resolve(null);
  return import('./flight').then(
    (m) => {
      try {
        return m.createFlight(doc);
      } catch {
        return null;
      }
    },
    () => null,
  );
}
