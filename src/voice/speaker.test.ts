import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LINES } from './catalogue';
import { createDeviceSpeaker, type SpeechLike, type UtteranceLike } from './speaker';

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
    await expect(done).resolves.toEqual({ heard: true });
  });

  it('reports not heard when the utterance errors', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const done = speaker.say([LINES.look()]);
    f.spoken[0]!.onerror?.();
    await expect(done).resolves.toEqual({ heard: false });
  });

  it('reports not heard when speech never starts', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const done = speaker.say([LINES.look()]);
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(done).resolves.toEqual({ heard: false });
  });

  it('reports heard when speech started but the end event never comes (iOS)', async () => {
    const f = fakeSynth();
    const speaker = createDeviceSpeaker({ synth: f.synth, makeUtterance: f.make });
    const done = speaker.say([LINES.look()]);
    f.spoken[0]!.onstart?.();
    await vi.advanceTimersByTimeAsync(30_000);
    await expect(done).resolves.toEqual({ heard: true });
  });

  it('with no speech engine at all, is unavailable and never heard', async () => {
    const speaker = createDeviceSpeaker({ synth: null, makeUtterance: null });
    expect(speaker.available).toBe(false);
    await expect(speaker.say([LINES.look()])).resolves.toEqual({ heard: false });
  });
});
