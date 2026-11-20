/**
 * Steady scale (throwaway prototype, issue 122): a balance that teaches the equal sign as "is the same as".
 * Two actions (make the pans the same; say whether they are the same), three steps (counters, numerals,
 * equations), three ranges. Fixed lists, nothing stored, nothing timed: the child moves on with Next.
 * After an answer that is not right the beam shows the truth, the covers lift and stay off, and the child
 * answers again, as many times as needed.
 */
import '../shared/prototype.css';
import './balance.css';
import { createGrownUpBar } from '../shared/grown-up';
import { createFlow, createPage, key } from '../shared/page';
import { currentQuery, writeQuery } from '../shared/query';
import { createPrototypeVoice } from '../shared/voice';
import { blankSide, filled, isSame, listFor, numberKeys, tilt, totals, type Question, type SideIndex } from './model';
import { createScale, type PanView, type ScaleView } from './scale';
import { BEAMS, VOICES, liveFromStart, readSettings, settingsQuery, type Settings } from './settings';
import { LET_GO, confirmation, judgeKeys, lookAgain, prompt } from './words';

type Phase = 'open' | 'missed' | 'done';

interface Play {
  readonly question: Question;
  /** The child's number (make, numerals and equations) or the count on the child's pan (make, counters). */
  fill: number | null;
  phase: Phase;
  /** The model is in view: covers off, values written. From the first answer on. */
  revealed: boolean;
  /** The beam is let go. */
  released: boolean;
}

const doc = document;
const mount = doc.getElementById('app')!;
let settings: Settings = readSettings(currentQuery());
const voice = createPrototypeVoice(settings.voice === 'on');
const page = createPage(doc, mount, voice);
const scale = createScale(doc, (side, index) => tapBox(side, index));
page.stage.append(scale.el);

let list: readonly Question[] = [];
let play: Play | null = null;

const flow = createFlow({
  page,
  voice,
  count: () => list.length,
  show: (i) => open(list[i]!),
  onIndex: (i, n) => bar.setStatus(`${settings.action} · ${settings.step} · range ${settings.range} · beam ${settings.beam} · voice ${settings.voice} · ${i < n ? `question ${i + 1} of ${n}` : 'all done'}`),
});

const bar = createGrownUpBar(
  doc,
  [
    { key: 'action', label: 'Action', options: [{ value: 'make', label: 'Make' }, { value: 'judge', label: 'Judge' }] },
    { key: 'step', label: 'Step', options: [{ value: 'counters', label: 'Counters' }, { value: 'numerals', label: 'Numerals' }, { value: 'equations', label: 'Equations' }] },
    { key: 'range', label: 'Range', options: [{ value: '5', label: '5' }, { value: '10', label: '10' }, { value: '20', label: '20' }] },
    { key: 'beam', label: 'Beam', options: BEAMS.map((b) => ({ value: b, label: b === 'held' ? 'Held' : 'Live' })), note: 'live: make, counters only' },
    { key: 'voice', label: 'Voice', options: VOICES.map((v) => ({ value: v, label: v === 'on' ? 'On' : 'Off' })) },
  ],
  (k, v) => {
    const query = new URLSearchParams({ ...settingsQuery(settings), [k]: v });
    settings = readSettings(query);
    writeQuery(settingsQuery(settings));
    voice.setOn(settings.voice === 'on');
    start();
  },
);
page.root.append(bar.el);

function start(): void {
  list = listFor(settings.action, settings.step, settings.range);
  bar.setValues(settingsQuery(settings));
  flow.restart();
}

function open(question: Question): void {
  const live = liveFromStart(settings);
  play = { question, fill: question.start ?? null, phase: 'open', revealed: false, released: live };
  draw(false);
  page.setLine(prompt(settings.action, settings.step, question));
  setKeys();
}

/** What the beam shows: held, or the truth of the pans as they are now. */
function beamOf(p: Play): ScaleView['beam'] {
  if (!p.released) return 'held';
  const [a, b] = totals(p.question, p.fill);
  return a === null || b === null ? 'held' : tilt(a, b);
}

function draw(animate = true): void {
  const p = play;
  if (!p) return;
  const { action, step, range } = settings;
  const child = action === 'make' ? blankSide(p.question) : null;
  const pans = ([0, 1] as const).map((i): PanView => {
    const side = p.question.sides[i];
    const parts = filled(side, p.fill);
    const [a, b] = totals(p.question, p.fill);
    const value = i === 0 ? a : b;
    return {
      parts,
      cards: step === 'numerals' ? parts : null,
      childCard: step === 'numerals' && child === i ? side.indexOf(null) : null,
      covered: step !== 'counters' && !p.revealed,
      value: step !== 'counters' && p.revealed ? value : null,
      ring: child === i && step !== 'equations',
      tappable: child === i && step === 'counters' && p.phase !== 'done',
    };
  }) as unknown as readonly [PanView, PanView];
  const blank = child === null ? null : { side: child, part: p.question.sides[child].indexOf(null) };
  scale.render({
    pans,
    minFrames: range === 20 ? 2 : 1,
    beam: beamOf(p),
    equation: step === 'equations' ? { sides: [filled(p.question.sides[0], p.fill), filled(p.question.sides[1], p.fill)], blank } : null,
  }, animate);
}

function setKeys(): void {
  const p = play;
  if (!p) return;
  if (p.phase === 'done') return flow.offerNext();
  const { action, step, range } = settings;
  if (action === 'judge') {
    const words = judgeKeys(step);
    return page.setKeys(key(doc, words.same, 'word', () => judge(true)), key(doc, words.notSame, 'word', () => judge(false)));
  }
  if (step === 'counters') {
    // Live, the beam already shows the truth: there is nothing to let go.
    return p.released ? page.setKeys() : page.setKeys(key(doc, LET_GO, 'go', letGo));
  }
  page.setKeys(...numberKeys(range).map((n) => key(doc, String(n), 'number', () => pick(n))));
}

/** Answered: right ends the question; not right shows the model and asks again. */
function answered(p: Play, right: boolean): void {
  p.revealed = true;
  p.released = true;
  const was = p.phase;
  p.phase = right ? 'done' : 'missed';
  draw();
  if (right) {
    page.setLine(confirmation(settings.step, p.question, p.fill));
    setKeys();
  } else {
    page.setLine(lookAgain(settings.action, settings.step, p.question));
    if (was === 'open') setKeys();
  }
}

function judge(saysSame: boolean): void {
  const p = play;
  if (!p || p.phase === 'done') return;
  answered(p, saysSame === isSame(p.question));
}

function pick(n: number): void {
  const p = play;
  if (!p || p.phase === 'done') return;
  p.fill = n;
  answered(p, isSame(p.question, n));
}

function letGo(): void {
  const p = play;
  if (!p || p.phase !== 'open') return;
  answered(p, isSame(p.question, p.fill));
}

/**
 * A tap on the child's pan: an empty box fills the frame up to and including it; a counter takes it and every
 * counter after it. One tap can place a group, and a child can still go one box at a time.
 */
function tapBox(_side: SideIndex, index: number): void {
  const p = play;
  if (!p || p.phase === 'done' || p.fill === null) return;
  p.fill = index < p.fill ? index : index + 1;
  if (p.released && isSame(p.question, p.fill)) return answered(p, true);
  draw();
}

list = listFor(settings.action, settings.step, settings.range);
bar.setValues(settingsQuery(settings));
writeQuery(settingsQuery(settings));
flow.begin();
