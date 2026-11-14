/**
 * PROTOTYPE (phone upright): where a wide picture's pieces stand. The same counters, colours, groups,
 * covers, highlights and places in every arrangement; only where the pieces stand changes.
 *
 * - `wide`: as drawn for a landscape iPad, the pieces side by side. The default everywhere, and drawn
 *   byte for byte as before this option existed.
 * - `stacked`: the pieces one above the other, so a tall, narrow screen draws them larger. Within 100 the
 *   small tens stand in two rows of five, and the working frame and the second place one above the other.
 * - `rows`: within 100 only, the small tens in two rows of five (larger than in one row), the working
 *   frame and the second place still side by side: for an upright phone too short for the stacked
 *   picture. Every other picture draws `rows` as `stacked`.
 */
export type Arrangement = 'wide' | 'stacked' | 'rows';

/** Between two stacked pieces (a frame and a place, or two frames), in a picture's units: as between two ten frames. */
export const STACK_GAP = 40;
