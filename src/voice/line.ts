/**
 * Spoken lines, built from sentence pieces. Each piece has a stable key, so a
 * recorded clip per piece can slot in later behind the same Speaker interface
 * (docs/adr/0007). Lines are built only in catalogue.ts.
 */

export interface Piece {
  /** Stable id of the clip this piece would use. The same key always has the same text. */
  readonly key: string;
  readonly text: string;
}

/** One sentence. */
export interface Line {
  readonly pieces: readonly Piece[];
  readonly end: '.' | '?' | '!';
}

/** What is said in one go: one or more sentences. */
export type Utterance = readonly Line[];

export function lineText(line: Line): string {
  return line.pieces.map((p) => p.text).join(' ') + line.end;
}

export function utteranceText(u: Utterance): string {
  return u.map(lineText).join(' ');
}
