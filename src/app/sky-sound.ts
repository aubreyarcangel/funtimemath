/**
 * My sky's sounds, made in code with Web Audio: a note, or a run of them. Apart from the flight's sound
 * (src/flight/sound.ts), which is in the flight's own chunk. Every one follows a tap or a drag, so iOS lets it start;
 * where there is no Web Audio, or the page is hidden, there is silence, and `hush` stops what had begun.
 */
export interface Note {
  readonly f: number;
  /** Seconds from now, and how long. */
  readonly at?: number;
  readonly for?: number;
  readonly type?: OscillatorType;
  /** The pitch it slides to. */
  readonly to?: number;
  readonly vol?: number;
}

export interface SkySound {
  play(...notes: readonly Note[]): void;
  /** Quick notes one after another, in semitones above C. */
  chime(...steps: readonly number[]): void;
  /** Silence at once, what was still to come included. */
  hush(): void;
}

export function createSkySound(doc: Document): SkySound {
  let ac: AudioContext | null = null;
  const sounding = new Set<OscillatorNode>();
  const hush = () => {
    for (const o of sounding) o.stop();
    sounding.clear();
  };
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) hush();
  });
  const context = () => {
    const win = doc.defaultView as (Window & { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }) | null;
    const AC = win?.AudioContext ?? win?.webkitAudioContext;
    if (!AC || doc.hidden) return null;
    try {
      ac ??= new AC();
      if (ac.state !== 'running') void ac.resume().catch(() => undefined);
      return ac;
    } catch {
      return null;
    }
  };
  const play = (...notes: readonly Note[]) => {
    const a = context();
    if (!a) return;
    for (const { f, at = 0, for: dur = 0.35, type = 'sine', to, vol = 0.1 } of notes) {
      const o = a.createOscillator();
      const g = a.createGain();
      const t = a.currentTime + at;
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(a.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
      sounding.add(o);
      o.onended = () => sounding.delete(o);
    }
  };
  return { play, hush, chime: (...steps) => play(...steps.map((s, i) => ({ f: 523 * 2 ** (s / 12), at: i * 0.09 }))) };
}
