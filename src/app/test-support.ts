/**
 * Test support for whole-app tests (happy-dom, fake timers). Not used by the app.
 *
 * The fake speech engine sits behind the real device speaker, so cancelling
 * behaves as in a browser: a line cut off by `cancel()` gets an error event.
 */
import {
  buildQuestion,
  createChildState,
  createMemoryStorage,
  getSkill,
  recordAnswer,
  serialize,
  type ChildState,
  type GameId,
  type KeyValueStorage,
  type PlanStep,
  type QuestionSpec,
  type SessionPlan,
  type SkillId,
} from '../engine';
import { createDeviceSpeaker, utteranceText, type SpeakResult, type Speaker, type SpeechLike, type UtteranceLike } from '../voice';
import { SETTLED, masteryCreatureAwarded, placementPassed, questionStep, stagesAt } from '../test-support';
import { ROSTER_KEY } from './roster';
import { createApp } from './app';
import type { ActName, Flight, FlightEnd, FlightHooks, FlightPart, FlightRun, LoadFlight, SkyName } from '../flight/api';

export interface SpokenLine {
  readonly text: string;
  /** How it ended: played to the end, cut off by cancel(), or still speaking. */
  outcome: 'ended' | 'cancelled' | 'speaking';
}

/** A speech engine that starts each line at once and ends it after `lineMs`. */
export function fakeSpeech(lineMs = 300) {
  const log: SpokenLine[] = [];
  let active: { u: UtteranceLike; line: SpokenLine; timer: ReturnType<typeof setTimeout> } | null = null;
  let failing = false;
  const synth: SpeechLike = {
    get speaking() {
      return active !== null;
    },
    pending: false,
    paused: false,
    speak(u) {
      const line: SpokenLine = { text: u.text, outcome: 'speaking' };
      log.push(line);
      if (u.text === '') return; // the unlock line
      if (failing) {
        line.outcome = 'cancelled';
        setTimeout(() => u.onerror?.(), 0);
        return;
      }
      const timer = setTimeout(() => {
        line.outcome = 'ended';
        active = null;
        u.onend?.();
      }, lineMs);
      active = { u, line, timer };
      u.onstart?.();
    },
    cancel() {
      if (!active) return;
      const { u, line, timer } = active;
      clearTimeout(timer);
      line.outcome = 'cancelled';
      active = null;
      u.onerror?.();
    },
    resume() {},
    getVoices: () => [],
  };
  const make = (text: string): UtteranceLike => ({ text, lang: '', rate: 1, pitch: 1, voice: null, onstart: null, onend: null, onerror: null });
  return {
    log,
    speaker: createDeviceSpeaker({ synth, makeUtterance: make }),
    texts: () => log.map((l) => l.text).filter((t) => t !== ''),
    /** From now on every line errors, as on a device whose speech is broken. */
    setFailing: (on: boolean) => void (failing = on),
  };
}

/**
 * A speech engine whose lines are audible but never fire `onstart` or `onend`, as iPad Safari is
 * reported to do: `speaking` is true for `lineMs` (or until cancelled), and nothing else tells.
 * `startsSpeaking: false` makes one that never speaks at all (speech blocked or never unlocked).
 */
export function quietSpeech(lineMs = 300, startsSpeaking = true) {
  const log: SpokenLine[] = [];
  let active: { line: SpokenLine; timer: ReturnType<typeof setTimeout> } | null = null;
  const synth: SpeechLike = {
    get speaking() {
      return active !== null;
    },
    pending: false,
    paused: false,
    speak(u) {
      const line: SpokenLine = { text: u.text, outcome: 'speaking' };
      log.push(line);
      if (u.text === '' || !startsSpeaking) return;
      const timer = setTimeout(() => {
        line.outcome = 'ended';
        active = null;
      }, lineMs);
      active = { line, timer };
    },
    cancel() {
      if (!active) return;
      clearTimeout(active.timer);
      active.line.outcome = 'cancelled';
      active = null;
    },
    resume() {},
    getVoices: () => [],
  };
  const make = (text: string): UtteranceLike => ({ text, lang: '', rate: 1, pitch: 1, voice: null, onstart: null, onend: null, onerror: null });
  return { log, speaker: createDeviceSpeaker({ synth, makeUtterance: make }), texts: () => log.map((l) => l.text).filter((t) => t !== '') };
}

