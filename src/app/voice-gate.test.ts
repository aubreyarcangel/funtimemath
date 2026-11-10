import { describe, expect, it } from 'vitest';
import { voiceGateEvent, type Hearing } from './voice-gate';

const now = (over: Partial<Hearing> = {}): Hearing => ({ index: 2, phase: 'answer', promptText: 'How many?', heardIndex: null, ...over });
const spokenFor = { index: 2, text: 'How many?' };

describe('voice gate: what a speech result means for the question', () => {
  it('a heard prompt clears muted; an unheard one mutes', () => {
    expect(voiceGateEvent('heard', spokenFor, now())).toBe('speechHeard');
    expect(voiceGateEvent('unheard', spokenFor, now())).toBe('speechFailed');
  });

  it('a line we cancelled ourselves means nothing', () => {
    expect(voiceGateEvent('cancelled', spokenFor, now())).toBeNull();
  });

  it('a result for another question, or another prompt, is ignored', () => {
    expect(voiceGateEvent('unheard', spokenFor, now({ index: 3 }))).toBeNull();
    expect(voiceGateEvent('heard', spokenFor, now({ index: 3 }))).toBeNull();
    expect(voiceGateEvent('unheard', spokenFor, now({ promptText: 'How many more make 5?' }))).toBeNull();
  });

  it('only counts while the question is being asked', () => {
    for (const phase of ['flash', 'celebrate', 'showAnswer', 'moveOn', 'playBreak'] as const) {
      expect(voiceGateEvent('unheard', spokenFor, now({ phase }))).toBeNull();
    }
    expect(voiceGateEvent('unheard', spokenFor, now({ phase: 'ready' }))).toBe('speechFailed');
  });

  it('heard once is heard: a later failure for the same question does not mute it', () => {
    expect(voiceGateEvent('unheard', spokenFor, now({ heardIndex: 2 }))).toBeNull();
    expect(voiceGateEvent('unheard', spokenFor, now({ heardIndex: 1 }))).toBe('speechFailed');
  });
});
