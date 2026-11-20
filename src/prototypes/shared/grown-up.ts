/**
 * The grown-up bar: a small dark pill at the bottom, plainly not part of the game, folded to a "Grown-up" tab
 * until tapped. It sets a prototype's options (each change rewrites the address and restarts the list) and
 * shows the current settings and which question is showing. Only the grown-up sees a count, here.
 */
import { h } from '../../ui/dom';

export interface GrownUpOption {
  readonly value: string;
  readonly label: string;
}

export interface GrownUpSetting {
  readonly key: string;
  readonly label: string;
  readonly options: readonly GrownUpOption[];
  /** A short note beside the options, such as where a setting applies. */
  readonly note?: string;
}

export interface GrownUpBar {
  readonly el: HTMLElement;
  /** Mark the chosen value of each setting. */
  setValues(values: Readonly<Record<string, string>>): void;
  /** The status line: the current settings and "question n of 6". */
  setStatus(text: string): void;
}

export function createGrownUpBar(
  doc: Document,
  settings: readonly GrownUpSetting[],
  onChange: (key: string, value: string) => void,
): GrownUpBar {
  const tab = h(doc, 'button', { class: 'gu-tab', type: 'button', 'aria-expanded': 'false' }, 'Grown-up');
  const status = h(doc, 'p', { class: 'gu-status' });
  const buttons: { key: string; value: string; el: HTMLButtonElement }[] = [];
  const rows = settings.map((s) =>
    h(
      doc,
      'div',
      { class: 'gu-row' },
      h(doc, 'span', { class: 'gu-label' }, s.label),
      ...s.options.map((o) => {
        const b = h(doc, 'button', { class: 'gu-opt', type: 'button' }, o.label);
        b.addEventListener('click', () => onChange(s.key, o.value));
        buttons.push({ key: s.key, value: o.value, el: b });
        return b;
      }),
      s.note ? h(doc, 'span', { class: 'gu-note' }, s.note) : null,
    ),
  );
  const panel = h(doc, 'div', { class: 'gu-panel', hidden: true }, status, ...rows);
  const el = h(doc, 'div', { class: 'grown-up' }, panel, tab);
  tab.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    tab.setAttribute('aria-expanded', String(!panel.hidden));
    el.classList.toggle('open', !panel.hidden);
    tab.textContent = panel.hidden ? 'Grown-up' : 'Close';
  });
  return {
    el,
    setValues(values) {
      for (const b of buttons) b.el.classList.toggle('on', values[b.key] === b.value);
    },
    setStatus(text) {
      status.textContent = text;
    },
  };
}