export type Planner = (child: ChildState, now: number) => SessionPlan;

/** A planner with the engine's own signature, for a test that wraps the real planSession. */
export type GamePlanner = (child: ChildState, game: GameId, now: number, rng: () => number) => SessionPlan;

/**
 * Mounts the app. `flight`: how it loads the flight; by default none (null), so a test plays the play break and
 * rest card of a device that cannot draw it. A test of the flight passes `fakeFlight().load`.
 */
/** The record of a device that has Rex and Sparkle and nothing else. */
export const KEEPS_BOTH = JSON.stringify({ version: 1, next: 1, made: [], kept: true, deleted: [], names: {} });

export function mountApp(options: { newDevice?: boolean; storage?: KeyValueStorage; lineMs?: number; plan?: Planner; planner?: GamePlanner; speaker?: Speaker; reducedMotion?: boolean; games?: readonly GameId[]; flight?: LoadFlight | null | undefined } = {}) {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.querySelector<HTMLElement>('#app')!;
  const storage = options.storage ?? createMemoryStorage();
  // A device that had Rex and Sparkle before, whether or not a test saves anything for them.
  if (!options.newDevice && storage.getItem(ROSTER_KEY) === null) storage.setItem(ROSTER_KEY, KEEPS_BOTH);
  const speech = fakeSpeech(options.lineMs);
  createApp({
    doc: document,
    root,
    storage: () => storage,
    speaker: options.speaker ?? speech.speaker,
    now: () => Date.now(),
    rng: Math.random,
    reducedMotion: () => options.reducedMotion ?? false,
    ...(options.plan ? { plan: (child: ChildState, _game: string, now: number) => options.plan!(child, now) } : {}),
    ...(options.planner ? { plan: options.planner } : {}),
    ...(options.games ? { games: options.games } : {}),
    // A test that passes `flight: undefined` gets the app's own default loader.
    ...('flight' in options ? (options.flight === undefined ? {} : { flight: options.flight }) : { flight: null }),
  });
  return { root, storage, speech };
}

export function click(el: Element | null | undefined): void {
  if (!el) throw new Error('nothing to click');
  (el as HTMLElement).click();
}

export function setHidden(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}

/** The pad buttons on screen, by value. */
export function padButton(root: HTMLElement, value: number): HTMLElement | null {
  return root.querySelector<HTMLElement>(`.num-btn[data-value="${value}"]`);
}

/**
 * The whole page as markup, every element, attribute and piece of text, with only the copy number
 * `fromMarkup` adds to the theme art's ids taken out: it counts the copies drawn in this document
 * so far, so two runs in one test differ there and nowhere else that a question decides.
 */
export function pageMarkup(root: HTMLElement): string {
  return root.outerHTML.replace(/(\bid="[^"]+?)-\d+"/g, '$1"').replace(/(url\(#[^)]+?)-\d+\)/g, '$1)');
}

export function countersVisible(root: HTMLElement): boolean {
  return root.querySelector('[data-counters]')?.getAttribute('visibility') === 'visible';
}

// ---- Questions and plans

export function seeQuestion(over: Partial<QuestionSpec> & { count: number; target?: number }): QuestionSpec {
  const { count, target = 5, ...rest } = over;
  return {
    skill: 'k-see-to-5',
    stage: 'counters',
    itemKey: `see:${count}/${target}`,
    fact: { kind: 'see', count, target },
    frame: target === 5 ? 'five-frame' : 'ten-frame',
    showCounters: true,
    flashMs: 3000,
    equation: 'none',
    expected: [count, target - count],
    needsHearing: false,
    ...rest,
  };
}

export function blankQuestion(count: number): QuestionSpec {
  return seeQuestion({ count, stage: 'blank', showCounters: false, flashMs: null, expected: [5 - count], needsHearing: true });
}

