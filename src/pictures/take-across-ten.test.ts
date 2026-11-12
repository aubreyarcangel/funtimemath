// Rule book (docs/teaching/rules.md), held in this file: R77: the ones of the start are taken first.
import { describe, expect, it } from 'vitest';
import { factsForSkill, type Fact, type SubtractMethod } from '../engine';
import type { Cell } from './layout';
import type { Box } from './make-ten';
import type { FrameRows } from './tens-and-ones';
import { layoutTakeAcrossTen, type TakeAcrossTenLayout, type TakeFrame, type TakeScene } from './take-across-ten';

const sym: Readonly<Record<Cell, string>> = { one: 'o', ten: 'T', more: 'm', empty: '.' };
const rows = (r: FrameRows) => r.map((row) => row.map((c) => sym[c]).join('')).join('/');
const at = (b: Box) => `${b.row}${b.col}`;
const index = (b: Box) => b.row * 5 + b.col;
const ALL = Array.from({ length: 10 }, (_, i) => i);

/** "first | second | taken", then each cover as "frame:boxes=count" ("all" for a whole frame). */
function draw(s: TakeScene): string {
  const covers = s.covers.map((c) => {
    const boxes = c.boxes.length === 10 ? 'all' : c.boxes.map(at).join(',');
    return ` [${c.frame}:${boxes}=${c.count}]`;
  });
  return `${rows(s.first)} | ${rows(s.second)} | ${rows(s.taken)}${covers.join('')}`;
}
/** A group as "frame: box>box …", place boxes after the arrow. */
const moves = (l: TakeAcrossTenLayout) => l.groups.map((g) => `${g.from}: ${g.moves.map((m) => `${at(m.from)}>${at(m.to)}`).join(' ')}`);

const counters = (r: FrameRows) => r.flat().filter((c) => c === 'one' || c === 'ten').length;
const cellAt = (r: FrameRows, b: Box) => r[b.row]![b.col]!;
/** Every counter comes before every empty box, reading the top row first. */
function fivesFirst(r: FrameRows): boolean {
  const flat = r.flat();
  const n = counters(r);
  return flat.every((c, i) => (i < n) === (c === 'one' || c === 'ten'));
}
const frameOf = (s: TakeScene, f: TakeFrame) => (f === 'first' ? s.first : s.second);
/** Counters drawn in a frame: those not under a cover. */
function inView(s: TakeScene, f: TakeFrame): number {
  const hidden = new Set(s.covers.filter((c) => c.frame === f).flatMap((c) => c.boxes.map(index)));
  return frameOf(s, f)
    .flat()
    .filter((c, i) => (c === 'one' || c === 'ten') && !hidden.has(i)).length;
}
const coveredCount = (s: TakeScene) => s.covers.reduce((n, c) => n + c.count, 0);

// The three methods are three skills now (rules R76 to R79); together they are every fact each way.
const subtractFacts = (['g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-missing-part'] as const).flatMap((s) => factsForSkill(s)) as readonly Extract<Fact, { kind: 'subtract' }>[];
const METHODS: readonly SubtractMethod[] = ['take-to-ten', 'take-from-ten', 'missing-part'];

