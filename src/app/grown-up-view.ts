/**
 * The grown-up screens' DOM: the menu, the grade panel and the delete panel (the progress screen is progress-view.ts).
 * The words come from grown-up.ts; app.ts puts these on a screen with its top bar.
 * Plain text and buttons; nothing is said and nothing moves but the hold bar.
 */
import { DEFAULTS, type Grade } from '../engine';
import { h } from '../ui/dom';
import { PARENT_STAGE_NAMES, gradeWord, type GradeChange } from './grown-up';
import { holdToConfirm, type HoldControl } from './hold-confirm';
import { fromMarkup } from './scene';

const svg = (viewBox: string, body: string, extra = '') =>
  `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;
const line = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

const ICON = {
  progress: svg('0 0 40 40', '<path d="M8 32V20M16 32V12M24 32V17M32 32V8"/>', `${line} stroke-width="3.5"`),
  grade: svg('0 0 40 40', '<path d="M6 30l14-20 14 20"/><path d="M13 30h14"/>', `${line} stroke-width="3.5"`),
  tryout: svg('0 0 40 40', '<path d="M13 9l18 11-18 11z"/>', `${line} stroke-width="3.5"`),
  pace: svg('0 0 40 40', '<path d="M9 10l10 10-10 10M21 10l10 10-10 10"/>', `${line} stroke-width="3.5"`),
  profile: svg('0 0 40 40', '<circle cx="20" cy="14" r="7"/><path d="M7 34c1-8 6-12 13-12s12 4 13 12"/>', `${line} stroke-width="3.5"`),
  chevron: svg('0 0 30 30', '<path d="M11 6l9 9-9 9"/>', `class="gu-chev" ${line} stroke-width="4"`),
  stays: svg('0 0 24 24', '<path d="M5 12.5l4.5 4.5L19 7.5"/>', `${line} stroke-width="3"`),
  changes: svg('0 0 24 24', '<path d="M5 12h13M13 6l6 6-6 6"/>', `${line} stroke-width="3"`),
};

export interface MenuActions {
  readonly onProgress: () => void;
  readonly onGrade: () => void;
  readonly onPace: () => void;
  readonly onTryOut: () => void;
  readonly onProfile: () => void;
}

/** The grown-up menu: Progress, Grade, Pace, Try a game, Profile. */
export function renderGrownUpMenu(doc: Document, nick: string, grade: Grade, faster: boolean, act: MenuActions): HTMLElement {
  const item = (go: string, icon: string, title: string, sub: string, onTap: () => void) => {
    const b = h(
      doc,
      'button',
      { class: 'gu-item', type: 'button', 'data-go': go },
      h(doc, 'span', { class: 'gu-ico' }, fromMarkup(doc, icon)),
      h(doc, 'span', { class: 'gu-item-text' }, h(doc, 'b', {}, title), h(doc, 'span', { class: 'gu-t' }, sub)),
      fromMarkup(doc, ICON.chevron),
    );
    b.addEventListener('click', onTap);
    return b;
  };
  return h(
    doc,
    'div',
    { class: 'gu-menu-panel' },
    h(doc, 'h1', {}, 'For grown-ups'),
    h(doc, 'p', { class: 'gu-sub' }, `${nick} · ${gradeWord(grade, true)}`),
    item('progress', ICON.progress, 'Progress', `How ${nick} is doing in each skill`, act.onProgress),
    item('grade', ICON.grade, 'Grade', `${nick} is in ${gradeWord(grade)}. Change it here.`, act.onGrade),
    item('pace', ICON.pace, 'Pace', `${faster ? 'Faster' : 'Usual'} pace. Change how fast new skills open.`, act.onPace),
    item('tryout', ICON.tryout, 'Try a game', 'Play any skill yourself. Nothing is saved.', act.onTryOut),
    item('profile', ICON.profile, 'Profile', `Change ${nick}’s nickname, or delete the profile`, act.onProfile),
    h(doc, 'p', { class: 'gu-foot' }, `Opened by holding the name tag. Nothing here is shown to ${nick}.`),
  );
}

export interface HoldPanel {
  readonly el: HTMLElement;
  readonly hold: HoldControl;
  /** The safe choice, focused when the panel opens. */
  readonly cancel: HTMLButtonElement;
}

/** The one place the panel uses an id: the held button's description. */
const HOLD_HELP_ID = 'gu-hold-help';

/** The usual or the faster pace. Each can be undone, so a tap is enough; the one in use is marked. */
export function renderPace(doc: Document, nick: string, faster: boolean, onPick: (faster: boolean) => void): HTMLElement {
  const choice = (value: boolean, title: string, text: string) => {
    const on = value === faster;
    const b = h(
      doc,
      'button',
      { class: 'gu-item gu-pace', type: 'button', 'data-pace': value ? 'faster' : 'usual', 'aria-pressed': String(on) },
      h(doc, 'span', { class: 'gu-ico' }, on ? fromMarkup(doc, ICON.stays) : null),
      h(doc, 'span', { class: 'gu-item-text' }, h(doc, 'b', {}, title), h(doc, 'span', { class: 'gu-t' }, text)),
    );
    b.addEventListener('click', () => onPick(value));
    return b;
  };
  return h(
    doc,
    'div',
    { class: 'gu-menu-panel gu-pace-panel' },
    h(doc, 'h1', {}, 'How fast should new skills open?'),
    choice(false, 'Usual pace', 'Every new skill starts with practice, one step at a time.'),
    choice(true, 'Faster pace', `A new skill starts with ${DEFAULTS.placementLength} quick questions, with no help. With ${DEFAULTS.placementPassCount} or more right, ${nick} skips to the later checks, and the next skills can open.`),
    h(
      doc,
      'p',
      { class: 'gu-pace-note' },
      `This changes how fast new skills open, not what counts as knowing them. ${nick} still has to pass ${DEFAULTS.checkOffsetsDays.length} later checks, and a missed check sends the skill back to practice. A “${PARENT_STAGE_NAMES.fast}” step is still practised.`,
    ),
    h(doc, 'p', { class: 'gu-pace-note' }, `Skills ${nick} has started carry on as they are.`),
  );
}

/** Which grade to move to, asked before the grade panel says what the move does. */
export function renderGradeChoice(doc: Document, nick: string, grade: Grade, to: readonly Grade[], onPick: (g: Grade) => void, onBack: () => void): HTMLElement {
  const pick = (g: Grade) => {
    const b = h(doc, 'button', { class: 'gu-wide gu-all', type: 'button', 'data-grade': g }, gradeWord(g, true));
    b.addEventListener('click', () => onPick(g));
    return b;
  };
  const back = h(doc, 'button', { class: 'gu-wide', type: 'button' }, `Stay in ${gradeWord(grade)}`);
  back.addEventListener('click', onBack);
  return h(
    doc,
    'div',
    { class: 'gu-menu-panel gu-grade-choice' },
    h(doc, 'h1', {}, `Which grade should ${nick} be in?`),
    h(doc, 'p', { class: 'gu-sub' }, `${nick} is in ${gradeWord(grade)}. You will see what changes before anything does.`),
    ...to.map(pick),
    back,
  );
}

/** The grade panel over the menu: what stays, what changes, Cancel (a tap) and the held "Yes". */
export function renderGradePanel(doc: Document, c: GradeChange, holdMs: number, onCancel: () => void, onConfirm: () => void): HoldPanel {
  const list = (cls: string, icon: string, title: string, items: readonly string[]) =>
    h(doc, 'section', { class: `gu-col ${cls}` }, h(doc, 'h3', {}, fromMarkup(doc, icon), title), h(doc, 'ul', {}, ...items.map((t) => h(doc, 'li', {}, t))));
  const body = [
    h(doc, 'div', { class: 'gu-cols' }, list('gu-stays', ICON.stays, 'Stays', c.stays), list('gu-changes', ICON.changes, 'Changes', c.changes)),
    c.after ? h(doc, 'p', { class: 'gu-after' }, c.after) : null,
  ];
  return holdPanel(doc, { ...c, body, danger: false }, holdMs, onCancel, onConfirm);
}

/** The warning before a profile is deleted. */
export function renderDeletePanel(doc: Document, nick: string, holdMs: number, onCancel: () => void, onConfirm: () => void): HoldPanel {
  const words = {
    title: `Delete ${nick}’s profile?`,
    lead: `${nick}’s progress, eggs, creatures and star pictures will be gone from this device for good. This cannot be undone. Other profiles stay as they are.`,
    confirm: `Yes, delete ${nick}`,
  };
  return holdPanel(doc, { ...words, body: [], danger: true }, holdMs, onCancel, onConfirm);
}

interface HoldPanelWords {
  readonly title: string;
  readonly lead: string;
  readonly confirm: string;
  readonly body: readonly (HTMLElement | null)[];
  readonly danger: boolean;
}

/** A modal dialog with Cancel (a tap) and a "Yes" that must be held. */
function holdPanel(doc: Document, c: HoldPanelWords, holdMs: number, onCancel: () => void, onConfirm: () => void): HoldPanel {
  const cancel = h(doc, 'button', { class: 'gu-btn gu-cancel', type: 'button' }, 'Cancel');
  cancel.addEventListener('click', onCancel);
  // The button's name stays "Yes, move up" while held; the changing words and the bar are for the eye only.
  const label = h(doc, 'span', { class: 'gu-hold-label', 'aria-hidden': 'true' }, c.confirm);
  const button = h(
    doc,
    'button',
    { class: `gu-hold${c.danger ? ' gu-danger' : ''}`, type: 'button', 'data-state': 'idle', style: '--p:0', 'aria-label': c.confirm, 'aria-describedby': HOLD_HELP_ID },
    h(doc, 'span', { class: 'gu-hold-bar', 'aria-hidden': 'true' }, h(doc, 'span', { class: 'gu-hold-fill' })),
    label,
  );
  const restCap = `Press and hold for ${holdMs / 1000} seconds`;
  const cap = h(doc, 'span', { class: 'gu-hold-cap', 'aria-hidden': 'true' }, restCap);
  const help = h(doc, 'span', { class: 'gu-sr', id: HOLD_HELP_ID }, restCap);
  const hold = holdToConfirm(button, {
    ms: holdMs,
    onProgress: (p) => button.style.setProperty('--p', String(Math.round(p * 1000) / 1000)),
    onState: (s) => {
      button.dataset.state = s;
      label.textContent = s === 'holding' ? 'Keep holding…' : s === 'done' ? 'Done' : c.confirm;
      cap.textContent = s === 'holding' ? 'Let go to stop. Nothing changes until the bar is full.' : restCap;
    },
    onDone: onConfirm,
  });
  const el = h(
    doc,
    'div',
    { class: 'gu-veil' },
    h(
      doc,
      'div',
      { class: 'gu-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': c.title },
      h(doc, 'h2', {}, c.title),
      h(doc, 'p', { class: 'gu-lead' }, c.lead),
      ...c.body,
      h(doc, 'div', { class: 'gu-actions' }, cancel, h(doc, 'div', { class: 'gu-hold-wrap' }, button, cap, help)),
    ),
  );
  // A modal dialog: Escape is Cancel, and Tab goes round its two buttons only.
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const order = [cancel, button];
      const at = order.indexOf(doc.activeElement as HTMLButtonElement);
      const next = at === -1 ? 0 : (at + (e.shiftKey ? order.length - 1 : 1)) % order.length;
      order[next]!.focus();
    }
  });
  return { el, hold, cancel };
}