/** A number bond question: `total` is `part` and how many? Defaults to the counters stage of the skill the total belongs to. */
export function bondQuestion(over: Partial<QuestionSpec> & { total: number; part: number }): QuestionSpec {
  const { total, part, ...rest } = over;
  return {
    skill: total <= 5 ? 'k-split-to-5' : 'k-split-to-10',
    stage: 'counters',
    itemKey: `bond:${total}=${part}+?`,
    fact: { kind: 'bond', total, part },
    frame: total <= 5 ? 'five-frame' : 'ten-frame',
    showCounters: true,
    flashMs: null,
    equation: 'none',
    expected: [total - part],
    needsHearing: false,
    ...rest,
  };
}

/** a + b across 10, as the engine builds it, at a stage. */
export function addQuestion(a: number, b: number, stage: QuestionSpec['stage'] = 'counters'): QuestionSpec {
  return buildQuestion({ skill: 'g1-add-across-10', stage, fact: { kind: 'add', a, b }, flashMs: 3000 });
}

/** Whether the split picture's part is on screen (`[data-group="part"]`). */
export function splitVisible(root: HTMLElement): boolean {
  return root.querySelector('[data-group="part"]')?.getAttribute('visibility') === 'visible';
}

export { questionStep };

export function planOf(...steps: PlanStep[]): SessionPlan {
  return { game: 'flash-frame', steps };
}

// ---- Saved states

export function passCounters(state: ChildState, skill: SkillId, now: number): ChildState {
  let s = state;
  for (let i = 0; i < 10; i++) {
    s = recordAnswer(s, { skill, stage: 'counters', itemKey: 'x', firstTryCorrect: true, kind: 'practice', muted: false, responseMs: 1 }, now).state;
  }
  return s;
}

/**
 * Rex part-way through kindergarten: every skill's counters stage through its gate,
 * except "split numbers 6 to 10", which is open but never tried.
 */
export function rexMidway(now: number): ChildState {
  let s = createChildState('rex');
  for (const skill of ['k-see-to-5', 'k-see-6-to-10', 'k-join-to-5', 'k-more-to-10', 'k-split-to-5', 'k-join-to-10', 'k-teens'] as SkillId[]) {
    s = passCounters(s, skill, now);
  }
  return s;
}

/** Sparkle with adding across 10 open at the counters stage, so Make-ten mover is unlocked. */
export function sparkleWithMakeTen(): string {
  return serialize(sparkleWithMakeTenState());
}
/** The same Sparkle, as a skill model. */
export const sparkleWithMakeTenState = (): ChildState => stagesAt(createChildState('sparkle'), 'g1-add-across-10', { kind: 'open' }, 0, ['counters']);

/**
 * Sparkle with every skill of the other two games mastered (placements passed),
 * and adding across 10 open at the counters stage: the planner suggests Make-ten mover.
 */
export function sparkleReadyForMakeTen(now: number): string {
  let s = sparkleWithMakeTenState();
  for (const id of Object.keys(s.skills) as SkillId[]) {
    if (getSkill(id).game === 'make-ten-mover') continue;
    if (id.startsWith('k-')) s = placementPassed(s, id, now, [true, true, true, true, true]);
    s = stagesAt(s, id, SETTLED, now);
  }
  return serialize(s);
}

/** Rex with every stage of k-see-to-5 mastered except the speed stage, whose third check is due today. */
export function rexOneCheckFromMastery(now: number): string {
  return serialize(oneCheckFromMastery(now));
}
function oneCheckFromMastery(now: number): ChildState {
  const mastered = stagesAt(createChildState('rex'), 'k-see-to-5', { kind: 'mastered', daysAgo: 2, gateDaysAgo: 9 }, now, ['counters', 'blank', 'numerals', 'missing']);
  return stagesAt(mastered, 'k-see-to-5', { kind: 'checking', gateDaysAgo: 7, checksPassed: 2, lastCheckDaysAgo: 3, flashIndex: 4 }, now, ['fast']);
}

/** The same Rex just after that check: k-see-to-5 mastered today, its mastery creature awarded. */
export function rexJustMastered(now: number): string {
  const mastered = stagesAt(oneCheckFromMastery(now), 'k-see-to-5', { kind: 'mastered', daysAgo: 0 }, now, ['fast']);
  return serialize(masteryCreatureAwarded(mastered, 'k-see-to-5'));
}

