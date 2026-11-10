/**
 * Screens and navigation: picker -> hub -> session (with its play break) -> rest card.
 *
 * All maths decisions come from the engine; this file only wires the screens.
 * Nothing leaves the device: no network calls, no analytics.
 */
import {
  createKeyValueAdapter,
  type ChildState,
  type Fact,
  type GameId,
  type KeyValueStorage,
  type ProfileId,
  type Rng,
} from '../engine';
import { BUILT_GAMES, gameModule } from '../games/registry';
import { applyEvents, createCollectionStore, type Collection } from '../rewards';
import type { RunnerEvent } from '../session';
import { findCreature, type Art, type Creature } from '../theme';
import { h } from '../ui/dom';
import { LINES, nickname, themed, type Line, type OffScreenKind, type SpeakResult, type Speaker, type Utterance } from '../voice';
import { hubGames } from './hub';
import { advancePlay, beginPlay, type Play, type Planner } from './play';
import { APP_PROFILES, appProfile, rosterFor, type AppProfile } from './profiles';
import { CELEBRATION_MS, HATCH_MS, MOVE_ON_MS, SHOW_ANSWER_MS, pickOffScreen } from './rest';
import { openCollection, openProfile, saveQuietly } from './store';

export interface AppDeps {
  readonly doc: Document;
  readonly root: HTMLElement;
  /** Looked up lazily, so blocked storage only fails when used. */
  readonly storage: () => KeyValueStorage;
  readonly speaker: Speaker;
  readonly now: () => number;
  readonly rng: Rng;
  /** Tests only: plan sessions some other way than the engine's planSession. */
  readonly plan?: Planner;
}

