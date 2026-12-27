/**
 * The grown-ups' profile screens: making one, and changing the nickname of one or deleting it.
 * Plain text, a text box and buttons; nothing is said. app.ts puts these on a screen with its top bar.
 */
import type { Grade } from '../engine';
import { h } from '../ui/dom';
import { gradeWord } from './grown-up';
import { NICKNAME_MAX, WORLD_IDS, cleanNickname, type WorldId } from './roster';
import { WORLDS } from './profiles';

export interface NewProfile {
  readonly nickname: string;
  readonly grade: Grade;
  readonly world: WorldId;
}

export const NOT_SAVED = 'This device did not let the app save that. Nothing was changed.';

/** What is wrong with a nickname, or null. `taken`: the other profiles' nicknames. */
export function nicknameProblem(text: string, taken: readonly string[]): string | null {
  const nick = cleanNickname(text);
  if (!nick) return 'Type a nickname first.';
  const same = taken.find((t) => t.toLowerCase() === nick.toLowerCase());
  return same ? `There is already a profile called ${same}. Pick another nickname.` : null;
}

function nicknameField(doc: Document, value: string) {
  const input = h(doc, 'input', {
    class: 'gu-input',
    id: 'gu-nickname',
    type: 'text',
    maxlength: String(NICKNAME_MAX),
    autocomplete: 'off',
    autocapitalize: 'words',
    autocorrect: 'off',
    spellcheck: 'false',
    enterkeyhint: 'done',
    'aria-describedby': 'gu-nickname-help',
  }) as HTMLInputElement;
  input.value = value;
  const field = h(
    doc,
    'div',
    { class: 'gu-field' },
    h(doc, 'label', { for: 'gu-nickname' }, 'Nickname'),
    h(doc, 'p', { class: 'gu-muted', id: 'gu-nickname-help' }, `Please don’t use a real name. Up to ${NICKNAME_MAX} letters.`),
    input,
  );
  return { input, field };
}

/** One choice of a few: buttons, the chosen one pressed. */
function choice<T extends string>(doc: Document, title: string, id: string, options: readonly { readonly value: T; readonly name: string; readonly art?: Element }[]) {
  let chosen: T | null = null;
  const buttons = options.map((o) => {
    const b = h(doc, 'button', { class: `gu-pick${o.art ? ' gu-world' : ''}`, type: 'button', 'aria-pressed': 'false', 'data-value': o.value }, o.art ?? null, h(doc, 'span', {}, o.name));
    b.addEventListener('click', () => {
      chosen = o.value;
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === b));
    });
    return b;
  });
  const field = h(doc, 'div', { class: 'gu-field', role: 'group', 'aria-labelledby': id }, h(doc, 'span', { class: 'gu-label', id }, title), h(doc, 'div', { class: 'gu-picks' }, ...buttons));
  return { field, value: () => chosen };
}

const problemLine = (doc: Document) => h(doc, 'p', { class: 'gu-problem', role: 'alert' });

/** Making a profile. `onMake` returns what went wrong, or null once it is made. `art` draws a world's window. */
export function renderNewProfile(doc: Document, first: boolean, taken: readonly string[], art: (w: WorldId) => Element, onMake: (p: NewProfile) => string | null): HTMLElement {
  const nick = nicknameField(doc, '');
  const grade = choice<Grade>(doc, 'Starting grade', 'gu-grade-label', (['K', '1'] as const).map((g) => ({ value: g, name: gradeWord(g, true) })));
  const world = choice<WorldId>(doc, 'World', 'gu-world-label', WORLD_IDS.map((w) => ({ value: w, name: WORLDS[w].name, art: art(w) })));
  const problem = problemLine(doc);
  const form = h(
    doc,
    'form',
    { class: 'gu-card', novalidate: '' },
    h(doc, 'h1', {}, first ? 'Who is going to play?' : 'Add a profile'),
    h(doc, 'p', {}, first ? 'Make a profile for your child. You can add more later.' : 'Each profile has its own progress and its own creatures.'),
    nick.field,
    grade.field,
    h(doc, 'p', { class: 'gu-muted' }, 'Grade 1 starts on grade 1 work and skips the kindergarten skills. You can change the grade later.'),
    world.field,
    problem,
    h(doc, 'button', { class: 'gu-wide gu-all', type: 'submit' }, 'Make this profile'),
    h(doc, 'p', { class: 'gu-muted' }, 'Everything stays on this device. To see progress or change a profile later, press and hold the name tag on the games screen for 3 seconds.'),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const g = grade.value();
    const w = world.value();
    const wrong = nicknameProblem(nick.input.value, taken) ?? (g === null ? 'Pick a starting grade.' : w === null ? 'Pick a world.' : null);
    problem.textContent = wrong ?? onMake({ nickname: cleanNickname(nick.input.value), grade: g!, world: w! }) ?? '';
  });
  return h(doc, 'div', { class: 'gu-progress-panel gu-form' }, form);
}

/** A profile's nickname, and the way to delete it. `onRename` returns what went wrong, or null. */
export function renderProfileSettings(doc: Document, nickname: string, taken: readonly string[], onRename: (nick: string) => string | null, onDelete: () => void): HTMLElement {
  const nick = nicknameField(doc, nickname);
  const problem = problemLine(doc);
  const form = h(doc, 'form', { class: 'gu-card', novalidate: '' }, h(doc, 'h1', {}, 'Change the nickname'), nick.field, problem, h(doc, 'button', { class: 'gu-wide gu-all', type: 'submit' }, 'Save nickname'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    problem.textContent = nicknameProblem(nick.input.value, taken) ?? onRename(cleanNickname(nick.input.value)) ?? '';
  });
  const del = h(doc, 'button', { class: 'gu-wide gu-delete', type: 'button' }, `Delete ${nickname}’s profile`);
  del.addEventListener('click', onDelete);
  return h(
    doc,
    'div',
    { class: 'gu-progress-panel gu-form' },
    form,
    h(doc, 'section', { class: 'gu-card' }, h(doc, 'h2', {}, 'Delete this profile'), h(doc, 'p', {}, `This removes ${nickname}’s progress and creatures from this device for good.`), del),
  );
}
