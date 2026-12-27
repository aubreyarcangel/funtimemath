/**
 * The flight's sound, made in code with Web Audio: gallop taps, the leap's whoosh, wing beats,
 * a rising scale of chimes for the stars, a chord for a ring, a run for a boost hoop, a puff for
 * a cloud, a chord for the landing, a springy rise for a hop at the play break, the notes and beat of Moon dance, the bounce and peeps of Cloud pounce, and a soft shimmer for each
 * sky's big moment. It is unlocked by the child's own taps (iOS starts audio
 * only after one) and stops with the page.
 */

export interface Sound {
  tap(v: number): void;
  whoosh(): void;
  flap(): void;
  chime(step: number): void;
  ring(): void;
  puff(): void;
  boost(): void;
  land(): void;
  /** A hop off the rainbow at the play break. */
  hop(): void;
  /** A sky's big moment begins: a soft shimmer. */
  wonder(): void;
  /** Moon dance: a stone's note, fuller when the dance is danced back. */
  note(hz: number, full: boolean): void;
  /** Moon dance: the beat, a low thump then a high tick. */
  beat(low: boolean): void;
  /** Cloud pounce: a high bounce. */
  boing(): void;
  /** Cloud pounce: a star peeks out. */
  peep(): void;
  /** The page was hidden or the part stopped: silence at once. */
  pause(): void;
  resume(): void;
}

/** C major pentatonic, two octaves and a bit: each star one step up. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export function createSound(doc: Document): Sound {
  const win = doc.defaultView as (Window & { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }) | null;
  const AC = win?.AudioContext ?? win?.webkitAudioContext;
  let ac: AudioContext | null = null;
  let master: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let paused = false;

  const init = () => {
    if (!AC) return;
    if (!ac) {
      let made: AudioContext;
      try {
        made = new AC();
      } catch {
        return;
      }
      ac = made;
      master = made.createGain();
      master.gain.value = 0.5;
      master.connect(made.destination);
      const len = made.sampleRate;
      noiseBuf = made.createBuffer(1, len, made.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const a: AudioContext = ac;
    if (a.state === 'suspended' && !paused) void a.resume().catch(() => undefined);
  };
  // Unlocked by a tap: an answer, "Keep playing", or a drag on the flight itself.
  for (const type of ['pointerup', 'touchend', 'click']) doc.addEventListener(type, init, { capture: true });

  const live = () => (ac && master && !paused && ac.state === 'running' ? ac : null);
  const tone = (a: AudioContext, f: number, t: number, dur: number, type: OscillatorType, vol: number, f2?: number) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master!);
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  const noise = (a: AudioContext, t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, vol: number, attack = 0.01) => {
    const s = a.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    const fl = a.createBiquadFilter();
    fl.type = type;
    fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t);
    fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(master!);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  };
  const play = (fn: (a: AudioContext, t: number) => void) => {
    const a = live();
    if (a) fn(a, a.currentTime);
  };
  const run = (a: AudioContext, t: number, base: number, steps: readonly number[], gap: number, dur: number, type: OscillatorType, vol: number) =>
    steps.forEach((n, i) => tone(a, base * Math.pow(2, n / 12), t + i * gap, dur, type, vol));

  return {
    tap: (v) =>
      play((a, t) => {
        noise(a, t, 0.07, 'lowpass', 900, 300, 1, 0.2 * v);
        tone(a, 95, t, 0.09, 'sine', 0.22 * v, 60);
      }),
    whoosh: () =>
      play((a, t) => {
        noise(a, t, 1.4, 'bandpass', 300, 3200, 1.2, 0.4, 0.4);
        tone(a, 220, t, 1.2, 'triangle', 0.07, 880);
      }),
    flap: () => play((a, t) => noise(a, t, 0.28, 'lowpass', 700, 200, 0.7, 0.16, 0.06)),
    chime: (step) =>
      play((a, t) => {
        const f = 523.25 * Math.pow(2, SCALE[step % SCALE.length]! / 12);
        tone(a, f, t, 0.6, 'sine', 0.2);
        tone(a, f * 2, t, 0.35, 'sine', 0.05);
        tone(a, f * 2.76, t, 0.2, 'sine', 0.025);
      }),
    ring: () => play((a, t) => run(a, t, 659.25, [0, 4, 7, 12], 0.06, 0.5, 'triangle', 0.11)),
    puff: () =>
      play((a, t) => {
        noise(a, t, 0.4, 'lowpass', 1200, 300, 0.5, 0.22, 0.02);
        for (let i = 0; i < 4; i++) tone(a, 1800 + Math.random() * 1600, t + 0.05 + i * 0.05, 0.15, 'sine', 0.035);
      }),
    boost: () =>
      play((a, t) => {
        noise(a, t, 1.2, 'bandpass', 400, 2400, 1.5, 0.3, 0.2);
        run(a, t, 392, [0, 4, 7, 11, 14], 0.08, 0.45, 'triangle', 0.09);
      }),
    land: () =>
      play((a, t) => {
        noise(a, t, 0.3, 'lowpass', 500, 150, 0.7, 0.22);
        run(a, t + 0.1, 392, [0, 4, 7, 12, 16], 0.1, 0.9, 'sine', 0.12);
      }),
    hop: () =>
      play((a, t) => {
        tone(a, 330, t, 0.3, 'sine', 0.16, 660);
        tone(a, 990, t + 0.05, 0.18, 'sine', 0.03);
      }),
    wonder: () =>
      play((a, t) => {
        noise(a, t, 2.4, 'bandpass', 2400, 5200, 3, 0.05, 0.8);
        run(a, t, 523.25, [0, 7, 12, 16, 19, 24], 0.22, 1.6, 'sine', 0.06);
      }),
    note: (hz, full) =>
      play((a, t) => {
        tone(a, hz, t, 0.7, 'triangle', 0.27);
        tone(a, hz * 2, t, 0.4, 'sine', 0.09);
        if (full) {
          tone(a, hz * 1.25, t + 0.04, 0.8, 'triangle', 0.12);
          tone(a, hz * 1.5, t + 0.08, 0.9, 'triangle', 0.12);
          tone(a, hz / 2, t, 0.6, 'sine', 0.2);
        }
      }),
    beat: (low) => play((a, t) => (low ? tone(a, 130, t, 0.16, 'sine', 0.28, 55) : tone(a, 900, t, 0.05, 'triangle', 0.05, 500))),
    boing: () =>
      play((a, t) => {
        tone(a, 170, t, 0.45, 'sine', 0.36, 620);
        tone(a, 340, t, 0.3, 'triangle', 0.07, 900);
      }),
    peep: () => play((a, t) => tone(a, 1350, t, 0.12, 'sine', 0.045, 1900)),
    pause() {
      paused = true;
      if (ac && ac.state === 'running') void ac.suspend().catch(() => undefined);
    },
    resume() {
      paused = false;
      if (ac && ac.state !== 'running') void ac.resume().catch(() => undefined);
    },
  };
}
