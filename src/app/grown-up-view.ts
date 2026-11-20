/**
 * The grown-up screens' DOM: the menu, the progress list and the grade panel.
 * The words come from grown-up.ts; app.ts puts these on a screen with its top bar.
 * Plain text and buttons; nothing is said and nothing moves but the hold bar.
 */
import type { Grade, SkillRating } from '../engine';
import { h } from '../ui/dom';
import { QUICK_QUESTIONS_WAITING, gradeWord, type GradeChange, type ProgressRow, type ProgressView } from './grown-up';
import { holdToConfirm, type HoldControl } from './hold-confirm';
import { fromMarkup } from './scene';

const svg = (viewBox: string, body: string, extra = '') =>
  `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;
const line = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

const ICON = {
  progress: svg('0 0 40 40', '<path d="M8 32V20M16 32V12M24 32V17M32 32V8"/>', `${line} stroke-width="3.5"`),
  grade: svg('0 0 40 40', '<path d="M6 30l14-20 14 20"/><path d="M13 30h14"/>', `${line} stroke-width="3.5"`),
  tryout: svg('0 0 40 40', '<path d="M13 9l18 11-18 11z"/>', `${line} stroke-width="3.5"`),
  chevron: svg('0 0 30 30', '<path d="M11 6l9 9-9 9"/>', `class="gu-chev" ${line} stroke-width="4"`),
  stays: svg('0 0 24 24', '<path d="M5 12.5l4.5 4.5L19 7.5"/>', `${line} stroke-width="3"`),
  changes: svg('0 0 24 24', '<path d="M5 12h13M13 6l6 6-6 6"/>', `${line} stroke-width="3"`),
};

/** A rating's icon: its shape carries the meaning as well as its colour (filled with a tick, half, dashed). */
export function ratingIcon(r: SkillRating): string {
  if (r === 'solid')
    return svg('0 0 24 24', '<circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M6.5 12.5l3.8 3.8 7.2-8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>');
  if (r === 'shaky')
    return svg('0 0 24 24', '<circle cx="12" cy="12" r="10" fill="#fff" stroke="currentColor" stroke-width="2.4"/><path d="M12 2a10 10 0 0 0 0 20z" fill="currentColor"/>');
  return svg('0 0 24 24', '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3.2 3"/>');
}

export interface MenuActions {
  readonly onProgress: () => void;
  readonly onGrade: () => void;
  readonly onTryOut: () => void;
}

/** The grown-up menu: Progress, Grade, Try a game. */
export function renderGrownUpMenu(doc: Document, nick: string, grade: Grade, act: MenuActions): HTMLElement {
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
    item('tryout', ICON.tryout, 'Try a game', 'Play any skill yourself. Nothing is saved.', act.onTryOut),
    h(doc, 'p', { class: 'gu-foot' }, `Opened by holding the name tag. Nothing here is shown to ${nick}.`),
  );
}

function progressRow(doc: Document, r: ProgressRow): HTMLElement {
  const w = r.workingOn;
  const working = w.stage
    ? [h(doc, 'span', {}, w.stage), h(doc, 'span', { class: 'gu-muted' }, ` · ${w.how}`)]
    : [h(doc, 'span', { class: w.how === QUICK_QUESTIONS_WAITING ? '' : 'gu-muted' }, w.how)];
  const next = r.nextCheck.text
    ? [h(doc, r.nextCheck.due ? 'strong' : 'span', { class: r.nextCheck.due ? 'gu-due' : '' }, r.nextCheck.text)]
    : [h(doc, 'span', { class: 'gu-muted', 'aria-hidden': 'true' }, '—'), h(doc, 'span', { class: 'gu-sr' }, ' none waiting')];
  const rating = h(doc, 'span', { class: 'gu-rating', 'data-rating': r.rating }, fromMarkup(doc, ratingIcon(r.rating)), r.ratingWord);
  return h(
    doc,
    'tr',
    { class: 'gu-row', 'data-skill': r.skill },
    h(doc, 'td', { class: 'gu-skill' }, h(doc, 'span', { class: 'gu-name' }, r.name), ' ', h(doc, 'span', { class: 'gu-eg' }, r.example)),
    h(doc, 'td', { class: 'gu-standing' }, rating),
    h(doc, 'td', { class: 'gu-working' }, h(doc, 'span', { class: 'gu-lbl', 'aria-hidden': 'true' }, 'Working on: '), h(doc, 'span', { class: 'gu-val' }, ...working)),
    h(doc, 'td', { class: 'gu-next' }, h(doc, 'span', { class: 'gu-lbl', 'aria-hidden': 'true' }, 'Next check: '), h(doc, 'span', { class: 'gu-val' }, ...next)),
  );
}

/** The progress list: one row per skill, the grade-complete banner on top when it applies. */
export function renderProgress(doc: Document, view: ProgressView): HTMLElement {
  const head = h(
    doc,
    'thead',
    {},
    h(doc, 'tr', {}, ...['Skill', 'Standing', 'Working on', 'Next check'].map((t, i) => h(doc, 'th', { scope: 'col', class: `gu-col-${i}` }, t))),
  );
  const body = h(doc, 'tbody', {});
  for (const g of view.groups) {
    if (g.heading) body.append(h(doc, 'tr', { class: 'gu-group' }, h(doc, 'th', { colspan: 4, scope: 'colgroup' }, g.heading)));
    for (const r of g.rows) body.append(progressRow(doc, r));
  }
  return h(
    doc,
    'div',
    { class: 'gu-sheet gu-progress-panel' },
    view.banner
      ? h(doc, 'div', { class: 'gu-banner' }, fromMarkup(doc, ratingIcon('solid')), h(doc, 'p', {}, h(doc, 'b', {}, view.banner.title), ' ', h(doc, 'span', {}, view.banner.sub)))
      : null,
    view.note ? h(doc, 'p', { class: 'gu-note' }, view.note) : null,
    h(doc, 'table', { class: 'gu-table' }, head, body),
  );
}

export interface GradePanel {
  readonly el: HTMLElement;
  readonly hold: HoldControl;
  /** The safe choice, focused when the panel opens. */
  readonly cancel: HTMLButtonElement;
}

/** The one place the panel uses an id: the held button's description. */
const HOLD_HELP_ID = 'gu-hold-help';

/** The grade panel over the menu: what stays, what changes, Cancel (a tap) and the held "Yes". */
export function renderGradePanel(doc: Document, c: GradeChange, holdMs: number, onCancel: () => void, onConfirm: () => void): GradePanel {
  const list = (cls: string, icon: string, title: string, items: readonly string[]) =>
    h(doc, 'section', { class: `gu-col ${cls}` }, h(doc, 'h3', {}, fromMarkup(doc, icon), title), h(doc, 'ul', {}, ...items.map((t) => h(doc, 'li', {}, t))));
  const cancel = h(doc, 'button', { class: 'gu-btn gu-cancel', type: 'button' }, 'Cancel');
  cancel.addEventListener('click', onCancel);
  // The button's name stays "Yes, move up" while held; the changing words and the bar are for the eye only.
  const label = h(doc, 'span', { class: 'gu-hold-label', 'aria-hidden': 'true' }, c.confirm);
  const button = h(
    doc,
    'button',
    { class: 'gu-hold', type: 'button', 'data-state': 'idle', style: '--p:0', 'aria-label': c.confirm, 'aria-describedby': HOLD_HELP_ID },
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
      h(doc, 'div', { class: 'gu-cols' }, list('gu-stays', ICON.stays, 'Stays', c.stays), list('gu-changes', ICON.changes, 'Changes', c.changes)),
      c.after ? h(doc, 'p', { class: 'gu-after' }, c.after) : null,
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