/** Six fast-stage check questions on k-see-to-5. */
export function fastChecks(): PlanStep[] {
  return [1, 2, 3, 4, 2, 3].map((count) => questionStep(seeQuestion({ count, stage: 'fast', flashMs: 500 }), 'check'));
}

/**
 * How a speaker treats a line in flight when the page is hidden (stop() does nothing):
 * - `unheard-at-hide`: the line ends "unheard" at once, while the page is hidden;
 * - `unheard-at-end`: it is marked unheard but its result arrives only when it
 *   would have ended, which may be after the page is visible again;
 * - `heard-anyway`: it carries on and ends "heard", even while the page is hidden.
 */
export type HidingMode = 'unheard-at-hide' | 'unheard-at-end' | 'heard-anyway';

/** A speaker like some devices, where hiding the page does not cancel a line. Lines end after `lineMs`. */
export function hidingSpeaker(lineMs = 300, mode: HidingMode = 'unheard-at-hide') {
  const said: { text: string; outcome: SpeakResult['outcome'] | 'speaking' }[] = [];
  let unlocks = 0;
  const speaker: Speaker = {
    available: true,
    say(u) {
      const line = { text: utteranceText(u), outcome: 'speaking' as SpeakResult['outcome'] | 'speaking' };
      said.push(line);
      return new Promise((resolve) => {
        let missed = false;
        const end = (outcome: SpeakResult['outcome']) => {
          if (line.outcome !== 'speaking') return;
          line.outcome = outcome;
          document.removeEventListener('visibilitychange', onHide);
          resolve({ outcome });
        };
        const onHide = () => {
          if (!document.hidden || mode === 'heard-anyway') return;
          if (mode === 'unheard-at-hide') end('unheard');
          else missed = true;
        };
        document.addEventListener('visibilitychange', onHide);
        setTimeout(() => end(missed ? 'unheard' : 'heard'), lineMs);
      });
    },
    stop() {},
    unlock() {
      unlocks++;
    },
    resume() {},
    hasStarted: () => said.length > 0,
  };
  return { speaker, said, unlocks: () => unlocks };
}

/** One part a fake flight was asked to play: the test ends it, and reads whether it was paused or stopped. */
export interface FakeRun extends FlightRun {
  readonly part: FlightPart;
  readonly act: ActName;
  readonly sky: SkyName;
  /** The course it was asked to fly (sky-rule.ts, courseFor). */
  readonly course: number;
  readonly host: HTMLElement;
  readonly hooks: FlightHooks | undefined;
  state: 'playing' | 'paused' | 'stopped';
  /** How many times it was paused. */
  pauses: number;
  /** End the part as the flight would, by itself or failing. */
  end(how?: FlightEnd): void;
}

/** A flight that draws nothing (happy-dom has no WebGL): it records each part asked for, and ends when told. */
export function fakeFlight(options: { failsToDraw?: boolean } = {}) {
  const runs: FakeRun[] = [];
  let loads = 0;
  const flight: Flight = {
    play(host, part, { act, sky, course }, hooks) {
      if (options.failsToDraw) throw new Error('no drawing context');
      let finish!: (e: FlightEnd) => void;
      const ended = new Promise<FlightEnd>((resolve) => (finish = resolve));
      host.append(Object.assign(document.createElement('canvas'), { className: 'fake-flight' }));
      const run: FakeRun = {
        part,
        act,
        sky,
        course,
        host,
        hooks,
        state: 'playing',
        pauses: 0,
        ended,
        pause() {
          if (run.state === 'playing') [run.state, run.pauses] = ['paused', run.pauses + 1];
        },
        resume() {
          if (run.state === 'paused') run.state = 'playing';
        },
        stop() {
          run.state = 'stopped';
        },
        end(how = 'ended') {
          if (run.state !== 'stopped') finish(how);
        },
      };
      runs.push(run);
      return run;
    },
  };
  return {
    runs,
    loads: () => loads,
    load: () => {
      loads++;
      return Promise.resolve(flight);
    },
  };
}
