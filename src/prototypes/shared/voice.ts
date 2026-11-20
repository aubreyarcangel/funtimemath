/**
 * A prototype's voice: the device voice says each line, a speaker key says it again, and it can be switched
 * off. Lines are built here from plain text; nothing is added to the app's catalogue.
 */
import type { Line, Utterance } from '../../voice/line';
import { createDeviceSpeaker, createSilentSpeaker, type Speaker } from '../../voice/speaker';

/** Plain text as an utterance: one line per sentence. */
export function utteranceOf(text: string): Utterance {
  const sentences = text.match(/[^.?!]+[.?!]?/g) ?? [];
  return sentences
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s): Line => {
      const last = s.charAt(s.length - 1);
      const end = last === '?' || last === '!' ? last : '.';
      const body = /[.?!]$/.test(s) ? s.slice(0, -1) : s;
      return { pieces: [{ key: `prototype:${body}`, text: body }], end };
    });
}

export interface PrototypeVoice {
  /** Call inside the first tap (iOS allows speech only after one). */
  unlock(): void;
  /** Say a line now, cutting off the one before (nothing while the voice is off). */
  say(text: string): void;
  /** Say the last line again. */
  repeat(): void;
  /** Switch the voice on or off. */
  setOn(on: boolean): void;
}

export function createPrototypeVoice(on: boolean): PrototypeVoice {
  const device: Speaker = createDeviceSpeaker();
  const silent: Speaker = createSilentSpeaker();
  let speaker = on ? device : silent;
  let last = '';
  const speak = (text: string) => {
    last = text;
    if (text) void speaker.say(utteranceOf(text));
  };
  return {
    unlock: () => device.unlock(),
    say: speak,
    repeat: () => speak(last),
    setOn(value) {
      speaker.stop();
      speaker = value ? device : silent;
    },
  };
}