interface Current {
  readonly profile: AppProfile;
  child: ChildState;
  readonly canSave: boolean;
  collection: Collection;
  readonly collectionCanSave: boolean;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function createApp(deps: AppDeps): void {
  const { doc, root, speaker, now, rng } = deps;
  const adapter = createKeyValueAdapter(deps.storage);
  const collections = createCollectionStore(deps.storage);
  let token = 0; // bumped on every screen change, so async steps of the old screen stop
  let current: Current | null = null;
  let onVisible: (() => void) | null = null;
  let unlocked = false;

  const say = (u: Utterance) => speaker.say(u);
  const button = (cls: string, label: string, content: string | Element, onTap: () => void) => {
    const b = h(doc, 'button', { class: cls, type: 'button', 'aria-label': label }, content);
    b.addEventListener('click', onTap);
    return b;
  };
  const repeatButton = (what: () => Utterance | null, onResult?: (r: SpeakResult) => void) =>
    button('icon-btn repeat', 'Say it again', '🔊', () => {
      const u = what();
      if (u) void say(u).then((r) => onResult?.(r));
    });
  // A new screen's first line cuts off the old screen's speech; nothing else stops it.
  const screen = (cls: string, ...children: (Element | null)[]) => {
    token++;
    onVisible = null;
    root.replaceChildren(h(doc, 'section', { class: `screen ${cls}` }, ...children));
    return token;
  };
  const art = (a: Art, cls = 'art') =>
    h(doc, 'div', { class: cls, style: `background:${a.tint}`, 'aria-hidden': 'true' }, h(doc, 'span', { class: 'glyph' }, a.glyph), a.badge ? h(doc, 'span', { class: 'badge' }, a.badge) : null);

  // iOS allows speech only after a touch: unlock on the first one, whichever event it arrives as.
  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    speaker.unlock();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click']) doc.addEventListener(type, unlock, { capture: true });
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) return speaker.stop();
    speaker.resume();
    onVisible?.();
  });

  // ---------- Who's playing?

  function showPicker() {
    current = null;
    speaker.stop();
    const cards = APP_PROFILES.map((p) => {
      const face = h(doc, 'span', { class: 'face' }, p.theme.avatar);
      const card = button(`card ${p.id}`, p.nickname, face, () => pickProfile(p.id));
      card.append(h(doc, 'span', { class: 'nick' }, p.nickname));
      card.style.background = p.theme.profileColour;
      return card;
    });
    screen(
      'picker',
      h(doc, 'div', { class: 'topbar' }, h(doc, 'span', { class: 'spacer' }), repeatButton(() => [LINES.whoIsPlaying()])),
      h(doc, 'h1', {}, "Who's playing?"),
      h(doc, 'div', { class: 'cards' }, ...cards),
    );
  }

  function pickProfile(id: ProfileId) {
    const profile = appProfile(id);
    const hello = LINES.hello(nickname(profile.id, profile.nickname));
    const opened = openProfile(id, adapter, now());
    if (opened.kind === 'newer-version') return showAskGrownUp(profile, hello);
    const col = openCollection(id, collections);
    current = { profile, child: opened.state, canSave: opened.canSave, collection: col.collection, collectionCanSave: col.canSave };
    showHub(hello);
  }

  function showAskGrownUp(profile: AppProfile, hello: Line) {
    const line = LINES.askAGrownUp();
    screen(
      'grown-up',
      h(doc, 'div', { class: 'topbar' }, button('icon-btn', 'Back', '⬅️', showPicker), h(doc, 'span', { class: 'who' }, profile.theme.avatar), h(doc, 'span', { class: 'spacer' }), repeatButton(() => line)),
      h(doc, 'div', { class: 'big-art', 'aria-hidden': 'true' }, '🧑‍🏫'),
    );
    void say([hello, ...line]);
  }

  // ---------- Hub

  /** Every arrival at the hub says its prompt; arriving from the picker greets the child first. */
  function showHub(greeting?: Line) {
    const cur = current;
    if (!cur) return showPicker();
    const { games, highlighted } = hubGames(cur.child, now(), BUILT_GAMES);
    const tiles = games.map((id) => {
      const mod = gameModule(id)!;
      const t = button(`tile${id === highlighted ? ' highlighted' : ''}`, 'Play', mod.tile(doc), () => startGame(id));
      t.dataset.game = id;
      return t;
    });
    screen(
      'hub',
      h(
        doc,
        'div',
        { class: 'topbar' },
        button('icon-btn', 'Who is playing', '⬅️', showPicker),
        h(doc, 'span', { class: 'who', style: `color:${cur.profile.theme.profileColour}` }, cur.profile.theme.avatar),
        h(doc, 'span', { class: 'spacer' }),
        repeatButton(() => [LINES.pickAGame()]),
      ),
      h(doc, 'div', { class: 'tiles' }, ...tiles),
    );
    void say(greeting ? [greeting, LINES.pickAGame()] : [LINES.pickAGame()]);
  }

  // ---------- A session

  function startGame(game: GameId) {
    const cur = current;
    const mod = gameModule(game);
    if (!cur || !mod) return showHub();
    const theme = cur.profile.theme;
    const playDeps = {
      save: (s: ChildState) => {
        if (cur.canSave) adapter.save(s);
      },
    };
    let play: Play = beginPlay(cur.child, game, now(), rng, playDeps, deps.plan);
    let lastKey = '';
    const main = h(doc, 'div', { class: 'main' });
    const promptNow = (): Utterance | null =>
      play.runner.phase.kind === 'playBreak' ? LINES.playTime(themed(theme.id, 'creatures', theme.creaturesWord)) : mod.prompt(play.runner);
    const my = screen(
      'session',
      h(
        doc,
        'div',
        { class: 'topbar' },
        button('icon-btn', 'Back to the games', '🏠', () => showHub()),
        h(doc, 'span', { class: 'who' }, theme.avatar),
        h(doc, 'span', { class: 'spacer' }),
        repeatButton(promptNow, (r) => heardOrNot(r)),
      ),
      main,
    );
    const live = () => my === token;
    const still = (key: string) => live() && lastKey === key;
    // The voice gate: only a genuine failure mutes the question; a line we cut off ourselves says nothing.
    const heardOrNot = (r: SpeakResult) => {
      const phase = play.runner.phase.kind;
      if (phase !== 'ready' && phase !== 'answer') return;
      if (r.outcome === 'unheard') dispatch({ type: 'speechFailed' });
      if (r.outcome === 'heard') dispatch({ type: 'speechHeard' });
    };

    const dispatch = (e: RunnerEvent) => {
      if (!live()) return;
      play = advancePlay(play, e, now(), playDeps);
      cur.child = play.child;
      update();
    };

    const renderBreak = () => {
      const floaters = theme.playBreak.floaters.map((glyph, i) => {
        const f = button(`floater pos-${i % 6}`, 'Tap', glyph, () => {
          if (f.dataset.pop) return;
          f.dataset.pop = '1';
          f.textContent = theme.playBreak.pop;
          setTimeout(() => {
            f.textContent = glyph;
            delete f.dataset.pop;
          }, 350);
        });
        return f;
      });
      const go = button('big-btn continue', 'Keep playing', '▶', () => {
        void say([LINES.backToGame()]).then(() => dispatch({ type: 'next', now: now() }));
      });
      main.replaceChildren(h(doc, 'div', { class: 'play-break' }, ...floaters, go));
    };

    const update = () => {
      if (!live()) return;
      if (play.finished) return showRest(play);
      const phase = play.runner.phase;
      if (phase.kind === 'playBreak') {
        if (!main.querySelector('.play-break')) renderBreak();
      } else {
        const index = play.runner.index;
        const critters = theme.celebration.critters;
        main.replaceChildren(mod.render(doc, play.runner, { critter: critters[index % critters.length] ?? theme.avatar }));
      }
      const key = `${play.runner.index}:${JSON.stringify(phase)}`;
      if (key !== lastKey) {
        lastKey = key;
        void runEffects(key);
      }
    };

    const runEffects = async (key: string) => {
      const runner = play.runner;
      const phase = runner.phase;
      const prompt = promptNow();
      const next = () => {
        if (still(key)) dispatch({ type: 'next', now: now() });
      };
      switch (phase.kind) {
        case 'ready': {
          const r: SpeakResult = prompt ? await say(prompt) : { outcome: 'heard' };
          if (!still(key)) return;
          heardOrNot(r);
          dispatch({ type: 'show' });
          return;
        }
        case 'flash': {
          // The display time comes only from the engine (QuestionSpec.flashMs).
          const ms = runner.step?.type === 'question' ? runner.step.question.flashMs : null;
          if (ms === null) return;
          setTimeout(() => {
            if (still(key)) dispatch({ type: 'flashEnded', now: now() });
          }, ms);
          return;
        }
        case 'answer': {
          if (!prompt) return;
          const r = await say(prompt);
          if (still(key)) heardOrNot(r);
          return;
        }
        case 'showAnswer':
          if (prompt) await say(prompt);
          await sleep(SHOW_ANSWER_MS);
          return next();
        case 'celebrate':
          await Promise.all([prompt ? say(prompt) : null, sleep(CELEBRATION_MS)]);
          return next();
        case 'moveOn':
          if (prompt) await say(prompt);
          await sleep(MOVE_ON_MS);
          return next();
        case 'playBreak':
          if (prompt) void say(prompt);
          return;
        case 'finished':
          return;
      }
    };

    main.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('.num-btn');
      if (b?.dataset.value !== undefined) dispatch({ type: 'tap', value: Number(b.dataset.value), now: now() });
    });
    // Back from the background: a flash may not have been seen, so present it again.
    onVisible = () => {
      if (!live()) return;
      dispatch({ type: 'interrupted' });
      lastKey = '';
      update();
    };
    update();
  }

  // ---------- Rest card

  async function showRest(play: Play) {
    const cur = current;
    if (!cur) return showPicker();
    const theme = cur.profile.theme;
    const { collection, earned } = applyEvents(cur.collection, play.events, rosterFor(theme));
    cur.collection = collection;
    if (cur.collectionCanSave) saveQuietly(() => collections.save(collection));
    const hatchling = earned.hatchlings[0] ? findCreature(theme, earned.hatchlings[0].creatureId) : undefined;
    const masters = earned.mastery.map((m) => findCreature(theme, m.creatureId)).filter((c): c is Creature => c !== undefined);
    const off = pickOffScreen(play.runner.plan, rng);
    const offLine = LINES.offScreen(off.kind, off.fact);

    const egg = art(theme.egg, 'art egg wobble');
    const name = h(doc, 'div', { class: 'name' });
    const friends = h(doc, 'div', { class: 'friends' });
    const offRow = h(doc, 'div', { class: 'offscreen hidden' }, repeatButton(() => offLine), h(doc, 'span', { class: 'off-art', 'aria-hidden': 'true' }, offScreenArt(off.kind, off.fact)));
    const actions = h(
      doc,
      'div',
      { class: 'rest-actions hidden' },
      button('icon-btn', 'Back to the games', '🏠', () => showHub()),
      button('big-btn', 'Keep going', '▶', () => startGame(play.game)),
    );
    const my = screen('rest', h(doc, 'div', { class: 'hatch' }, egg, name), friends, offRow, actions);
    const live = () => my === token;

    await Promise.all([say(LINES.eggHatching()), sleep(HATCH_MS)]);
    if (!live()) return;
    if (hatchling) {
      egg.replaceWith(art(hatchling.art, 'art hatched'));
      name.textContent = hatchling.name;
      const word = theme.flavourWords[collection.hatchlings.length % Math.max(1, theme.flavourWords.length)];
      await say([...(word ? [LINES.flavour(themed(theme.id, word.id, word.text))] : []), LINES.meet(themed(theme.id, hatchling.id, hatchling.name))]);
      if (!live()) return;
    }
    // A mastery creature arrives here, between sessions, never during a question.
    for (const m of masters) {
      friends.append(h(doc, 'div', { class: 'friend' }, art(m.art, 'art mastery'), h(doc, 'div', { class: 'name' }, m.name)));
      await say([LINES.specialFriend(themed(theme.id, m.id, m.name))]);
      if (!live()) return;
    }
    offRow.classList.remove('hidden');
    actions.classList.remove('hidden');
    void say(offLine);
  }

  showPicker();
}

function offScreenArt(kind: OffScreenKind, fact: Fact): string {
  const icon = kind === 'fingers' ? '🖐️' : kind === 'cubes' ? '🧊' : '🗣️';
  if (fact.kind === 'teen') return `${icon} 10 + ${fact.ones}`;
  if (fact.kind === 'see') return `${icon} ${fact.count} → ${fact.target}`;
  return icon;
}
