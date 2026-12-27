/**
 * The maths and layout of a bridge: planks, each as long as its number, laid end to end over a gap. Pure.
 * See docs/teaching/bridge-builder.md.
 */

/** Planks in the order they were laid. */
export type Planks = readonly number[];

export interface BridgeBoard {
  readonly gap: number;
  /** The most planks a bridge may have; at least 2. With 2, the total is within 10; with 3, within 20. */
  readonly most: 2 | 3;
}

/** `same`: it fits, but with the planks of the bridge before, in any order. */
export type BridgeVerdict = 'fits' | 'short' | 'long' | 'same';

/** The longest plank there is. Within 10 a plank of 10 could never be one of two. */
export const longestPlank = (b: BridgeBoard) => (b.most === 2 ? 9 : 10);
export const lengthOf = (planks: Planks) => planks.reduce((sum, p) => sum + p, 0);

const sorted = (planks: Planks) => [...planks].sort((a, b) => b - a);
export const samePlanks = (a: Planks, b: Planks) => sorted(a).join() === sorted(b).join();

export function judgeBridge(b: BridgeBoard, planks: Planks, before: Planks | null): BridgeVerdict {
  const length = lengthOf(planks);
  if (length !== b.gap) return length < b.gap ? 'short' : 'long';
  return before && samePlanks(planks, before) ? 'same' : 'fits';
}

/**
 * Every way to cross, each once with its longest plank first. Two planks before three, and first the way that starts
 * from 5 within 10 and from 10 within 20, then one step away, and so on.
 */
export function bridgeWays(b: BridgeBoard): Planks[] {
  const longest = longestPlank(b);
  const ways: Planks[] = [];
  const lay = (laid: Planks, left: number) => {
    if (left === 0 && laid.length >= 2) ways.push(laid);
    if (left === 0 || laid.length === b.most) return;
    for (let p = Math.min(longest, left, laid.at(-1) ?? longest); p >= 1; p--) lay([...laid, p], left - p);
  };
  lay([], b.gap);
  const from = b.most === 2 ? 5 : 10;
  return ways.sort((x, y) => x.length - y.length || Math.abs(x[0]! - from) - Math.abs(y[0]! - from));
}

/** The way the game shows: the first, or the first with other planks than the bridge before. */
export const shownWay = (b: BridgeBoard, before: Planks | null): Planks => bridgeWays(b).find((w) => !before || !samePlanks(w, before))!;

/** The drawing's box, and where the near bank ends and the planks lie. */
export const BRIDGE_BOX = { width: 360, height: 190, bank: 46, top: 112, plank: 28 } as const;

/** One unit is as long in every gap of a skill, so a gap of 10 is seen to be twice a gap of 5. */
export const unitOf = (b: BridgeBoard) => (b.most === 2 ? 17 : 10.4);

export interface PlankPlace {
  readonly value: number;
  readonly x: number;
  readonly width: number;
}

/** Each plank's place, end to end from the near bank. */
export function bridgePlaces(b: BridgeBoard, planks: Planks): PlankPlace[] {
  const unit = unitOf(b);
  let x: number = BRIDGE_BOX.bank;
  return planks.map((value) => {
    const place = { value, x, width: value * unit };
    x += place.width;
    return place;
  });
}
