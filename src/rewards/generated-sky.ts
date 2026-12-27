import type { Constellation, Point } from './constellations';

// The ID is the entire save. Keep this drawing recipe stable for sky1 pictures.
export function skySerial(id: string): number | undefined {
  if (!/^sky1-[1-9][0-9]*$/.test(id)) return undefined;
  const n = Number(id.slice(5));
  return Number.isSafeInteger(n) ? n : undefined;
}

function closed(points: Point[]): Point[] {
  return [...points, points[0]!];
}

/** Vary silhouettes, proportions, symmetry and tilt without touching the session's random stream. */
export function drawSkyPicture(id: string, serial: number): Constellation {
  let seed = Math.imul(serial, 0x9e3779b1);
  function between(lo: number, hi: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return lo + (hi - lo) * (seed / 4294967296);
  }
  const count = (min: number, max: number) => Math.floor(between(min, max + 1));
  const polar = (turns: number, radius: number, x = 50, y = 50): Point =>
    [x + radius * Math.sin(turns * Math.PI * 2), y - radius * Math.cos(turns * Math.PI * 2)];
  const ring = (n: number, radius: number, x = 50, y = 50) =>
    Array.from({ length: n }, (_, i) => polar(i / n, radius, x, y));
  const mirror = (points: Point[]) => points.map(([x, y]): Point => [100 - x, y]);
  const tilt = between(-.16, .16);
  const scale = between(.84, 1);
  const picture = (name: string, ...strokes: Point[][]): Constellation => {
    const cos = Math.cos(tilt) * scale, sin = Math.sin(tilt) * scale;
    const place = ([x, y]: Point): Point =>
      [50 + (x - 50) * cos - (y - 50) * sin, 50 + (x - 50) * sin + (y - 50) * cos];
    return { id, name, serial, strokes: strokes.map((s) => s.map(place)) };
  };

  // Each group introduces a mix of pictures. The next group gets fresh geometry.
  switch ((serial - 1) % 10) {
    case 0: {
      const n = count(4, 8);
      const inner = between(13, 26);
      return picture('star', closed(Array.from({ length: 2 * n }, (_, i) =>
        polar(i / (2 * n), i % 2 ? inner : between(36, 44)))));
    }
    case 1: {
      const peaks = count(2, 5);
      const ridge = Array.from({ length: peaks * 2 + 1 }, (_, i): Point =>
        [11 + 78 * i / (2 * peaks), i === 0 || i === 2 * peaks ? 78 : i % 2 ? between(14, 35) : between(42, 65)]);
      return picture('mountain range', closed(ridge), [[between(35, 65), 9]]);
    }
    case 2: {
      const head = ring(count(5, 8), between(14, 22), 69, 31);
      const tails = head.filter(([x, y]) => x < 73 && y > 28).map((p, i): Point[] =>
        [p, [between(10, 25) + i * 8, between(64, 86) - i * 6]]);
      return picture('comet', closed(head), ...tails);
    }
    case 3: {
      const n = count(3, 6);
      const centre: Point = [50, 50];
      const blades = Array.from({ length: n }, (_, i) =>
        closed([centre, polar(i / n, between(36, 44)), polar((i + .55) / n, between(20, 32))]));
      return picture('pinwheel', ...blades);
    }
    case 4: {
      const sides = count(3, 6);
      const rim = Array.from({ length: sides + 1 }, (_, i): Point => [10 + 80 * i / sides, between(35, 48)]);
      const top = rim.slice(1).map(([x], i): Point => [x - 40 / sides, i % 2 ? 17 : 22]);
      const base: Point = [50, between(80, 92)];
      return picture('diamond', closed([...rim, base]), [rim[0]!, ...top, rim[sides]!],
        ...rim.slice(1, -1).map((p) => [p, base]));
    }
    case 5: {
      const ball = closed(ring(count(7, 11), between(21, 33)));
      const band: Point[] = [[8, 50], [29, 60], [71, 60], [92, 50], [79, 44], [21, 44], [8, 50]];
      return picture('ringed planet', ball, band, [[between(73, 85), between(15, 26)]]);
    }
    case 6: {
      const n = count(4, 6);
      const petals = Array.from({ length: n * 2 }, (_, i) =>
        polar(i / (2 * n), i % 2 ? between(11, 16) : between(23, 29), 50, 37));
      return picture('flower', closed(petals), [[50, 37], [50, 90]], [[50, 77], [between(68, 82), 67], [50, 86]]);
    }
    case 7: {
      const wing: Point[] = [[50, 45], [between(14, 32), 13], [10, between(24, 39)], [between(20, 38), 50],
        [between(10, 24), 73], [between(28, 42), 86], [50, 62]];
      return picture('butterfly', closed(wing), closed(mirror(wing)), [[39, 19], [50, 30], [50, 73]], [[61, 19], [50, 30]]);
    }
    case 8: {
      const n = count(4, 8);
      const core = ring(n, between(12, 24));
      return picture('sun', closed(core), ...core.map((p, i) => [p, polar(i / n, between(32, 44))]));
    }
    default: {
      const n = count(3, 6);
      const tips = Array.from({ length: n * 2 - 1 }, (_, i): Point =>
        [11 + 78 * i / (2 * n - 2), i % 2 ? between(40, 55) : between(13, 32)]);
      return picture('crown', closed([[18, 79], ...tips, [82, 79]]), [[30, 67], [50, 59], [70, 67]]);
    }
  }
}