/** What must hold of every subtraction layout. */
function checkLayout(total: number, take: number, method: SubtractMethod): TakeAcrossTenLayout {
  const l = layoutTakeAcrossTen(total, take, method);
  const ones = total - 10;
  const difference = total - take;
  expect(l).toMatchObject({ total, take, method, difference, ones });
  const scenes = [l.before, ...l.groups.map((g) => g.after)];
  // What is asked is the picture after the last move (or, with nothing to move, the whole with its covers on).
  if (l.groups.length > 0) expect(l.asked).toBe(l.groups[l.groups.length - 1]!.after);

  // Before: the whole on two ten frames, a full ten and the ones, fives first; nothing taken, nothing covered.
  expect(draw(l.before)).toBe(`TTTTT/TTTTT | ${rows(onesRows(ones))} | ...../.....`);

  for (const s of [...scenes, l.asked]) {
    // Every picture is two ten frames and a place of a ten frame's shape: nothing leaves a frame.
    for (const r of [s.first, s.second, s.taken]) {
      expect(r).toHaveLength(2);
      for (const row of r) expect(row).toHaveLength(5);
      // Fives first, under a cover too (laid out again there, so the model shows it so).
      expect(fivesFirst(r)).toBe(true);
      expect(r.flat().every((c) => c !== 'more')).toBe(true);
    }
    // Counters conserved: what is on the frames and what was taken make the total.
    expect(counters(s.first) + counters(s.second) + counters(s.taken)).toBe(total);
    // Taken counters are ones. A full first frame is the ten (tens colour) only beside more ones on the second frame (Interpretation 8).
    expect(s.taken.flat().every((c) => c !== 'ten')).toBe(true);
    expect(s.second.flat().every((c) => c !== 'ten')).toBe(true);
    const isTen = counters(s.first) === 10 && counters(s.second) > 0;
    if (isTen) expect(s.first.flat().every((c) => c === 'ten')).toBe(true);
    else expect(s.first.flat().every((c) => c !== 'ten')).toBe(true);
    // Covers: at most one a frame; each box inside the frame and once; the count is what is under it.
    expect(new Set(s.covers.map((c) => c.frame)).size).toBe(s.covers.length);
    for (const c of s.covers) {
      expect(c.boxes.every((b) => b.row >= 0 && b.row < 2 && b.col >= 0 && b.col < 5)).toBe(true);
      expect(new Set(c.boxes.map(index)).size).toBe(c.boxes.length);
      expect(c.count).toBe(c.boxes.filter((b) => cellAt(frameOf(s, c.frame), b) !== 'empty').length);
    }
  }

  // Groups: each moves as one, in the order given, from a frame to the taken place, keeping its shape.
  let prev = l.before;
  let landed = 0;
  for (const g of l.groups) {
    const n = g.moves.length;
    expect(n).toBeGreaterThan(0);
    // Each counter leaves a box that held one and lands in an empty box of the place, each box once.
    expect(new Set(g.moves.map((m) => index(m.from))).size).toBe(n);
    for (const m of g.moves) {
      expect(cellAt(frameOf(prev, g.from), m.from)).not.toBe('empty');
      expect(cellAt(prev.taken, m.to)).toBe('empty');
      expect(cellAt(g.after.taken, m.to)).toBe('one');
    }
    // Its shape kept: every counter moves by the same step (the place laid over the frame), so none comes closer to another.
    for (const m of g.moves) expect([m.to.row - m.from.row, m.to.col - m.from.col]).toEqual([0, 0]);
    // The taken sit together, fives first, each group after the one before it.
    expect(g.moves.map((m) => index(m.to))).toEqual(Array.from({ length: n }, (_, i) => landed + i));
    landed += n;
    // Only its own frame loses counters, and exactly the group.
    expect(counters(frameOf(prev, g.from)) - counters(frameOf(g.after, g.from))).toBe(n);
    const other: TakeFrame = g.from === 'first' ? 'second' : 'first';
    expect(counters(frameOf(g.after, other))).toBe(counters(frameOf(prev, other)));
    // The covers go on at the tap: they are on from the first move.
    expect(g.after.covers.length).toBeGreaterThan(0);
    prev = g.after;
  }
  expect(counters(l.asked.taken)).toBe(method === 'missing-part' ? 0 : take);
  expect(l.before.covers).toHaveLength(0);
  expect(l.asked.covers.length).toBeGreaterThan(0);
  return l;
}

const onesRows = (n: number): FrameRows => [0, 1].map((r) => [0, 1, 2, 3, 4].map((c): Cell => (r * 5 + c < n ? 'one' : 'empty')));

