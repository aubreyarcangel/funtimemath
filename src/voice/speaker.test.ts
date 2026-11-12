import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LINES } from './catalogue';
import { createDeviceSpeaker, spokenMsEstimate, type SpeechLike, type UtteranceLike } from './speaker';

/** A fake speech engine: records what was spoken and lets the test fire the utterance's events. */
function fakeSynth() {
  const spoken: UtteranceLike[] = [];
  const synth: SpeechLike = {
    speaking: false,
    pending: false,
    paused: false,
    speak: (u) => void spoken.push(u),
    cancel: vi.fn(),
    resume: vi.fn(),
    getVoices: () => [],
  };
  const make = (text: string): UtteranceLike => ({ text, lang: '', rate: 1, pitch: 1, voice: null, onstart: null, onend: null, onerror: null });
  return { synth, spoken, make };
}

describe('device speaker', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('speaks the line text and reports it heard when it plays to the end', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const done = speaker.say([LINES.howManyMore(10)]);
    expect(f.spoken[0]!.text).toBe('How many more make 10?');
    f.spoken[0]!.onstart?.();
    f.spoken[0]!.onend?.();
    await expect(done).resolves.toEqual({ outcome: 'heard' });
  });

  it('reports not heard when the utterance errors', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const done = speaker.say([LINES.look()]);
    f.spoken[0]!.onerror?.();
    await expect(done).resolves.toEqual({ outcome: 'unheard' });
  });

  it('reports not heard when speech never starts', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const done = speaker.say([LINES.look()]);
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(done).resolves.toEqual({ outcome: 'unheard' });
  });

  it('reports heard when speech started but the end event never comes (iOS)', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const done = speaker.say([LINES.look()]);
    f.spoken[0]!.onstart?.();
    await vi.advanceTimersByTimeAsync(30_000);
    await expect(done).resolves.toEqual({ outcome: 'heard' });
  });

  it('a line cut off by the next line is cancelled, not unheard', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const first = speaker.say([LINES.look()]);
    f.spoken[0]!.onstart?.();
    const second = speaker.say([LINES.howMany()]);
    // Browsers report the cut-off line as an error; it must stay "cancelled".
    f.spoken[0]!.onerror?.();
    await expect(first).resolves.toEqual({ outcome: 'cancelled' });
    f.spoken[1]!.onstart?.();
    f.spoken[1]!.onend?.();
    await expect(second).resolves.toEqual({ outcome: 'heard' });
  });

  it('a line stopped by the app (page hidden, screen change) is cancelled, not unheard', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const line = speaker.say([LINES.look()]);
    speaker.stop();
    f.spoken[0]!.onerror?.();
    await expect(line).resolves.toEqual({ outcome: 'cancelled' });
    // Not even when it had never started.
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(line).resolves.toEqual({ outcome: 'cancelled' });
  });

  it('knows whether speech has ever actually started', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    speaker.unlock();
    expect(speaker.hasStarted()).toBe(false);
    void speaker.say([LINES.look()]);
    expect(speaker.hasStarted()).toBe(false);
    f.spoken.at(-1)!.onstart?.();
    expect(speaker.hasStarted()).toBe(true);
  });

  it('with no speech engine at all, is unavailable and never heard', async () => {
    const speaker = createDeviceSpeaker({ synth: null, makeUtterance: null });
    expect(speaker.available).toBe(false);
    await expect(speaker.say([LINES.look()])).resolves.toEqual({ outcome: 'unheard' });
  });

  it('a line the engine is speaking counts as started even with no start event (iPad Safari), and ends when the engine goes quiet', async () => {
    const f = fakeSynth();
    const synth = f.synth as { speaking: boolean };
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const line = [LINES.plusIs(8, 2, 10), LINES.plusIs(10, 4, 14, true), LINES.plusIs(8, 6, 14)];
    let result: string | null = null;
    void speaker.say(line).then((r) => void (result = r.outcome));
    synth.speaking = true; // audible, but neither onstart nor onend ever fires
    await vi.advanceTimersByTimeAsync(4500);
    expect(result).toBeNull(); // not "unheard" at the 4 s start timeout
    expect(speaker.hasStarted()).toBe(true);
    await vi.advanceTimersByTimeAsync(1500);
    synth.speaking = false;
    await vi.advanceTimersByTimeAsync(300);
    expect(result).toBe('heard');
  });

  it('a line only queued (pending, never speaking) is still not heard at the start timeout', async () => {
    const f = fakeSynth();
    const synth = f.synth as { pending: boolean };
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const done = speaker.say([LINES.look()]);
    synth.pending = true;
    await vi.advanceTimersByTimeAsync(4100);
    await expect(done).resolves.toEqual({ outcome: 'unheard' });
    expect(speaker.hasStarted()).toBe(false);
  });

  it('estimates a line\'s spoken length from its text, 90 ms a character, the same estimate its end fallback uses', () => {
    expect(spokenMsEstimate('7 and 3 make 10.')).toBe(16 * 90);
    expect(spokenMsEstimate('')).toBe(0);
  });
});
