/**
 * Many ways (throwaway prototype, issue 122): the child matches one number shown in different forms, as
 * cards on a table. Two actions (pick the card that is the same as the gold-edged one; find the three pairs
 * on a board of six), two steps (counters in the question, or symbols only), two ranges. Fixed lists,
 * nothing stored, nothing timed: the child moves on with Next.
 *
 * After a card that is not the same, the cards tapped show their number as counters on ten frames beneath
 * them, keep them, and the child tries again, as many times as needed.
 */
import '../shared/prototype.css';
import './same-number.css';
import { h } from '../../ui/dom';
import { createGrownUpBar } from '../shared/grown-up';
import { createFlow, createPage } from '../shared/page';
import { currentQuery, writeQuery } from '../shared/query';
import { createPrototypeVoice } from '../shared/voice';
import { CARD_W, cardHeight, renderCard } from './cards';
import { PROMPT, confirmation, isSame, lookAgain, pairFound, pairsList, pickList, readSettings, settingsQuery, type Card, type PickQuestion, type Board, type Settings } from './model';

interface PickPlay {
  readonly kind: 'pick';
  readonly question: PickQuestion;
  /** Choices tapped so far (they show their counters). */
  readonly tapped: Set<number>;
  /** The choice that is the same, once found. */
  found: number | null;
}

interface PairsPlay {
  readonly kind: 'pairs';
  readonly board: Board;
  /** Cards that show their counters (after a pair that was not the same). */
  readonly shown: Set<number>;
  /** Card position to the pair number it was found in (0, 1, 2: its tint). */
  readonly matched: Map<number, number>;
  selected: number | null;
}

type Play = PickPlay | PairsPlay;

const doc = document;
const mount = doc.getElementById('app')!;
let settings: Settings = readSettings(currentQuery());
const voice = createPrototypeVoice(settings.voice === 'on');
const page = createPage(doc, mount, voice);
const table = h(doc, 'div', { class: 'table' });
page.stage.append(table);

let play: Play | null = null;

const count = () => (settings.action === 'pick' ? pickList(settings.step, settings.range).length : pairsList(settings.step, settings.range).length);

const flow = createFlow({
  page,
  voice,
  count,
  show: (i) => open(i),
  onIndex: (i, n) => {
    const what = settings.action === 'pick' ? 'question' : 'board';
    bar.setStatus(`${settings.action} · ${settings.step} · range ${settings.range} · totals ${settings.totals} · voice ${settings.voice} · ${i < n ? `${what} ${i + 1} of ${n}` : 'all done'}`);
  },
});

const bar = createGrownUpBar(
  doc,
  [
    { key: 'action', label: 'Action', options: [{ value: 'pick', label: 'Pick' }, { value: 'pairs', label: 'Pairs' }] },
    { key: 'step', label: 'Step', options: [{ value: 'counters', label: 'Counters' }, { value: 'symbols', label: 'Symbols' }] },
    { key: 'range', label: 'Range', options: [{ value: '10', label: '10' }, { value: '20', label: '20' }] },
    { key: 'totals', label: 'Totals', options: [{ value: 'hidden', label: 'Hidden' }, { value: 'shown', label: 'Shown' }], note: 'bond and equation totals' },
    { key: 'voice', label: 'Voice', options: [{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }] },
  ],
  (k, v) => {
    settings = readSettings(new URLSearchParams({ ...settingsQuery(settings), [k]: v }));
    writeQuery(settingsQuery(settings));
    voice.setOn(settings.voice === 'on');
    bar.setValues(settingsQuery(settings));
    flow.restart();
  },
);
page.root.append(bar.el);

function open(i: number): void {
  const { action, step, range } = settings;
  play =
    action === 'pick'
      ? { kind: 'pick', question: pickList(step, range)[i]!, tapped: new Set(), found: null }
      : { kind: 'pairs', board: pairsList(step, range)[i]!, shown: new Set(), matched: new Map(), selected: null };
  page.setKeys();
  page.setLine(PROMPT[action]);
  draw();
}

// ---------- Drawing

interface Slot {
  readonly card: Card;
  readonly shown: boolean;
  readonly written: boolean;
  readonly classes: readonly string[];
  readonly onTap: (() => void) | null;
}

function cardButton(slot: Slot, tall: boolean): HTMLElement {
  const b = h(doc, 'button', { class: ['mw-card', ...slot.classes].join(' '), type: 'button', disabled: slot.onTap === null });
  b.append(renderCard(doc, { card: slot.card, range: settings.range, totals: settings.totals, shown: slot.shown, written: slot.written, tall }));
  if (slot.onTap) b.addEventListener('click', slot.onTap);
  return b;
}

