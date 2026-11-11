/**
 * The voice gate in the app: what one speech result means for the question
 * being asked. Pure, so the rule is tested on its own.
 */
import type { Phase } from '../session';
import type { SpeakResult } from '../voice';

/** The question and prompt a line was spoken for. */
export interface SpokenFor {
  readonly index: number;
  readonly text: string;
}

/** Where the session is when the result arrives. */
export interface Hearing {
  readonly index: number;
  readonly phase: Phase['kind'];
  /** The current prompt's text, or null. */
  readonly promptText: string | null;
  /** The question whose prompt was last heard, if any. */
  readonly heardIndex: number | null;
}

/**
 * The runner event a speech result calls for, or null.
 * - A line the app cancelled itself says nothing.
 * - A result for another question or another prompt than the current one is ignored.
 * - It counts only while the question is being asked (ready or answer).
 * - Heard once is heard: a later failure for the same question does not mute it.
 */
export function voiceGateEvent(
  outcome: SpeakResult['outcome'],
  spokenFor: SpokenFor,
  now: Hearing,
): 'speechHeard' | 'speechFailed' | null {
  if (outcome === 'cancelled') return null;
  if (spokenFor.index !== now.index || spokenFor.text !== now.promptText) return null;
  if (now.phase !== 'ready' && now.phase !== 'answer') return null;
  if (outcome === 'heard') return 'speechHeard';
  return now.heardIndex === now.index ? null : 'speechFailed';
}
