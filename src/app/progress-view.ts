/**
 * The progress screen's DOM: the summary, the list of skills, one skill, and "How this works".
 * The words come from progress.ts; app.ts puts each on a screen of its own with the top bar.
 */
import { h } from '../ui/dom';
import { PROGRESS_GUIDE, STANDINGS, STANDING_WORDS, type ProgressView, type SkillLine, type Standing, type StepLine } from './progress';
import { fromMarkup } from './scene';

export type SkillFilter = Standing | 'all';

const svg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const tick = '<path d="M6.5 12.5l3.8 3.8 7.2-8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>';

/** A standing's icon. Its shape carries the meaning as well as its colour: a tick, a tick in a square outline, a clock, a half circle, a dashed ring. */
export function standingIcon(s: Standing): string {
  switch (s) {
    case 'knows':
      return svg(`<circle cx="12" cy="12" r="11" fill="currentColor"/>${tick}`);
    case 'marked':
      return svg('<rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M6.5 12.5l3.8 3.8 7.2-8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>');
    case 'checking':
      return svg('<circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M12 6v6.5l4 2.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
    case 'learning':
      return svg('<circle cx="12" cy="12" r="10" fill="#fff" stroke="currentColor" stroke-width="2.4"/><path d="M12 2a10 10 0 0 0 0 20z" fill="currentColor"/>');
    case 'not-started':
      return svg('<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3.2 3"/>');
  }
}

const STEP_STANDING: Readonly<Record<StepLine['mark'], Standing>> = { done: 'knows', marked: 'marked', checking: 'checking', practice: 'learning', locked: 'not-started' };

const icon = (doc: Document, s: Standing) => h(doc, 'span', { class: 'gu-standing-icon', 'data-standing': s, 'aria-hidden': 'true' }, fromMarkup(doc, standingIcon(s)));
const chip = (doc: Document, s: Standing) => h(doc, 'span', { class: 'gu-standing', 'data-standing': s }, fromMarkup(doc, standingIcon(s)), STANDING_WORDS[s].name);

function tap(doc: Document, cls: string, attrs: Record<string, string>, onTap: () => void, ...children: (Element | string | null)[]): HTMLElement {
  const b = h(doc, 'button', { class: cls, type: 'button', ...attrs }, ...children);
  b.addEventListener('click', onTap);
  return b;
}
const panel = (doc: Document, cls: string, ...children: (Element | null)[]) => h(doc, 'div', { class: `gu-progress-panel ${cls}` }, ...children);

export interface SummaryActions {
  readonly onList: (filter: SkillFilter) => void;
  readonly onSkill: (line: SkillLine) => void;
  readonly onGuide: () => void;
}

/** What a grown-up reads first: how many skills are known, a count for each standing, what to look at and what is next. */
export function renderProgress(doc: Document, view: ProgressView, act: SummaryActions): HTMLElement {
  const rows = view.groups.flatMap((g) => g.rows);
  const lineOf = (id: string) => rows.find((r) => r.skill === id)!;
  const bar = h(doc, 'div', { class: 'gu-bar', 'aria-hidden': 'true' }, ...view.tallies.map((t) => h(doc, 'span', { 'data-standing': t.standing, style: `flex-grow:${t.count}` })));
  const look = view.look;
  const next = view.next;
  return panel(
    doc,
    'gu-summary',
    h(
      doc,
      'section',
      { class: 'gu-card gu-counts' },
      h(doc, 'h1', {}, view.headline),
      view.banner ? h(doc, 'div', { class: 'gu-banner' }, icon(doc, 'knows'), h(doc, 'p', {}, h(doc, 'b', {}, view.banner.title), ' ', h(doc, 'span', {}, view.banner.sub))) : null,
      view.note ? h(doc, 'p', { class: 'gu-note' }, view.note) : null,
      bar,
      ...view.tallies.map((t) =>
        tap(
          doc,
          'gu-tally',
          { 'data-standing': t.standing },
          () => act.onList(t.standing),
          icon(doc, t.standing),
          h(doc, 'span', { class: 'gu-tally-text' }, h(doc, 'b', {}, STANDING_WORDS[t.standing].name), ' ', h(doc, 'span', { class: 'gu-muted' }, STANDING_WORDS[t.standing].short)),
          ' ',
          h(doc, 'span', { class: 'gu-count' }, String(t.count)),
        ),
      ),
    ),
    h(
      doc,
      'div',
      { class: 'gu-side' },
      look
        ? tap(doc, 'gu-card gu-look', { 'data-skill': look.skill }, () => act.onSkill(lineOf(look.skill)), h(doc, 'span', { class: 'gu-kicker' }, 'Worth a look'), ' ', h(doc, 'b', {}, look.name), ' ', h(doc, 'span', {}, look.text))
        : null,
      view.bringBack
        ? tap(
            doc,
            'gu-card gu-look gu-suggest',
            { 'data-skill': view.bringBack.skill },
            () => act.onSkill(lineOf(view.bringBack!.skill)),
            h(doc, 'span', { class: 'gu-kicker' }, 'Bring this back?'),
            ' ',
            h(doc, 'b', {}, view.bringBack.name),
            ' ',
            h(doc, 'span', {}, view.bringBack.text),
          )
        : null,
      next
        ? tap(
            doc,
            'gu-card gu-coming',
            { 'data-skill': next.skill },
            () => act.onSkill(lineOf(next.skill)),
            h(doc, 'span', { class: 'gu-kicker' }, 'Coming next'),
            ' ',
            h(doc, 'b', {}, next.name),
            ' ',
            h(doc, 'span', { class: 'gu-muted' }, `For example: ${next.example}`),
            ' ',
            h(doc, 'span', {}, next.text),
          )
        : null,
      tap(doc, 'gu-wide gu-all', {}, () => act.onList('all'), `See all ${rows.length} skills`),
      tap(doc, 'gu-wide gu-how', {}, act.onGuide, 'How this works'),
    ),
  );
}

/** Every skill, or those of one standing. */
export function renderSkillList(doc: Document, view: ProgressView, filter: SkillFilter, onFilter: (f: SkillFilter) => void, onSkill: (line: SkillLine) => void): HTMLElement {
  const present = STANDINGS.filter((s) => view.tallies.some((t) => t.standing === s));
  const pick = (f: SkillFilter, name: string) => tap(doc, 'gu-pick', { 'aria-pressed': String(f === filter), 'data-filter': f }, () => onFilter(f), name);
  const row = (r: SkillLine) =>
    tap(
      doc,
      'gu-row',
      { 'data-skill': r.skill },
      () => onSkill(r),
      h(doc, 'span', { class: 'gu-row-text' }, h(doc, 'b', { class: 'gu-name' }, r.name), ' ', h(doc, 'span', { class: 'gu-eg gu-muted' }, r.example)),
      ' ',
      h(doc, 'span', { class: 'gu-row-standing' }, chip(doc, r.standing), ' ', r.steps ? h(doc, 'span', { class: 'gu-steps gu-muted' }, r.steps) : null),
    );
  return panel(
    doc,
    'gu-list',
    h(doc, 'div', { class: 'gu-picks', role: 'group', 'aria-label': 'Which skills to show' }, pick('all', 'All'), ...present.map((s) => pick(s, STANDING_WORDS[s].name))),
    ...view.groups.flatMap((g) => {
      const rows = g.rows.filter((r) => filter === 'all' || r.standing === filter);
      return rows.length > 0 ? [h(doc, 'section', { class: 'gu-card gu-group' }, h(doc, 'h2', {}, g.heading), ...rows.map(row))] : [];
    }),
  );
}

export interface SkillActions {
  readonly onMark: () => void;
  readonly onBringBack: () => void;
}

/** The grown-up's say on a skill, with what it does. It can be undone, so a tap is enough. */
function skillAction(doc: Document, r: SkillLine, nick: string, act: SkillActions): Element[] {
  const about = (text: string) => h(doc, 'p', { class: 'gu-muted' }, text);
  switch (r.action) {
    case 'mark':
      return [
        tap(doc, 'gu-wide gu-how gu-mark-known', {}, act.onMark, `${nick} already knows this`),
        about('The app stops asking it, and the skills that build on it can open. You can bring it back at any time.'),
      ];
    case 'back':
      return [
        tap(doc, 'gu-wide gu-all gu-bring-back', {}, act.onBringBack, 'Bring this back'),
        about(`${nick} practises it from where it was left. Skills that are open already stay open.`),
      ];
    case 'only':
      return [about(`This is the only skill ${nick} has left to play, so it cannot be marked as known.`)];
    case null:
      return [];
  }
}

/** One skill: what is left and the grown-up's say on it, then every step with what is done in it. */
export function renderSkill(doc: Document, r: SkillLine, nick: string, act: SkillActions): HTMLElement {
  return panel(
    doc,
    'gu-skill',
    h(
      doc,
      'section',
      { class: 'gu-card' },
      h(doc, 'h1', {}, r.name),
      h(doc, 'p', { class: 'gu-muted' }, `For example: ${r.example}`),
      h(doc, 'p', {}, chip(doc, r.standing)),
      h(doc, 'p', { class: 'gu-left' }, r.left),
      h(doc, 'p', { class: 'gu-muted' }, `Played in ${r.game}`),
      ...skillAction(doc, r, nick, act),
    ),
    h(
      doc,
      'section',
      { class: 'gu-card' },
      h(doc, 'h2', {}, 'The steps in this skill'),
      h(
        doc,
        'ol',
        { class: 'gu-stages' },
        ...r.stages.map((t) =>
          h(
            doc,
            'li',
            { 'data-stage': t.stage, 'data-mark': t.mark },
            icon(doc, STEP_STANDING[t.mark]),
            h(doc, 'div', {}, h(doc, 'b', {}, t.name), h(doc, 'p', { class: 'gu-muted' }, t.what), h(doc, 'p', { class: 'gu-stage-state' }, t.state)),
          ),
        ),
      ),
    ),
  );
}

/** What the standings mean and how a skill comes to be known. */
export function renderGuide(doc: Document): HTMLElement {
  return panel(
    doc,
    'gu-guide',
    h(
      doc,
      'section',
      { class: 'gu-card' },
      h(doc, 'h1', {}, 'How this works'),
      h(
        doc,
        'ul',
        { class: 'gu-stages' },
        ...[...STANDINGS].reverse().map((s) => h(doc, 'li', { 'data-standing': s }, icon(doc, s), h(doc, 'div', {}, h(doc, 'b', {}, STANDING_WORDS[s].name), h(doc, 'p', {}, STANDING_WORDS[s].long)))),
      ),
      ...PROGRESS_GUIDE.flatMap((g) => [h(doc, 'h2', {}, g.heading), h(doc, 'p', {}, g.text)]),
    ),
  );
}