function draw(): void {
  const p = play;
  if (!p) return;
  let slots: Slot[];
  if (p.kind === 'pick') {
    const answered = p.tapped.size > 0;
    const top: Slot = { card: p.question.top, shown: answered, written: p.found !== null, classes: ['this-one', ...(p.found !== null ? ['tint-0'] : [])], onTap: null };
    slots = [
      top,
      ...p.question.choices.map(
        (card, i): Slot => ({
          card,
          shown: p.tapped.has(i),
          written: p.found === i,
          classes: p.found === i ? ['tint-0'] : [],
          onTap: p.found === null ? () => tapChoice(i) : null,
        }),
      ),
    ];
  } else {
    slots = p.board.cards.map((card, i): Slot => {
      const pair = p.matched.get(i);
      const classes = pair !== undefined ? [`tint-${pair}`] : p.selected === i ? ['lifted'] : [];
      return { card, shown: p.shown.has(i), written: pair !== undefined, classes, onTap: pair === undefined ? () => tapPair(i) : null };
    });
  }
  const tall = slots.some((s) => s.shown);
  table.className = `table ${p.kind}`;
  table.dataset['tall'] = String(tall);
  const els = slots.map((s) => cardButton(s, tall));
  if (p.kind === 'pick') {
    table.replaceChildren(h(doc, 'div', { class: 'row top' }, els[0]!), h(doc, 'div', { class: 'row choices' }, ...els.slice(1)));
  } else {
    table.replaceChildren(...els);
  }
  fit();
}

/**
 * Size the cards to the panel: all the same size, as large as the panel allows. Pick: one card above a row
 * of three, or (on a tall screen, where it draws them larger) above two rows of two and one. Pairs: three
 * across and two down, or two across and three down, whichever draws them larger.
 */
function fit(): void {
  const p = play;
  if (!p) return;
  const style = getComputedStyle(page.stage);
  const W = page.stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const H = page.stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  const aspect = cardHeight(settings.range, table.dataset['tall'] === 'true') / CARD_W;
  const gap = Math.max(10, Math.min(24, W * 0.02));
  const lift = 10;
  const widthFor = (cols: number, rows: number, extra: number) => Math.min((W - (cols - 1) * gap - 2 * lift) / cols, (H - (rows - 1) * gap - extra - 2 * lift) / rows / aspect);
  let cols = 3;
  let w: number;
  if (p.kind === 'pick') {
    const row = widthFor(3, 2, gap);
    const two = widthFor(2, 3, gap);
    cols = two > row ? 2 : 3;
    w = Math.max(row, two);
  } else {
    const wide = widthFor(3, 2, 0);
    const tallW = widthFor(2, 3, 0);
    cols = tallW > wide ? 2 : 3;
    w = Math.max(wide, tallW);
  }
  table.style.setProperty('--card-w', `${Math.floor(w)}px`);
  table.style.setProperty('--card-h', `${Math.floor(w * aspect)}px`);
  table.style.setProperty('--gap', `${Math.round(gap)}px`);
  table.style.setProperty('--cols', String(cols));
}

new ResizeObserver(fit).observe(page.stage);

// ---------- Answers

function tapChoice(i: number): void {
  const p = play;
  if (!p || p.kind !== 'pick' || p.found !== null) return;
  p.tapped.add(i);
  const choice = p.question.choices[i]!;
  if (isSame(p.question.top, choice)) {
    p.found = i;
    draw();
    page.setLine(confirmation(p.question.top, choice));
    flow.offerNext();
  } else {
    draw();
    page.setLine(lookAgain('pick'));
  }
}

function tapPair(i: number): void {
  const p = play;
  if (!p || p.kind !== 'pairs' || p.matched.has(i)) return;
  if (p.selected === null || p.selected === i) {
    p.selected = p.selected === i ? null : i;
    draw();
    return;
  }
  const j = p.selected;
  p.selected = null;
  const [a, b] = [p.board.cards[j]!, p.board.cards[i]!];
  if (isSame(a, b)) {
    const pair = p.matched.size / 2;
    p.matched.set(j, pair).set(i, pair);
    draw();
    const done = p.matched.size === p.board.cards.length;
    page.setLine(pairFound(a, b, done));
    if (done) flow.offerNext();
  } else {
    p.shown.add(j).add(i);
    draw();
    page.setLine(lookAgain('pairs'));
  }
}

bar.setValues(settingsQuery(settings));
writeQuery(settingsQuery(settings));
flow.begin();
