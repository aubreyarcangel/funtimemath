/**
 * The Speaker interface, and the device-voice (speechSynthesis) speaker.
 * A recorded-clip speaker (one clip per piece, docs/adr/0007) can implement
 * the same interface later, falling back to the device voice for a whole line.
 */
import { utteranceText, type Utterance } from './line';

export interface SpeakResult {
  /**
   * heard: played (or started, where iOS never reports the end).
   * unheard: speech unavailable, a genuine error, or it never started. Feeds the voice gate.
   * cancelled: cut off by our own next line or stop(). Says nothing about the device.
   */
  readonly outcome: 'heard' | 'unheard' | 'cancelled';
}

export interface Speaker {
  readonly available: boolean;
  say(utterance: Utterance): Promise<SpeakResult>;
  /** Stop anything speaking now. */
  stop(): void;
  /** Call inside a user tap: iOS only allows speech after one. Safe to call again until hasStarted(). */
  unlock(): void;
  /** Whether any line has actually started playing, so speech is unlocked for good. */
  hasStarted(): boolean;
  /** Un-park speech after the page comes back (iOS parks it in the background). Never cuts a line off. */
  resume(): void;
}

/** The parts of SpeechSynthesis and SpeechSynthesisUtterance used here. */
export interface UtteranceLike {
  text: string;
  lang: string;
  rate: number;
  pitch: number;
  voice: unknown;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}
export interface SpeechLike {
  readonly speaking: boolean;
  readonly pending: boolean;
  readonly paused: boolean;
  speak(u: UtteranceLike): void;
  cancel(): void;
  resume(): void;
  getVoices(): readonly { name: string; lang: string; localService: boolean }[];
}

export interface DeviceSpeakerDeps {
  readonly synth: SpeechLike | null;
  readonly makeUtterance: ((text: string) => UtteranceLike) | null;
}

/** No sign of speech starting by then: treat it as not heard. */
const START_TIMEOUT_MS = 4000;
/** How often the engine's own speaking state is looked at, for a device that sends no events. */
const WATCH_MS = 250;

/** How long the device voice takes to say one character, roughly (rate 0.9): an estimate, not a measure. */
const MS_PER_CHARACTER = 90;

/**
 * About how long a line takes to say, from its text. The one estimate of spoken length in the app:
 * the speaker's own end fallback uses it, and so does how long a screen with a line stays.
 */
export function spokenMsEstimate(text: string): number {
  return text.length * MS_PER_CHARACTER;
}

/** The browser's own speech, if there is one. */
export function browserSpeechDeps(): DeviceSpeakerDeps {
  const g = globalThis as { speechSynthesis?: SpeechLike; SpeechSynthesisUtterance?: new (t: string) => UtteranceLike };
  const Ctor = g.SpeechSynthesisUtterance;
  if (!g.speechSynthesis || !Ctor) return { synth: null, makeUtterance: null };
  return { synth: g.speechSynthesis, makeUtterance: (t) => new Ctor(t) };
}

export function createDeviceSpeaker(deps: DeviceSpeakerDeps = browserSpeechDeps()): Speaker {
  const { synth, makeUtterance } = deps;
  let voice: unknown = null;
  let everStarted = false;
  const pickVoice = () => {
    if (!synth) return;
    const vs = synth.getVoices();
    voice =
      vs.find((v) => /en[-_]US/i.test(v.lang) && /Samantha/i.test(v.name)) ??
      vs.find((v) => /en[-_](US|GB|AU|CA)/i.test(v.lang) && v.localService) ??
      vs.find((v) => /^en/i.test(v.lang)) ??
      null;
  };
  // On iOS, cancel-then-speak with nothing to cancel can swallow the new utterance.
  // The line now speaking, if any: settle it as cancelled when we cut it off ourselves.
  let cancelActive: (() => void) | null = null;
  const stop = () => {
    cancelActive?.();
    cancelActive = null;
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
  };
  return {
    available: synth !== null && makeUtterance !== null,
    say(utterance) {
      return new Promise<SpeakResult>((resolve) => {
        if (!synth || !makeUtterance) return resolve({ outcome: 'unheard' });
        if (voice === null) pickVoice();
        const text = utteranceText(utterance);
        let started = false;
        let startedAt = 0;
        let settled = false;
        let watch: ReturnType<typeof setInterval> | undefined;
        const timeouts: ReturnType<typeof setTimeout>[] = [];
        const settle = (outcome: SpeakResult['outcome']) => {
          if (settled) return;
          settled = true;
          clearInterval(watch);
          timeouts.forEach(clearTimeout);
          if (cancelActive === cancelThis) cancelActive = null;
          resolve({ outcome });
        };
        const finish = (heard: boolean) => settle(heard ? 'heard' : 'unheard');
        const cancelThis = () => settle('cancelled');
        const begin = () => {
          if (!started) startedAt = Date.now();
          started = true;
          everStarted = true;
        };
        /** The engine still reports the line before this one (cut off by stop()) as speaking. */
        let lingering = false;
        try {
          stop();
          cancelActive = cancelThis;
          const u = makeUtterance(text);
          if (voice) u.voice = voice;
          u.lang = (voice as { lang?: string } | null)?.lang ?? 'en-US';
          u.rate = 0.9;
          u.pitch = 1.05;
          u.onstart = begin;
          u.onend = () => finish(true);
          u.onerror = () => finish(false);
          lingering = synth.speaking;
          synth.speak(u);
          if (synth.paused) synth.resume();
        } catch {
          return finish(false);
        }
        // Settled already inside speak() (an engine that refuses at once): no timer is left behind.
        if (settled) return;
        // iPad Safari may fire neither onstart nor onend while the line is plainly being said, so the
        // engine's own state is watched too, conservatively. Speaking means this line started, but only
        // once any speaking left over from the line before has cleared (seen quiet once since speak()).
        // Quiet again ends the line only once its estimated length has passed since it started, so a
        // pause between sentences, or a flag that drops early, never ends a line sooner than its words
        // could be said; a real onend still ends it at once. Queued (pending) alone proves nothing.
        watch = setInterval(() => {
          if (lingering) {
            if (!synth.speaking) lingering = false;
            return;
          }
          if (synth.speaking) begin();
          else if (started && !synth.pending && Date.now() - startedAt >= spokenMsEstimate(text)) finish(true);
        }, WATCH_MS);
        // iOS sometimes never fires onend; a line that started counts as heard.
        timeouts.push(
          setTimeout(() => {
            if (!started) finish(false);
          }, START_TIMEOUT_MS),
          setTimeout(() => finish(started), START_TIMEOUT_MS + 1500 + spokenMsEstimate(text)),
        );
      });
    },
    stop,
    hasStarted: () => everStarted,
    unlock() {
      if (!synth || !makeUtterance) return;
      try {
        pickVoice();
        const u = makeUtterance('');
        u.onstart = () => {
          everStarted = true;
        };
        synth.speak(u);
      } catch {
        // Nothing to do: speech stays unavailable and prompts are marked muted.
      }
    },
    resume() {
      // Only un-park: anything that was speaking was already stopped when the page was hidden,
      // and a line started since (being said again) must not be cut off.
      if (!synth) return;
      try {
        if (synth.paused) synth.resume();
      } catch {
        // ignore
      }
    },
  };
}

/** A speaker that says nothing and reports every line unheard. For tests and previews. */
export function createSilentSpeaker(): Speaker {
  return {
    available: false,
    say: async () => ({ outcome: 'unheard' as const }),
    stop: () => {},
    unlock: () => {},
    hasStarted: () => false,
    resume: () => {},
  };
}
