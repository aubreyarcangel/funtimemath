/**
 * Screens and navigation: picker -> hub -> session (with its play break) -> rest card.
 *
 * All maths decisions come from the engine; this file only wires the screens.
 * Nothing leaves the device: no network calls, no analytics.
 */
import {
  createKeyValueAdapter,
  dayNumber,
  type ChildState,
  type EngineEvent,
  type Fact,
  type GameId,
  type KeyValueStorage,
  type ProfileId,
  type Rng,
  type SkillId,
} from '../engine';
import { BUILT_GAMES, gameModule } from '../games/registry';
import {
  applyEvents,
  createCollectionStore,
  markMasteryShown,
  unshownMastery,
  type Collection,
  type Hatched,
} from '../rewards';
import type { RunnerEvent } from '../session';
import { findCreature, type Art } from '../theme';
import { h } from '../ui/dom';
import {
  LINES,
  nickname,
  themed,
  utteranceText,
  type Line,
  type OffScreenKind,
  type SpeakResult,
  type Speaker,
  type Utterance,
} from '../voice';
import { voiceGateEvent } from './voice-gate';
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
  /** The hatchling the last finished session earned, for its rest card. */
  justHatched: Hatched | null;
}

export function createApp(deps: AppDeps): void {
  const { doc, root, speaker, now, rng } = deps;
  const adapter = createKeyValueAdapter(deps.storage);
  const collections = createCollectionStore(deps.storage);
  let token = 0; // bumped on every screen change, so async steps of the old screen stop
  let current: Current | null = null;
  let onVisible: (() => void) | null = null;
  let onHidden: (() => void) | null = null;

  // Timers and frames of the current screen's effects. All are cleared on every
  // phase change, when the page is hidden, and on every screen change; each run
  // of effects gets a fresh number, so a stale one can never act.
  let effectRun = 0;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const frames = new Set<number>();
  const cancelEffects = () => {
    effectRun++;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    for (const f of frames) cancelAnimationFrame(f);
    frames.clear();
  };
  const later = (ms: number, fn: () => void) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };
  /** Resolves after `ms`, unless the effects are cancelled first (then never). */
  const wait = (ms: number) => new Promise<void>((resolve) => later(ms, resolve));
  /** Run `fn` once what was just rendered has been painted (two animation frames). */
  const afterPaint = (fn: () => void) => {
    if (typeof requestAnimationFrame !== 'function') return later(32, fn);
    const a = requestAnimationFrame(() => {
      frames.delete(a);
      const b = requestAnimationFrame(() => {
        frames.delete(b);
        fn();
      });
      frames.add(b);
    });
    frames.add(a);
  };

  const say = (u: Utterance) => speaker.say(u);
  const button = (cls: string, label: string, content: string | Element, onTap: () => void) => {
    const b = h(doc, 'button', { class: cls, type: 'button', 'aria-label': label }, content);
    b.addEventListener('click', onTap);
    return b;
  };
  const repeatButton = (what: () => Utterance | null) =>
    button('icon-btn repeat', 'Say it again', '🔊', () => {
      const u = what();
      if (u) void say(u);
    });
  // Screens outside a session (hub, ask-a-grown-up, rest card) never move on
  // while the page is hidden: no line starts, no step happens and no wait runs
  // down until it is visible again. A line cut off, or unheard, because the page
  // was hidden is said again on return; a line that was heard is not.
  let hides = 0; // counts every hide, so a result can be judged against it
  const visibleWaiters = new Set<() => void>();
  const pauseWaits = new Set<() => void>();
  /** Resolves at once when the page is visible, otherwise when it next becomes visible. */
  const untilVisible = (): Promise<void> => (doc.hidden ? new Promise((resolve) => visibleWaiters.add(resolve)) : Promise.resolve());
  const sayScreen = async (u: Utterance): Promise<SpeakResult> => {
    const my = token;
    for (;;) {
      await untilVisible();
      if (my !== token) return { outcome: 'cancelled' };
      const hidesBefore = hides;
      const r = await say(u);
      if (my !== token) return r;
      const hiddenMeanwhile = hides !== hidesBefore || doc.hidden;
      if (r.outcome === 'heard' || !hiddenMeanwhile) return r;
    }
  };
  /** Wait `ms` of visible time: the countdown pauses while the page is hidden. */
  const screenWait = async (ms: number): Promise<void> => {
    const my = token;
    let left = ms;
    while (left > 0) {
      await untilVisible();
      if (my !== token) return;
      const started = now();
      const paused = await new Promise<boolean>((resolve) => {
        const pause = () => {
          clearTimeout(id);
          pauseWaits.delete(pause);
          resolve(true);
        };
        const id = setTimeout(() => {
          pauseWaits.delete(pause);
          resolve(false);
        }, left);
        pauseWaits.add(pause);
      });
      left = paused ? left - (now() - started) : 0;
    }
  };

  // A new screen's first line cuts off the old screen's speech.
  const screen = (cls: string, ...children: (Element | null)[]) => {
    token++;
    onVisible = null;
    onHidden = null;
    cancelEffects();
    root.replaceChildren(h(doc, 'section', { class: `screen ${cls}` }, ...children));
    return token;
  };
  const art = (a: Art, cls = 'art') =>
    h(doc, 'div', { class: cls, style: `background:${a.tint}`, 'aria-hidden': 'true' }, h(doc, 'span', { class: 'glyph' }, a.glyph), a.badge ? h(doc, 'span', { class: 'badge' }, a.badge) : null);

  // iOS allows speech only after a user activation. pointerdown does not count as
  // one there, so unlock on the first activating event: pointerup, touchend or click.
  // Keep trying on each activating tap until a line has actually started once.
  const unlock = () => {
    if (!speaker.hasStarted()) speaker.unlock();
  };
  for (const type of ['pointerup', 'touchend', 'click']) doc.addEventListener(type, unlock, { capture: true });
  let pageHidden = doc.hidden;
  doc.addEventListener('visibilitychange', () => {
    // Some browsers send the same state twice; act only on a real change.
    if (doc.hidden === pageHidden) return;
    pageHidden = doc.hidden;
    if (doc.hidden) {
      hides++;
      for (const pause of [...pauseWaits]) pause();
      onHidden?.();
      return speaker.stop();
    }
    speaker.resume();
    const waiting = [...visibleWaiters];
    visibleWaiters.clear();
    for (const resume of waiting) resume();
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
    current = {
      profile,
      child: opened.state,
      canSave: opened.canSave,
      collection: col.collection,
      collectionCanSave: col.canSave,
      justHatched: null,
    };
    restoreMastery(current);
    showHub(hello);
  }

  function showAskGrownUp(profile: AppProfile, hello: Line) {
    const line = LINES.askAGrownUp();
    screen(
      'grown-up',
      h(doc, 'div', { class: 'topbar' }, button('icon-btn', 'Back', '⬅️', showPicker), h(doc, 'span', { class: 'who' }, profile.theme.avatar), h(doc, 'span', { class: 'spacer' }), repeatButton(() => line)),
      h(doc, 'div', { class: 'big-art', 'aria-hidden': 'true' }, '🧑‍🏫'),
    );
    void sayScreen([hello, ...line]);
  }

  // ---------- Hub

  /** Every arrival at the hub says its prompt; arriving from the picker greets the child first. */
  function showHub(greeting?: Line) {
    const cur = current;
    if (!cur) return showPicker();
    const { games, highlighted } = hubGames(cur.child, now(), BUILT_GAMES);
    const tiles = games.map((id) => {
      const mod = gameModule(id)!;
      // The game's name is the tile's accessible name; nothing is written on it.
      const label = mod.name.map((l) => l.pieces.map((p) => p.text).join(' ')).join(' ');
      const t = button(`tile${id === highlighted ? ' highlighted' : ''}`, label, mod.tile(doc), () => startGame(id));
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
    void sayScreen(greeting ? [greeting, LINES.pickAGame()] : [LINES.pickAGame()]);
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
      // Rewards are added and saved as soon as they are earned; the rest card only shows them.
      reward: (events: readonly EngineEvent[]) => {
        const r = applyEvents(cur.collection, events, rosterFor(theme));
        cur.collection = r.collection;
        if (r.earned.hatchlings.length > 0) cur.justHatched = r.earned.hatchlings[r.earned.hatchlings.length - 1]!;
        saveCollection(cur);
      },
    };
    let play: Play = beginPlay(cur.child, game, now(), rng, playDeps, deps.plan);
    cur.child = play.child; // beginPlay may already have finished the session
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
        button('icon-btn repeat', 'Say it again', '🔊', () => {
          const u = promptNow();
          if (!u) return;
          const p = sayPrompt(u);
          // A repeated "Here are 5." closes the tap again until it has finished.
          if (play.runner.phase.kind === 'present') openTapAfter(p, effectRun);
        }),
      ),
      main,
    );
    const live = () => my === token;
    const still = (run: number) => live() && run === effectRun;
    // Every prompt, automatic or repeated, is said through here. Each result is
    // tied to the question and prompt it was said for and judged by the voice gate.
    let heardIndex: number | null = null;
    let latestPrompt: Promise<SpeakResult> | null = null;
    const sayPrompt = (u: Utterance): Promise<SpeakResult> => {
      const spokenFor = { index: play.runner.index, text: utteranceText(u) };
      const p = say(u).then((r) => {
        if (!live()) return r;
        const current = promptNow();
        const event = voiceGateEvent(r.outcome, spokenFor, {
          index: play.runner.index,
          phase: play.runner.phase.kind,
          promptText: current ? utteranceText(current) : null,
          heardIndex,
        });
        if (event === 'speechHeard') heardIndex = spokenFor.index;
        if (event) dispatch({ type: event });
        return r;
      });
      latestPrompt = p;
      return p;
    };
    /** Wait until the latest prompt line has finished (a repeat replaces the one it cut off). */
    const promptFinished = async (first: Promise<SpeakResult>): Promise<SpeakResult> => {
      let p = first;
      let r = await p;
      while (r.outcome === 'cancelled' && latestPrompt !== null && latestPrompt !== p) {
        p = latestPrompt;
        r = await p;
      }
      return r;
    };

    // A presentation tap step opens only once its line has finished (heard, or
    // genuinely unheard): a tap during the line does nothing and does not cut it off.
    let tapOpen = false;
    const openTapAfter = (line: Promise<SpeakResult>, run: number) => {
      tapOpen = false;
      void promptFinished(line).then(() => {
        if (still(run)) tapOpen = true;
      });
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

    const update = (force = false) => {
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
      if (key !== lastKey || force) {
        lastKey = key;
        cancelEffects();
        void runEffects(effectRun);
      }
    };

    const runEffects = async (run: number) => {
      const runner = play.runner;
      const phase = runner.phase;
      const prompt = promptNow();
      tapOpen = false;
      const next = () => {
        if (still(run)) dispatch({ type: 'next', now: now() });
      };
      switch (phase.kind) {
        case 'present': {
          // A step the game declared, before the question is asked: a tap the
          // child makes (untimed; see the click handler), or a short settle.
          const q = runner.step?.type === 'question' ? runner.step.question : null;
          const current = q ? runner.presentSteps(q)[phase.step] : undefined;
          if (current?.kind === 'tap') {
            if (prompt) openTapAfter(sayPrompt(prompt), run);
            else tapOpen = true;
            return;
          }
          if (prompt) void sayPrompt(prompt);
          if (current?.kind === 'wait') {
            afterPaint(() =>
              later(current.ms, () => {
                if (still(run)) dispatch({ type: 'presented', now: now() });
              }),
            );
          }
          return;
        }
        case 'ready': {
          // The picture never appears over a prompt still being said.
          if (prompt) await promptFinished(sayPrompt(prompt));
          if (!still(run)) return;
          dispatch({ type: 'show' });
          return;
        }
        case 'flash': {
          // The display time comes only from the engine (QuestionSpec.flashMs).
          const ms = runner.step?.type === 'question' ? runner.step.question.flashMs : null;
          if (ms === null) return;
          // Start timing once the counters are on screen, so 500 ms means 500 ms seen.
          afterPaint(() =>
            later(ms, () => {
              if (still(run)) dispatch({ type: 'flashEnded', now: now() });
            }),
          );
          return;
        }
        case 'answer': {
          if (prompt) void sayPrompt(prompt);
          return;
        }
        case 'showAnswer':
          if (prompt) await say(prompt);
          await wait(SHOW_ANSWER_MS);
          return next();
        case 'celebrate':
          await Promise.all([prompt ? say(prompt) : null, wait(CELEBRATION_MS)]);
          return next();
        case 'moveOn':
          if (prompt) await say(prompt);
          await wait(MOVE_ON_MS);
          return next();
        case 'playBreak':
          if (prompt) void say(prompt);
          return;
        case 'finished':
          return;
      }
    };

    main.addEventListener('click', (e) => {
      const target = e.target as Element;
      const phase = play.runner.phase;
      if (phase.kind === 'present' && target.closest('[data-present]')) {
        const st = play.runner.step;
        const current = st?.type === 'question' ? play.runner.presentSteps(st.question)[phase.step] : undefined;
        if (current?.kind === 'tap' && tapOpen) {
          tapOpen = false;
          dispatch({ type: 'presented', now: now() });
        }
        return;
      }
      const b = target.closest<HTMLElement>('.num-btn');
      if (b?.dataset.value !== undefined) dispatch({ type: 'tap', value: Number(b.dataset.value), now: now() });
    });
    // Back from the background: a flash may not have been seen, so present it again.
    onHidden = () => {
      tapOpen = false;
      cancelEffects();
    };
    onVisible = () => {
      if (!live()) return;
      const before = play.runner;
      dispatch({ type: 'interrupted' }); // a flash not yet answered goes back to ready, with fresh effects
      if (play.runner === before) update(true); // otherwise run the current state's effects again, once
    };
    update();
  }

  function saveCollection(cur: Current) {
    if (cur.collectionCanSave) saveQuietly(() => collections.save(cur.collection));
  }

  /**
   * The skill model is the record of what was mastered. If a collection save
   * failed after the engine said skillMastered (which it says only once), the
   * creature is restored here, as not yet shown. Mastery is applied at most once
   * per skill, so this never adds a second.
   */
  function restoreMastery(cur: Current) {
    // A collection that cannot be saved (from a newer app, or storage out of reach)
    // gets nothing restored: it would show the same creatures on every rest card.
    if (!cur.collectionCanSave) return;
    const missing = (Object.entries(cur.child.skills) as [SkillId, { masteryAwarded: boolean }][])
      .filter(([skill, rec]) => rec.masteryAwarded && !cur.collection.mastery.some((m) => m.skill === skill))
      .map(([skill]): EngineEvent => ({ type: 'skillMastered', skill, day: dayNumber(now()) }));
    if (missing.length === 0) return;
    cur.collection = applyEvents(cur.collection, missing, rosterFor(cur.profile.theme)).collection;
    saveCollection(cur);
  }

  // ---------- Rest card

  async function showRest(play: Play) {
    const cur = current;
    if (!cur) return showPicker();
    const theme = cur.profile.theme;
    // The collection already holds what this session earned. Show this session's
    // hatchling, and every mastery creature not yet shown (including any earned
    // in a session the child left before its rest card).
    restoreMastery(cur);
    const hatched = cur.justHatched;
    cur.justHatched = null;
    const hatchling = hatched ? findCreature(theme, hatched.creatureId) : undefined;
    const masters = unshownMastery(cur.collection).map((m) => ({ skill: m.skill, creature: findCreature(theme, m.creatureId) }));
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

    // Each step waits for the page to be visible, so hatch, reveal and prompt each happen once, seen.
    await Promise.all([sayScreen(LINES.eggHatching()), screenWait(HATCH_MS)]);
    await untilVisible();
    if (!live()) return;
    if (hatchling) {
      egg.replaceWith(art(hatchling.art, 'art hatched'));
      name.textContent = hatchling.name;
      const word = theme.flavourWords[cur.collection.hatchlings.length % Math.max(1, theme.flavourWords.length)];
      await sayScreen([...(word ? [LINES.flavour(themed(theme.id, word.id, word.text))] : []), LINES.meet(themed(theme.id, hatchling.id, hatchling.name))]);
      if (!live()) return;
    }
    // A mastery creature arrives here, between sessions, never during a question.
    for (const { skill, creature } of masters) {
      await untilVisible();
      if (!live()) return;
      if (creature) friends.append(h(doc, 'div', { class: 'friend' }, art(creature.art, 'art mastery'), h(doc, 'div', { class: 'name' }, creature.name)));
      cur.collection = markMasteryShown(cur.collection, [skill]);
      saveCollection(cur);
      if (creature) await sayScreen([LINES.specialFriend(themed(theme.id, creature.id, creature.name))]);
      if (!live()) return;
    }
    await untilVisible();
    if (!live()) return;
    offRow.classList.remove('hidden');
    actions.classList.remove('hidden');
    void sayScreen(offLine);
  }

  showPicker();
}

function offScreenArt(kind: OffScreenKind, fact: Fact): string {
  const icon = kind === 'fingers' ? '🖐️' : kind === 'cubes' ? '🧊' : '🗣️';
  if (fact.kind === 'teen') return `${icon} 10 + ${fact.ones}`;
  if (fact.kind === 'see') return `${icon} ${fact.count} → ${fact.target}`;
  if (fact.kind === 'bond') return `${icon} ${fact.total} = ${fact.part} + ?`;
  return icon;
}