describe('subtracting across 10: the pictures', () => {
  it('14 − 6, take to ten: the 4 ones leave, then 2 leave the ten; the 8 left on the ten are covered', () => {
    const l = layoutTakeAcrossTen(14, 6, 'take-to-ten');
    expect(draw(l.before)).toBe('TTTTT/TTTTT | oooo./..... | ...../.....');
    expect(moves(l)).toEqual(['second: 00>00 01>01 02>02 03>03', 'first: 04>04 10>10']);
    expect(draw(l.groups[0]!.after)).toBe('ooooo/ooooo | ...../..... | oooo./..... [first:all=10]');
    expect(draw(l.groups[1]!.after)).toBe('ooooo/ooo.. | ...../..... | ooooo/o.... [first:all=8]');
    expect(l.asked).toBe(l.groups[1]!.after);
    expect(l.groups.map((g) => g.moves.length)).toEqual([4, 2]);
  });

  it('14 − 6, take from ten: 6 leave the ten; the 4 left on the ten are covered and the 4 ones stay in view', () => {
    const l = layoutTakeAcrossTen(14, 6, 'take-from-ten');
    expect(moves(l)).toEqual(['first: 00>00 01>01 02>02 03>03 04>04 10>10']);
    expect(draw(l.asked)).toBe('oooo./..... | oooo./..... | ooooo/o.... [first:all=4]');
  });

  it('6 + ? = 14, missing part: 6 stay in view on the first frame; the rest of the 14 is covered; nothing moves', () => {
    const l = layoutTakeAcrossTen(14, 6, 'missing-part');
    expect(l.groups).toHaveLength(0);
    expect(draw(l.asked)).toBe('TTTTT/TTTTT | oooo./..... | ...../..... [first:11,12,13,14=4] [second:all=4]');
  });

  it('every fact of the skill, each way', () => {
    expect(subtractFacts).toHaveLength(36 * 3);
    for (const f of subtractFacts) checkLayout(f.total, f.take, f.method);
  });

  it('each way asks for what it should: what is under the cover is the difference, or the ten’s rest beside the ones in view', () => {
    for (const f of subtractFacts) {
      const l = layoutTakeAcrossTen(f.total, f.take, f.method);
      // The engine's answer at the counters stage is the difference, in every way (items.ts).
      const difference = f.total - f.take;
      expect(l.difference).toBe(difference);
      const s = l.asked;
      switch (f.method) {
        case 'take-to-ten':
          // The ones went first, then the rest of the take from the ten.
          expect(l.groups.map((g) => [g.from, g.moves.length])).toEqual([
            ['second', l.ones],
            ['first', f.take - l.ones],
          ]);
          // Nothing left in view on the frames; the ten's rest, the difference, under one cover over the whole first frame.
          expect(s.covers.map((c) => [c.frame, c.boxes.map(index)])).toEqual([['first', ALL]]);
          expect(coveredCount(s)).toBe(difference);
          expect(inView(s, 'first') + inView(s, 'second')).toBe(0);
          break;
        case 'take-from-ten':
          // All of the take leaves the ten as one group; the ones are not touched.
          expect(l.groups.map((g) => [g.from, g.moves.length])).toEqual([['first', f.take]]);
          expect(s.second).toEqual(l.before.second);
          // The ten's rest (10 − take) under a cover over the whole first frame; the ones in view; together the difference.
          expect(s.covers.map((c) => [c.frame, c.boxes.map(index)])).toEqual([['first', ALL]]);
          expect(coveredCount(s)).toBe(10 - f.take);
          expect(inView(s, 'second')).toBe(l.ones);
          expect(coveredCount(s) + inView(s, 'second')).toBe(difference);
          break;
        case 'missing-part':
          // The take stays in view as the first counters of the first frame; the boxes after it, and the whole second frame, are covered.
          expect(l.groups).toHaveLength(0);
          expect(s.covers.map((c) => [c.frame, c.boxes.map(index)])).toEqual([
            ['first', ALL.slice(f.take)],
            ['second', ALL],
          ]);
          expect(inView(s, 'first')).toBe(f.take);
          expect(inView(s, 'second')).toBe(0);
          expect(coveredCount(s)).toBe(difference);
          // Nothing is laid out again: the picture is the whole, with covers on.
          expect([s.first, s.second, s.taken]).toEqual([l.before.first, l.before.second, l.before.taken]);
          break;
      }
    }
  });

  it('the edges: 11 − 2, 11 − 9, 18 − 9, and the differences of 9 and 2', () => {
    const d = (total: number, take: number, method: SubtractMethod) => {
      const l = checkLayout(total, take, method);
      return `${moves(l).join(' ; ')} => ${draw(l.asked)}`;
    };
    // 11 − 2: 1 one, then 1 from the ten; 9 under the cover.
    expect(d(11, 2, 'take-to-ten')).toBe('second: 00>00 ; first: 01>01 => ooooo/oooo. | ...../..... | oo.../..... [first:all=9]');
    expect(d(11, 2, 'take-from-ten')).toBe('first: 00>00 01>01 => ooooo/ooo.. | o..../..... | oo.../..... [first:all=8]');
    expect(d(11, 2, 'missing-part')).toBe(' => TTTTT/TTTTT | o..../..... | ...../..... [first:02,03,04,10,11,12,13,14=8] [second:all=1]');
    // 11 − 9: the difference is 2; 8 leave the ten after the one.
    expect(d(11, 9, 'take-to-ten')).toBe('second: 00>00 ; first: 01>01 02>02 03>03 04>04 10>10 11>11 12>12 13>13 => oo.../..... | ...../..... | ooooo/oooo. [first:all=2]');
    expect(d(11, 9, 'take-from-ten')).toBe('first: 00>00 01>01 02>02 03>03 04>04 10>10 11>11 12>12 13>13 => o..../..... | o..../..... | ooooo/oooo. [first:all=1]');
    expect(d(11, 9, 'missing-part')).toBe(' => TTTTT/TTTTT | o..../..... | ...../..... [first:14=1] [second:all=1]');
    // 18 − 9: 8 ones, then 1 from the ten.
    expect(d(18, 9, 'take-to-ten')).toBe('second: 00>00 01>01 02>02 03>03 04>04 10>10 11>11 12>12 ; first: 13>13 => ooooo/oooo. | ...../..... | ooooo/oooo. [first:all=9]');
    expect(d(18, 9, 'take-from-ten')).toBe('first: 00>00 01>01 02>02 03>03 04>04 10>10 11>11 12>12 13>13 => o..../..... | ooooo/ooo.. | ooooo/oooo. [first:all=1]');
    expect(d(18, 9, 'missing-part')).toBe(' => TTTTT/TTTTT | ooooo/ooo.. | ...../..... [first:14=1] [second:all=8]');

    const nines = subtractFacts.filter((f) => f.total - f.take === 9 && f.method === 'take-to-ten');
    expect(nines.map((f) => `${f.total}-${f.take}`)).toEqual(['11-2', '12-3', '13-4', '14-5', '15-6', '16-7', '17-8', '18-9']);
    const twos = subtractFacts.filter((f) => f.total - f.take === 2 && f.method === 'take-to-ten');
    expect(twos.map((f) => `${f.total}-${f.take}`)).toEqual(['11-9']);
    for (const f of subtractFacts.filter((f) => f.total - f.take === 9 || f.total - f.take === 2)) {
      const l = checkLayout(f.total, f.take, f.method);
      const shown = f.method === 'take-from-ten' ? coveredCount(l.asked) + inView(l.asked, 'second') : coveredCount(l.asked);
      expect(shown).toBe(f.total - f.take);
    }
  });

  it('laid out with the place in line to the left of the first frame, no moving counter passes over a counter in view', () => {
    // Boxes are 1 apart; the place sits `gap` boxes left of the first frame, the second frame `gap` boxes right of it.
    let exactChecks = 0;
    const segmentDistance = (a: readonly number[], b: readonly number[], q: readonly number[]) => {
      const [dx, dy] = [b[0]! - a[0]!, b[1]! - a[1]!];
      const len2 = dx * dx + dy * dy;
      const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((q[0]! - a[0]!) * dx + (q[1]! - a[1]!) * dy) / len2));
      return Math.hypot(a[0]! + dx * t - q[0]!, a[1]! + dy * t - q[1]!);
    };
    for (const gap of [0, 0.6, 2]) {
      const x0: Record<TakeFrame | 'taken', number> = { taken: -(5 + gap), first: 0, second: 5 + gap };
      const pos = (where: TakeFrame | 'taken', b: Box) => [x0[where] + b.col, b.row] as const;
      for (const f of subtractFacts) {
        const l = layoutTakeAcrossTen(f.total, f.take, f.method);
        let prev = l.before;
        for (const g of l.groups) {
          const moving = new Set(g.moves.map((m) => index(m.from)));
          // What is drawn while the group moves: counters not under a cover (the covers are on from the tap), and the taken.
          const still: (readonly [number, number])[] = [];
          for (const where of ['first', 'second'] as const) {
            const hidden = new Set(g.after.covers.filter((c) => c.frame === where).flatMap((c) => c.boxes.map(index)));
            frameOf(prev, where).forEach((row, r) =>
              row.forEach((c, col) => {
                const i = r * 5 + col;
                if (c !== 'empty' && !hidden.has(i) && !(where === g.from && moving.has(i))) still.push(pos(where, { row: r, col }));
              }),
            );
          }
          prev.taken.forEach((row, r) => row.forEach((c, col) => c !== 'empty' && still.push(pos('taken', { row: r, col }))));
          for (const m of g.moves) {
            const [a, b] = [pos(g.from, m.from), pos('taken', m.to)];
            // The closest the counter comes to any still one, found first and checked once: an expect
            // for every point of every path (millions) made this test slow enough to time out under load.
            let closest = Infinity;
            for (let k = 0; k <= 200; k++) {
              const t = k / 200;
              const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
              for (const q of still) closest = Math.min(closest, Math.hypot(p[0]! - q[0], p[1]! - q[1]));
            }
            expect(closest, `${l.total} − ${l.take} by ${l.method}, gap ${gap}`).toBeGreaterThanOrEqual(1 - 1e-9);
            // And exactly, not only at the sampled points: the closest any point of the straight path comes.
            for (const q of still) {
              expect(segmentDistance(a, b, q), `${l.total} − ${l.take} by ${l.method}, gap ${gap}, exact`).toBeGreaterThanOrEqual(1 - 1e-9);
              exactChecks++;
            }
          }
          prev = g.after;
        }
      }
    }
    // The check is not empty: counters in view are passed on many paths.
    expect(exactChecks).toBeGreaterThan(1000);
  });

  it('refuses what is not taking a single digit across 10', () => {
    expect(() => layoutTakeAcrossTen(14, 4, 'take-to-ten')).toThrow(RangeError); // leaves 10: does not cross
    expect(() => layoutTakeAcrossTen(12, 2, 'take-from-ten')).toThrow(RangeError);
    expect(() => layoutTakeAcrossTen(14, 1, 'missing-part')).toThrow(RangeError);
    expect(() => layoutTakeAcrossTen(19, 9, 'take-to-ten')).toThrow(RangeError);
    expect(() => layoutTakeAcrossTen(10, 3, 'take-to-ten')).toThrow(RangeError);
    expect(() => layoutTakeAcrossTen(20, 9, 'take-to-ten')).toThrow(RangeError);
    expect(() => layoutTakeAcrossTen(14, 10, 'take-from-ten')).toThrow(RangeError);
    expect(() => layoutTakeAcrossTen(14.5, 6, 'take-to-ten')).toThrow(RangeError);
    expect(() => layoutTakeAcrossTen(14, 6, 'take-away' as SubtractMethod)).toThrow(RangeError);
  });
});
