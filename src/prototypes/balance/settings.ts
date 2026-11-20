/**
 * Steady scale's settings, kept in the page's address (step, action, range, beam, voice) so a reload or a
 * shared link opens the same screen. Pure: no DOM.
 */
import { choice, type Choices } from '../shared/query';
import { ACTIONS, RANGES, STEPS, type Action, type Range, type Step } from './model';

export type Beam = 'held' | 'live';
export type VoiceSetting = 'on' | 'off';

export interface Settings {
  readonly action: Action;
  readonly step: Step;
  readonly range: Range;
  readonly beam: Beam;
  readonly voice: VoiceSetting;
}

export const BEAMS: readonly Beam[] = ['held', 'live'];
export const VOICES: readonly VoiceSetting[] = ['on', 'off'];

export function readSettings(query: Choices): Settings {
  return {
    action: choice(query, 'action', ACTIONS, 'make'),
    step: choice(query, 'step', STEPS, 'counters'),
    range: choice(query, 'range', RANGES, 10),
    beam: choice(query, 'beam', BEAMS, 'held'),
    voice: choice(query, 'voice', VOICES, 'on'),
  };
}

export function settingsQuery(s: Settings): Record<string, string> {
  return { action: s.action, step: s.step, range: String(s.range), beam: s.beam, voice: s.voice };
}

/** The beam is live from the start only at the make counters step, and only when the grown-up chose it. */
export function liveFromStart(s: Settings): boolean {
  return s.beam === 'live' && s.action === 'make' && s.step === 'counters';
}
