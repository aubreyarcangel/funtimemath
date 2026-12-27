/**
 * Screens and navigation: picker -> hub -> session (with its play break) -> flight -> rest card; hub -> My sky.
 *
 * All maths decisions come from the engine; this file only wires the screens.
 * Nothing leaves the device: no network calls, no analytics.
 */
import {
  adultSummary,
  createKeyValueAdapter,
  dayNumber,
  getSkill,
  masteryAwardedSkills,
  bringBackSkill,
  markKnown,
  setFasterPace,
  setGrade,
  tryOutState,
  type ChildState,
  type EngineEvent,
  type Fact,
  type GameId,
  type Grade,
  type KeyValueStorage,
  type Rng,
  type SkillId,
  type Stage,
} from '../engine';
import { BUILT_GAMES, gameModule, type GameControl } from '../games/registry';
import { NO_PICK } from '../games/shared/tens-ones-pad';
import { attachTensOnesPad, type TensOnesPadControl } from '../games/shared/tens-ones-pad-view';
import {
  applyEvents,
  constellationById,
  createCollectionStore,
  emptyCollection,
  markMasteryShown,
  skyOf,
  unshownMastery,
  type Collection,
  type Constellation,
  type Hatched,
} from '../rewards';
import { currentPresentStep, type RunnerEvent } from '../session';
import { drawCreature, findCreature, flatSticker, grownUpArt, pickerWorld, type Creature, type Theme } from '../theme';
import { h } from '../ui/dom';
import {
  LINES,
  constellationName,
  nickname,
  spokenMsEstimate,
  themed,
  utteranceText,
  type Line,
  type OffScreenKind,
  type SpeakResult,
  type Speaker,
  type Utterance,
} from '../voice';
import { voiceGateEvent } from './voice-gate';
import { ICONS } from './icons';
import { fromMarkup, poseFor, renderBurst, renderCharacter, renderCreature, renderScene, setMood, startDrawing } from './scene';
import { hubGames } from './hub';
import { createPadGuard } from './pad-guard';
import { createPresenting } from './presenting';
import { advancePlay, beginPlay, type Play, type Planner } from './play';
import { WORLDS, rosterFor, toAppProfile, type AppProfile } from './profiles';
import { NOT_SAVED, renderNewProfile, renderProfileSettings } from './profile-view';
import { createRoster } from './roster';
import { CELEBRATION_HOLD_MS, HATCH_MS, MOVE_ON_MS, SHOW_ANSWER_MS, holdMs, pickOffScreen } from './rest';
import { openCollection, openProfile, saveQuietly } from './store';
import { GROWN_UP_HOLD_MS, STAGE_NAMES, tryOutChoices } from './tryout';
import { GRADE_CONFIRM_HOLD_MS, gradeChange, otherGrades } from './grown-up';
import { renderDeletePanel, renderGradeChoice, renderGradePanel, renderGrownUpMenu, renderPace, type HoldPanel } from './grown-up-view';
import { progressView, type SkillLine } from './progress';
import { renderGuide, renderProgress, renderSkill, renderSkillList, type SkillFilter } from './progress-view';
import { arrangementFor, watchArrangement } from '../games/shared/arrangement';
import { loadFlight, wayFor, type ActName, type Flight, type FlightHooks, type FlightRun, type FlightWay, type LoadFlight } from '../flight/api';
import { SKY_TIGER, backgroundStarsMarkup, constellationMarkup, createGlideShow } from './my-sky';
import { createSkySound } from './sky-sound';
import { createSkyView } from './sky-view';
import { createStarPicture } from './star-picture';

export interface AppDeps {
  readonly doc: Document;
  readonly root: HTMLElement;
  /** Looked up lazily, so blocked storage only fails when used. */
  readonly storage: () => KeyValueStorage;
  readonly speaker: Speaker;
  readonly now: () => number;
  readonly rng: Rng;
  /**
   * Whether the viewer asked for reduced motion. Defaults to the page's
   * prefers-reduced-motion media query.
   */
  readonly reducedMotion?: () => boolean;
  /** Tests only: plan sessions some other way than the engine's planSession. */
  readonly plan?: Planner;
  /**
   * Tests only: the games the hub may show, instead of the built ones. Lets a
   * test reach a game still being built (registry.ts); the app never sets it.
   */
  readonly games?: readonly GameId[];
  /**
   * How to load the flight (Interpretation 64): it is asked for once a session is under way and used only
   * once it is ready. Defaults to loadFlight (WebGL, then the flight's own chunk). null: no flight at all,
   * as where it cannot be drawn (the measuring harness, and tests that do not test the flight).
   */
  readonly flight?: LoadFlight | null;
}

interface Current {
  /** Replaced only when a grown-up changes the nickname. */
  profile: AppProfile;
  child: ChildState;
  readonly canSave: boolean;
  collection: Collection;
  readonly collectionCanSave: boolean;
  /** The hatchling the last finished session earned, for its rest card. */
  justHatched: Hatched | null;
  /** The constellation the last finished session earned, for the end of its flight or its rest card (Interpretation 65). */
  justStarred: string | null;
  /**
   * Set only in a grown-up's try-out: then `child` and `collection` are
   * throwaway and both saves are off (`canSave`, `collectionCanSave` false).
   */
  readonly tryOut: TryOut | null;
}

/** The skill stage a grown-up chose to try. */
interface TryOut {
  readonly skill: SkillId;
  readonly stage: Stage;
}

/** What to do in each of the tiger's acts, said as the child's part begins (Interpretation 82). */
const HOW_TO: Readonly<Record<ActName, () => Utterance>> = {
  flight: () => [LINES.dragToFly()],
  starTracks: () => [LINES.slideToStar()],
  cloudPounce: () => LINES.tapACloud(),
  moonDance: () => [LINES.tapTheStones()],
};

export function createApp(deps: AppDeps): void {
  const { doc, root, speaker, now, rng } = deps;
  const reducedMotion =
    deps.reducedMotion ?? (() => doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  startDrawing(doc);
  // The flight (Interpretation 64): fetched in the background when a session starts, never waited for.
  let flight: Flight | null = null;
  let flightAsked = false;
  const fetchFlight = () => {
    if (flightAsked || deps.flight === null || reducedMotion()) return;
    flightAsked = true;
    const load = deps.flight ?? (() => loadFlight(doc));
    load().then(
      (f) => void (flight = f),
      () => undefined,
    );
  };
  /** The flight when it is ready to play and motion is not reduced; otherwise null: the play break and rest card as before. */
  const readyFlight = () => (reducedMotion() ? null : flight);
  /** The part playing now: stopped on every screen change. */
  let flightRun: FlightRun | null = null;
  const stopFlight = () => {
    flightRun?.stop();
    flightRun = null;
  };
  /** A part that could not be drawn: no flight again in this visit, so nothing half-drawn is ever met twice. */
  const dropFlight = () => {
    stopFlight();
    flight = null;
  };
  const adapter = createKeyValueAdapter(deps.storage);
  const collections = createCollectionStore(deps.storage);
  const roster = createRoster(deps.storage);
  let token = 0; // bumped on every screen change, so async steps of the old screen stop
  let current: Current | null = null;
  let onVisible: (() => void) | null = null;
  let onHidden: (() => void) | null = null;
  /** The screen crossed a line the pictures' arrangement reads (a phone turned): set by a session screen. */
  let onTurn: (() => void) | null = null;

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
  const skySound = createSkySound(doc);
  const button = (cls: string, label: string, content: string | Element, onTap: () => void) => {
    const b = h(doc, 'button', { class: cls, type: 'button', 'aria-label': label }, content);
    b.addEventListener('click', onTap);
    return b;
  };
  /** A button showing one of the drawn icons. */
  const iconButton = (cls: string, label: string, icon: string, onTap: () => void) => button(cls, label, fromMarkup(doc, icon), onTap);
  const repeatButton = (what: () => Utterance | null) =>
    iconButton('icon-btn repeat', 'Say it again', ICONS.speaker, () => {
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
  // Every screen stands in a world: the child's theme, or the picker's own.
  // data-mood shows the character's pose; data-motion turns all motion off.
  let section: HTMLElement = h(doc, 'section');
  const screen = (cls: string, theme: Theme | null, ...children: (Element | null)[]) => {
    token++;
    onVisible = null;
    onHidden = null;
    onTurn = null;
    cancelEffects();
    stopFlight();
    skySound.hush();
    section = h(
      doc,
      'section',
      {
        class: `screen ${cls}`,
        'data-theme': theme?.id,
        'data-stands': theme?.world.stands,
        'data-mood': 'calm',
        'data-motion': reducedMotion() ? 'reduced' : 'full',
        style: theme ? `--profile:${theme.profileColour};--calm:${theme.world.calm};--faded-ink:${theme.world.fadedInk}` : undefined,
      },
      renderScene(doc, theme ? theme.world : pickerWorld),
      ...children,
    );
    root.replaceChildren(section);
    return token;
  };
  /** The child's name tag, in their colour. */
  const nameTag = (p: AppProfile) => h(doc, 'span', { class: 'who' }, p.nickname);
  /** Shown in the top bar of every try-out screen: nothing here is saved. */
  const tryOutMark = () => h(doc, 'span', { class: 'tryout-mark' }, 'Try-out');
  /**
   * The grown-up's way in: `open` runs once the element has been pressed and held
   * for GROWN_UP_HOLD_MS on this screen. A short tap, a hold released early, a
   * finger moved off it or a cancelled touch does nothing. No visible hint.
   */
  const holdToOpen = (el: HTMLElement, open: () => void) => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const cancel = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    };
    el.dataset.hold = '';
    el.addEventListener('pointerdown', () => {
      cancel();
      const my = token;
      timer = setTimeout(() => {
        timer = null;
        if (my === token && !doc.hidden) open();
      }, GROWN_UP_HOLD_MS);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(type, cancel);
    // No callout, menu or text selection on a long press.
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    return el;
  };
  /** A hatchling or mastery creature, on its tinted disc: one of the theme's kind in its own colours, or a newcomer in its own shape. */
  const creatureArt = (theme: Theme, c: Creature, cls: string) =>
    h(
      doc,
      'div',
      { class: cls, style: `--tint:${c.art.tint}`, 'aria-hidden': 'true' },
      fromMarkup(doc, drawCreature(theme, c.id)),
      c.art.badge ? h(doc, 'span', { class: 'badge' }, c.art.badge) : null,
    );

  // iOS allows speech only after a user activation. pointerdown does not count as
  // one there, so unlock on the first activating event: pointerup, touchend or click.
  // Keep trying on each activating tap until a line has actually started once.
  const unlock = () => {
    if (!speaker.hasStarted()) speaker.unlock();
  };
  for (const type of ['pointerup', 'touchend', 'click']) doc.addEventListener(type, unlock, { capture: true });
  // Which fingers and keys are down, so a repeat tap cannot answer the next part (pad-guard.ts).
  const padGuard = createPadGuard(now);
  doc.addEventListener('pointerdown', (e) => padGuard.pressed(`pointer:${e.pointerId}`), { capture: true });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    doc.addEventListener(type, (e) => padGuard.released(`pointer:${(e as PointerEvent).pointerId}`), { capture: true });
  }
  // Only a key that can press a pad key counts: Tab, modifiers and the rest never arm the guard.
  const activating = (e: KeyboardEvent) => e.key === 'Enter' || e.key === ' ' || e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter';
  doc.addEventListener('keydown', (e) => !e.repeat && activating(e) && padGuard.pressed(`key:${e.code || e.key}`), { capture: true });
  doc.addEventListener('keyup', (e) => padGuard.released(`key:${e.code || e.key}`), { capture: true });
  // A release can be lost when the window loses focus or the page is hidden: every press is over then.
  doc.addEventListener('visibilitychange', () => padGuard.releaseAll());
  for (const type of ['blur', 'pagehide']) doc.defaultView?.addEventListener(type, () => padGuard.releaseAll());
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
  watchArrangement(doc, () => onTurn?.());

  // ---------- Who's playing?

  /** The greeting said on the way in: by name only when the voice has the name. */
  const helloTo = (p: AppProfile): Line => (p.spoken ? LINES.hello(nickname(p.id, p.nickname)) : LINES.helloThere());

  /** A window into a world, with its character standing in it. */
  const worldWindow = (theme: Theme) =>
    h(
      doc,
      'span',
      { class: 'window', 'data-stands': theme.world.stands, style: `--sky-top:${theme.world.sky[0]};--sky-low:${theme.world.sky[1]}` },
      // A character lighter than its world also gets the far land in its window: something deep behind its head.
      theme.world.stands === 'lighter' ? h(doc, 'span', { class: 'window-far' }, fromMarkup(doc, theme.world.far)) : null,
      h(doc, 'span', { class: 'window-ground' }, fromMarkup(doc, theme.world.ground)),
      renderCharacter(doc, theme.world),
    );

  function showPicker() {
    current = null;
    speaker.stop();
    const profiles = roster.list().map(toAppProfile);
    // A new device, or every profile deleted: a grown-up makes one first.
    if (profiles.length === 0) return showNewProfile();
    // Each card is a window into that child's world, with their character standing in it.
    const cards = profiles.map((p) => {
      const card = button(`card ${p.id}`, p.nickname, worldWindow(p.theme), () => pickProfile(p));
      card.append(h(doc, 'span', { class: `nick${p.nickname.length > 8 ? ' long' : ''}` }, p.nickname));
      card.style.setProperty('--profile', p.theme.profileColour);
      return card;
    });
    screen(
      'picker',
      null,
      h(doc, 'div', { class: 'topbar' }, addProfileButton(), h(doc, 'span', { class: 'spacer' }), repeatButton(() => [LINES.whoIsPlaying()])),
      // The title in bubble letters, each its own colour (the accessible text is unchanged).
      h(
        doc,
        'h1',
        { class: 'title', 'aria-label': "Who's playing?" },
        h(doc, 'span', { class: 'title-top', 'aria-hidden': 'true' }, 'Who’s'),
        // oxlint-disable-next-line typescript/no-misused-spread -- plain ASCII: each code point is one letter
        h(doc, 'span', { class: 'title-big', 'aria-hidden': 'true' }, ...[...'playing?'].map((ch, i) => h(doc, 'span', { style: `--i:${i}` }, ch))),
      ),
      h(doc, 'div', { class: `cards${cards.length > 2 ? ' many' : ''}` }, ...cards),
    );
  }

  function addProfileButton() {
    const b = h(doc, 'button', { class: 'add-profile', type: 'button' }, 'Grown-ups: add a profile');
    b.addEventListener('click', showNewProfile);
    return b;
  }

  /** Making a profile (Interpretation 77). The first one on a new device has nowhere to go back to. */
  function showNewProfile() {
    current = null;
    speaker.stop();
    const others = roster.list().map((p) => p.nickname);
    const first = others.length === 0;
    screen(
      'grown-ups gu-new',
      null,
      h(doc, 'div', { class: 'topbar' }, first ? null : iconButton('icon-btn', 'Back to who’s playing', ICONS.back, showPicker), h(doc, 'span', { class: 'gu-mark' }, 'Grown-ups'), h(doc, 'span', { class: 'spacer' })),
      renderNewProfile(doc, first, others, (w) => worldWindow(WORLDS[w].theme), (p) => {
        if (roster.create(p) === 'not-saved') return NOT_SAVED;
        showPicker();
        return null;
      }),
    );
  }

  function pickProfile(profile: AppProfile) {
    const hello = helloTo(profile);
    if (!openFromStorage(profile)) return showAskGrownUp(profile, hello);
    showHub(hello);
  }

  /**
   * Open the profile's skill model and collection from storage as `current`.
   * False for a save from a newer app, which is not played.
   */
  function openFromStorage(profile: AppProfile): boolean {
    const opened = openProfile(profile.id, adapter, now(), profile.startGrade);
    if (opened.kind === 'newer-version') {
      current = null;
      return false;
    }
    const col = openCollection(profile.id, collections);
    current = {
      profile,
      child: opened.state,
      canSave: opened.canSave,
      collection: col.collection,
      collectionCanSave: col.canSave,
      justHatched: null,
      justStarred: null,
      tryOut: null,
    };
    restoreMastery(current);
    return true;
  }

  function showAskGrownUp(profile: AppProfile, hello: Line) {
    const line = LINES.askAGrownUp();
    screen(
      'grown-up',
      profile.theme,
      h(doc, 'div', { class: 'topbar' }, iconButton('icon-btn', 'Back', ICONS.back, showPicker), nameTag(profile), h(doc, 'span', { class: 'spacer' }), repeatButton(() => line)),
      h(doc, 'div', { class: 'big-art', 'aria-hidden': 'true' }, h(doc, 'span', { class: 'bubble' }, fromMarkup(doc, grownUpArt))),
      renderCharacter(doc, profile.theme.world),
    );
    void sayScreen([hello, ...line]);
  }

  // ---------- Hub

  /** Every arrival at the hub says its prompt; arriving from the picker greets the child first. */
  function showHub(greeting?: Line) {
    // The hub never shows a try-out's throwaway state: the profile is opened again from storage.
    if (current?.tryOut) {
      const profile = current.profile;
      if (!openFromStorage(profile)) return showAskGrownUp(profile, helloTo(profile));
    }
    const cur = current;
    if (!cur) return showPicker();
    const { games, highlighted } = hubGames(cur.child, now(), deps.games ?? BUILT_GAMES);
    const { places } = cur.profile.theme.world;
    const tiles = games.map((id) => {
      const mod = gameModule(id)!;
      // A place in the child's world under the game's own sky, with the game's name written on a pill.
      // The name is the tile's accessible name, said once: the written name and the picture are hidden from a screen reader.
      const label = mod.name.map((l) => l.pieces.map((p) => p.text).join(' ')).join(' ');
      const t = button(`tile${id === highlighted ? ' highlighted' : ''}`, label, h(doc, 'span', { class: 'tile-place' }, fromMarkup(doc, places[id](mod.colour.sky))), () => startGame(id));
      t.append(h(doc, 'span', { class: 'tile-name', 'aria-hidden': 'true' }, label));
      t.dataset.game = id;
      t.style.setProperty('--game', mod.colour.sky);
      t.style.setProperty('--game-ink', mod.colour.ink);
      return t;
    });
    screen(
      'hub',
      cur.profile.theme,
      h(
        doc,
        'div',
        { class: 'topbar' },
        iconButton('icon-btn', 'Who is playing', ICONS.back, showPicker),
        holdToOpen(nameTag(cur.profile), showGrownUps),
        h(doc, 'span', { class: 'spacer' }),
        mySkyButton(),
        repeatButton(() => [LINES.pickAGame()]),
      ),
      h(doc, 'div', { class: 'tiles' }, ...tiles),
      renderCharacter(doc, cur.profile.theme.world),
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
        if (r.earned.constellations.length > 0) cur.justStarred = r.earned.constellations[r.earned.constellations.length - 1]!;
        saveCollection(cur);
      },
    };
    fetchFlight();
    // The sky and the course this session's flight goes through, and its run-up: from how many sessions the profile
    // had finished before it (ADR 0012). A try-out counts only its own sessions, from its throwaway collection (one egg
    // each), so it starts at the first sky and course and never moves the profile's on.
    const way = wayFor(cur.tryOut ? cur.collection.hatchlings.length : cur.child.sessionsFinished);
    let play: Play = beginPlay(cur.child, game, now(), rng, playDeps, deps.plan);
    cur.child = play.child; // beginPlay may already have finished the session
    let lastKey = '';
    const main = h(doc, 'div', { class: 'main' });
    /** What the play break shows: the flight's run-up, or the creatures to tap (Interpretations 64 and 15). */
    let breakKind: 'runUp' | 'creatures' | null = null;
    const promptNow = (): Utterance | null =>
      play.runner.phase.kind === 'playBreak'
        ? breakKind === 'runUp'
          ? [comingUp(way.act)]
          : LINES.playTime(themed(theme.id, 'creatures', theme.creaturesWord))
        : mod.prompt(play.runner);
    const my = screen(
      'session',
      theme,
      h(
        doc,
        'div',
        { class: 'topbar' },
        cur.tryOut
          ? iconButton('icon-btn', 'Back to the try-out list', ICONS.home, leaveTryOut)
          : iconButton('icon-btn', 'Back to the games', ICONS.home, () => showHub()),
        nameTag(cur.profile),
        cur.tryOut ? tryOutMark() : null,
        h(doc, 'span', { class: 'spacer' }),
        iconButton('icon-btn repeat', 'Say it again', ICONS.speaker, () => {
          const u = promptNow();
          if (!u) return;
          const p = sayPrompt(u);
          // A repeated "Here are 5." closes the tap again until it has finished.
          if (currentPresentStep(play.runner)?.kind === 'tap') presenting.lineRepeated(promptFinished(p), effectRun);
        }),
      ),
      renderCharacter(doc, theme.world),
      main,
    );
    const stage = section;
    const live = () => my === token;
    const still = (run: number) => live() && run === effectRun;
    // Every prompt, automatic or repeated, is said through here. Each result is
    // tied to the question and prompt it was said for and judged by the voice gate.
    let heardIndex: number | null = null;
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
      latestLine = { said: p, at: now(), text: spokenFor.text };
      return p;
    };
    /** A line said on this screen: its result, when it was started, and its words (for its estimated length). */
    interface SaidLine {
      readonly said: Promise<SpeakResult>;
      readonly at: number;
      readonly text: string;
    }
    /** The line said last on this screen, by the screen or by the repeat button. */
    let latestLine: SaidLine | null = null;
    const sayLine = (u: Utterance): SaidLine => {
      latestLine = { said: say(u), at: now(), text: utteranceText(u) };
      return latestLine;
    };
    /** Wait until a line has finished; a line cut off by a later one (a repeat) is followed to that one. */
    const finished = async (first: SaidLine): Promise<{ readonly line: SaidLine; readonly result: SpeakResult }> => {
      let line = first;
      let result = await line.said;
      while (result.outcome === 'cancelled' && latestLine !== null && latestLine.said !== line.said) {
        line = latestLine;
        result = await line.said;
      }
      return { line, result };
    };
    /** Wait until the latest prompt line has finished (a repeat replaces the one it cut off). */
    const promptFinished = async (first: Promise<SpeakResult>): Promise<SpeakResult> => (await finished({ said: first, at: now(), text: '' })).result;
    // A screen that shows worked maths stays until its line has been said (rest.ts): the later of its
    // real end and its estimated length from when it was started, so the screen never rests on the
    // device's speech events alone; then the hold. A repeat tapped during the line replaces it, and
    // one tapped after it (in the estimate's wait or the hold) is waited for in the same way.
    const sayAndHold = async (u: Utterance, holdFor: number): Promise<void> => {
      let line = sayLine(u);
      for (;;) {
        line = (await finished(line)).line;
        const left = line.at + spokenMsEstimate(line.text) - now();
        if (left > 0) await wait(left);
        await wait(holdFor);
        if (latestLine === null || latestLine === line) return;
        line = latestLine;
      }
    };
    /** The hold after a line on this screen: it grows with the maths shown (rest.ts). */
    const hold = (base: number) => holdMs(base, mod.mathsShown?.(play.runner) ?? 1);

    // A game's presentation steps (tap to split, let it settle): see presenting.ts.
    const presenting = createPresenting({
      sayLine: (u) => promptFinished(sayPrompt(u)),
      afterPaint,
      later,
      still,
      presented: () => dispatch({ type: 'presented', now: now() }),
      reducedMotion,
    });

    const dispatch = (e: RunnerEvent) => {
      if (!live()) return;
      play = advancePlay(play, e, now(), playDeps);
      cur.child = play.child;
      void update();
    };

    const keepPlaying = () =>
      iconButton('big-btn continue', 'Keep playing', ICONS.play, () => {
        void say([LINES.backToGame()]).then(() => dispatch({ type: 'next', now: now() }));
      });
    /** The creatures to tap: the play break where the flight cannot be drawn or motion is reduced (Interpretation 15). */
    const renderCreatures = () => {
      breakKind = 'creatures';
      delete stage.dataset.flight;
      // Little ones of the theme's kind, one from each family in turn, to tap. They drift all the time,
      // so each is drawn flat: its sticker drop is a shape, not a filter to recompute as it moves.
      const families = theme.hatchlingFamilies;
      const floaters = Array.from({ length: 6 }, (_, i) => {
        const colours = families.length > 0 ? families[i % families.length]!.colours : undefined;
        const f = button(`floater pos-${i}`, 'Tap', fromMarkup(doc, flatSticker(theme.world.character('happy', colours))), () => {
          if (f.dataset.pop) return;
          f.dataset.pop = '1';
          setTimeout(() => {
            delete f.dataset.pop;
          }, 350);
        });
        return f;
      });
      main.replaceChildren(h(doc, 'div', { class: 'play-break' }, ...floaters, keepPlaying()));
    };
    /**
     * The play break: the flight's run-up when it is ready (Interpretation 64). When the tiger has stopped, the
     * line to take off, then "Keep playing". A run-up that cannot be drawn gives way to the creatures.
     */
    const renderBreak = () => {
      const f = readyFlight();
      if (!f) return renderCreatures();
      const view = h(doc, 'div', { class: 'flight-view', 'data-sky': way.sky });
      const go = keepPlaying();
      go.classList.add('hidden');
      main.replaceChildren(h(doc, 'div', { class: 'play-break run-up' }, view, go));
      let run: FlightRun;
      try {
        run = f.play(view, 'runUp', way);
      } catch {
        dropFlight();
        return renderCreatures();
      }
      flightRun = run;
      breakKind = 'runUp';
      stage.dataset.flight = 'run-up';
      void run.ended.then(async (end) => {
        if (!live() || flightRun !== run) return;
        if (end === 'failed') {
          dropFlight();
          renderCreatures();
          const p = promptNow();
          if (p) void say(p);
          return;
        }
        await sayScreen([comingUp(way.act)]);
        if (live() && flightRun === run) go.classList.remove('hidden');
      });
    };

    /** Where the last tap on a pad key landed, on the screen (null when the page has no layout to tell). */
    let tappedAt: { readonly x: number; readonly y: number } | null = null;
    /** Where the answering tap landed: a quick tap on the same spot is a repeat (pad-guard.ts). */
    let answeredAt: { readonly x: number; readonly y: number } | null = null;
    /** A tap on a pad answers the current part; a repeat tap right after it cannot answer the next one. */
    const answerTap = (value: number) => {
      const answering = play.runner.phase.kind === 'answer';
      dispatch({ type: 'tap', value, now: now() });
      if (!answering) return;
      answeredAt = tappedAt;
      padGuard.answered();
    };
    // The tens and ones pad keeps its own pick (tens-ones-pad-view.ts). The screen is redrawn whenever
    // the runner's state changes, so a half-made pick is carried over to the redrawn pad of the same
    // state, and a fix or the next question starts from nothing picked.
    let tensOnes: { readonly key: string; readonly control: TensOnesPadControl } | null = null;
    // A game's own control (GameModule.attach): what the child has made is kept for all of one question.
    let own: { readonly index: number; readonly control: GameControl } | null = null;

    /**
     * The arrangements a picture would be given on this screen now: one without a second place and one with
     * (games/shared/arrangement.ts). A turn redraws only when these differ from the screen's last drawing.
     */
    const arrangementsNow = () => `${arrangementFor(doc, 'two-ten-frames')} ${arrangementFor(doc, 'within-100-placed')}`;
    let drawnIn = '';
    const update = (force = false) => {
      if (!live()) return;
      if (play.finished) return endSession(play, way);
      const phase = play.runner.phase;
      const key = `${play.runner.index}:${JSON.stringify(phase)}`;
      // From the phase alone, never the question: every part of a question is "calm" (the child's world,
      // softened under its calm colour; styles.css), the play break is "world" (the world at full strength).
      stage.dataset.scene = phase.kind === 'playBreak' ? 'world' : 'calm';
      if (phase.kind === 'playBreak') {
        if (!main.querySelector('.play-break')) renderBreak();
      } else {
        if (breakKind === 'runUp') stopFlight();
        breakKind = null;
        delete stage.dataset.flight;
        drawnIn = arrangementsNow();
        main.replaceChildren(mod.render(doc, play.runner, { cheer: (d) => renderCreature(d, theme.world, undefined, 'happy'), wait: (d) => renderCreature(d, theme.world, undefined, 'calm') }));
      }
      const tensOnesPad = main.querySelector<HTMLElement>('.tens-ones-pad:not(.off)');
      const start = tensOnes?.key === key ? tensOnes.control.pick : NO_PICK;
      tensOnes?.control.detach();
      tensOnes = tensOnesPad ? { key, control: attachTensOnesPad(tensOnesPad, answerTap, start) } : null;
      const { index } = play.runner;
      const kept = own?.index === index ? own.control.kept() : undefined;
      own?.control.detach();
      const control = phase.kind === 'playBreak' ? null : (mod.attach?.(main, kept) ?? null);
      own = control && { index, control };
      // The character cheers only with a celebration or a play break; a right
      // answer's burst plays behind the picture and is gone by the next question.
      setMood(stage, poseFor(phase.kind));
      const burst = stage.querySelector(':scope > .burst');
      if (phase.kind !== 'celebrate') burst?.remove();
      else if (!burst) stage.insertBefore(renderBurst(doc), main);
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
      presenting.close();
      const next = () => {
        if (still(run)) dispatch({ type: 'next', now: now() });
      };
      switch (phase.kind) {
        case 'present': {
          const current = currentPresentStep(runner);
          // A wait with nothing to say (Make-ten mover's group move): the line of the part just
          // answered stops as the move starts, so nothing talks over it.
          if (current?.kind === 'wait' && !prompt) speaker.stop();
          if (current) presenting.enter(current, prompt, run);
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
        case 'celebrate': {
          const after = hold(phase.kind === 'celebrate' ? CELEBRATION_HOLD_MS : SHOW_ANSWER_MS);
          await (prompt ? sayAndHold(prompt, after) : wait(after));
          return next();
        }
        case 'moveOn':
          if (prompt) await say(prompt);
          await wait(MOVE_ON_MS);
          return next();
        case 'playBreak':
          // The run-up's line waits until the tiger has stopped (renderBreak).
          if (prompt && breakKind !== 'runUp') void say(prompt);
          return;
        case 'finished':
          return;
      }
    };

    // Held back before any pad key sees it: a repeat tap right after an answer (pad-guard.ts).
    main.addEventListener(
      'click',
      (e) => {
        const key = (e.target as Element).closest<HTMLElement>('.num-btn');
        if (!key) return;
        // The tap's point, or the key's centre for a click with none (a keyboard or an assistive click).
        const r = key.getBoundingClientRect();
        const laidOut = r.width > 0 && r.height > 0;
        const { clientX: cx, clientY: cy } = e as MouseEvent;
        tappedAt = !laidOut ? null : cx || cy ? { x: cx, y: cy } : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        // The same spot: this key lies under where the answering tap landed. Unknown (no layout) counts as the same.
        const at = answeredAt;
        const sameSpot = !laidOut || at === null || (at.x >= r.left && at.x <= r.right && at.y >= r.top && at.y <= r.bottom);
        if (!padGuard.accepts(sameSpot)) e.stopPropagation();
      },
      { capture: true },
    );
    main.addEventListener('click', (e) => {
      const target = e.target as Element;
      if (play.runner.phase.kind === 'present' && target.closest('[data-present]')) {
        presenting.tap(currentPresentStep(play.runner));
        return;
      }
      const b = target.closest<HTMLElement>('.num-btn');
      if (b?.dataset.value !== undefined) answerTap(Number(b.dataset.value));
    });
    // Back from the background: a flash may not have been seen, so present it again.
    onHidden = () => {
      presenting.close();
      cancelEffects();
      flightRun?.pause();
    };
    // A phone turned: the question on screen is drawn again in the arrangement the screen now asks for
    // (games/shared/arrangement.ts), its effects left running, so nothing is said again and a half-made pick
    // is kept (update keeps it for the same state). Never during a move or a flash, nor a tap step's
    // picture: the next state is drawn in the new arrangement anyway. A turn that changes no arrangement
    // (a window crossing 700 px tall, anything but a phone upright) redraws nothing, so no entry animation
    // plays again.
    onTurn = () => {
      if (!live() || arrangementsNow() === drawnIn) return;
      const kind = play.runner.phase.kind;
      if (kind === 'present' || kind === 'flash' || kind === 'playBreak' || kind === 'finished') return;
      void update();
    };
    onVisible = () => {
      if (!live()) return;
      flightRun?.resume();
      const before = play.runner;
      dispatch({ type: 'interrupted' }); // a flash not yet answered goes back to ready, with fresh effects
      if (play.runner === before) void update(true); // otherwise run the current state's effects again, once
    };
    void update();
  }

  // ---------- The flight, after the last question (Interpretation 64)

  /** The session is over: the flight, when it can be drawn, then the rest card; otherwise the rest card at once. */
  function endSession(play: Play, way: FlightWay): Promise<void> {
    const f = readyFlight();
    if (!f) return showRest(play);
    showFlight(f, play, way);
    return Promise.resolve();
  }

  /**
   * The whole flight, or one of the tiger's other acts (Interpretation 82). It ends by itself and then the rest card comes; it has no button to start it again. The
   * child can leave from it as from a session: what the session earned is already kept (play.ts). The page
   * hidden pauses it; a flight that cannot be drawn goes straight on to the rest card.
   */
  function showFlight(f: Flight, play: Play, way: FlightWay) {
    const cur = current;
    if (!cur) return showPicker();
    const theme = cur.profile.theme;
    const star = cur.justStarred ? constellationById(cur.justStarred) : undefined;
    // An act that is not the flight is made of the session's constellation: with none to draw, the flight.
    const act = star ? way.act : 'flight';
    const view = h(doc, 'div', { class: 'flight-view', 'data-sky': way.sky, 'data-act': act });
    let line: Utterance = HOW_TO[act]();
    const my = screen(
      'flight',
      theme,
      h(
        doc,
        'div',
        { class: 'topbar' },
        cur.tryOut
          ? iconButton('icon-btn', 'Back to the try-out list', ICONS.home, leaveTryOut)
          : iconButton('icon-btn', 'Back to the games', ICONS.home, () => showHub()),
        nameTag(cur.profile),
        cur.tryOut ? tryOutMark() : null,
        h(doc, 'span', { class: 'spacer' }),
        repeatButton(() => line),
      ),
      view,
    );
    // The session's constellation snaps together over the glide down to the moon (Interpretation 65).
    let glided = false;
    const gliding = (tiger: { readonly x: number; readonly y: number }) => {
      if (my !== token || !star) return;
      glided = true;
      return createGlideShow(doc, view, star, tiger, () => void (my === token && say([starsMade(star)])));
    };
    const tell = (u: Utterance) => {
      if (my !== token) return;
      line = u;
      void say(u);
    };
    const hooks: FlightHooks = { flying: () => tell(HOW_TO[act]()), watching: () => tell([LINES.watchYourDance()]), gliding };
    let run: FlightRun;
    try {
      run = f.play(view, 'whole', { ...way, act }, act === 'flight' || !star ? hooks : {
        ...hooks,
        stars: {
          strokes: star.strokes,
          picture: (place) => createStarPicture(doc, view, star, place, () => {
            if (my !== token) return;
            glided = true;
            void say([starsMade(star)]);
          }),
        },
      });
    } catch {
      dropFlight();
      return void showRest(play);
    }
    flightRun = run;
    onHidden = () => run.pause();
    onVisible = () => run.resume();
    void run.ended.then((end) => {
      if (my !== token) return;
      if (end === 'failed') dropFlight();
      // Seen only when the flight was flown to its end; otherwise the rest card shows it.
      void showRest(play, end === 'ended' && glided);
    });
  }

  /** What to say when the run-up stops: the flight's take-off, or that the tiger has something else in store. */
  function comingUp(act: ActName) {
    return act === 'flight' ? LINES.takeOff() : LINES.tigerNext();
  }

  /** "Your stars made a crown!" */
  const starsMade = (c: Constellation) => LINES.starsMade(constellationName(c.id, c.name));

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
    const missing = masteryAwardedSkills(cur.child)
      .filter((skill) => !cur.collection.mastery.some((m) => m.skill === skill))
      .map((skill): EngineEvent => ({ type: 'skillMastered', skill, day: dayNumber(now()) }));
    if (missing.length === 0) return;
    cur.collection = applyEvents(cur.collection, missing, rosterFor(cur.profile.theme)).collection;
    saveCollection(cur);
  }

  // ---------- The grown-up's try-out

  /**
   * The try-out list: every skill of every built game, a button per stage.
   * Plain text and buttons; nothing is said.
   */
  function showTryOuts() {
    const cur = current;
    if (!cur || cur.tryOut) return leaveTryOut();
    speaker.stop();
    const games = tryOutChoices(deps.games ?? BUILT_GAMES).map(({ game, skills }) => {
      const name = gameModule(game)!.name.map((l) => l.pieces.map((p) => p.text).join(' ')).join(' ');
      return h(
        doc,
        'section',
        { class: 'tryout-game', 'data-game': game },
        h(doc, 'h2', {}, name),
        ...skills.map(({ skill, title, stages }) =>
          h(
            doc,
            'div',
            { class: 'tryout-skill' },
            h(doc, 'p', {}, title),
            h(
              doc,
              'div',
              { class: 'tryout-stages' },
              ...stages.map((stage) => {
                const b = button('tryout-stage', `${title}: ${STAGE_NAMES[stage]}`, STAGE_NAMES[stage], () => startTryOut(skill, stage));
                b.dataset.skill = skill;
                b.dataset.stage = stage;
                return b;
              }),
            ),
          ),
        ),
      );
    });
    screen(
      'tryouts',
      cur.profile.theme,
      h(doc, 'div', { class: 'topbar' }, iconButton('icon-btn', 'Back to the grown-up menu', ICONS.back, showGrownUps), nameTag(cur.profile), tryOutMark(), h(doc, 'span', { class: 'spacer' })),
      h(
        doc,
        'div',
        { class: 'tryout-list' },
        h(doc, 'h1', {}, 'Grown-up: try a game'),
        h(doc, 'p', { class: 'tryout-note' }, 'Progress is not saved in a try-out. Choose a stage to play a session of that skill.'),
        ...games,
      ),
    );
  }

  /**
   * A session of the skill's game, planned by the real planner on the engine's
   * throwaway skill model (tryOutState), with a throwaway collection and both
   * saves off. The child's real state stays in storage, untouched.
   */
  function startTryOut(skill: SkillId, stage: Stage) {
    const cur = current;
    if (!cur) return showPicker();
    current = {
      profile: cur.profile,
      child: tryOutState(cur.profile.id, skill, stage, now()),
      canSave: false,
      // A try-out's rewards stay in its own throwaway collection, carried from one try-out session to the next.
      collection: cur.tryOut ? cur.collection : emptyCollection(cur.profile.id),
      collectionCanSave: false,
      justHatched: null,
      justStarred: null,
      tryOut: { skill, stage },
    };
    startGame(getSkill(skill).game);
  }

  /** Leave a try-out: the profile is opened again from storage, never from the throwaway in memory. */
  function leaveTryOut() {
    const profile = current?.profile;
    if (!profile) return showPicker();
    if (!openFromStorage(profile)) return showAskGrownUp(profile, helloTo(profile));
    showTryOuts();
  }

  // ---------- The grown-ups' screens (#17, #20): reached only by holding the name tag on the hub

  /** A grown-up screen's top bar: back, the name tag (only a label here), the "Grown-ups" mark and a title. */
  const grownUpsBar = (cur: Current, backLabel: string, onBack: () => void, title?: string) =>
    h(
      doc,
      'div',
      { class: 'topbar' },
      iconButton('icon-btn', backLabel, ICONS.back, onBack),
      nameTag(cur.profile),
      h(doc, 'span', { class: 'gu-mark' }, 'Grown-ups'),
      title ? h(doc, 'span', { class: 'gu-title' }, title) : null,
      h(doc, 'span', { class: 'spacer' }),
    );

  /** The grown-up menu: Progress, Grade, Pace, Try a game, Profile. Nothing is said. */
  function showGrownUps() {
    const cur = current;
    if (!cur || cur.tryOut) return showHub();
    speaker.stop();
    const menu = renderGrownUpMenu(doc, cur.profile.nickname, cur.child.grade, cur.child.pace === 'faster', { onProgress: showProgress, onGrade: showGradeChoice, onPace: showPace, onTryOut: showTryOuts, onProfile: showProfileSettings });
    screen('grown-ups gu-menu', cur.profile.theme, grownUpsBar(cur, 'Back to the games', () => showHub()), menu);
  }

  /** The usual or the faster pace, saved as it is tapped. */
  function showPace() {
    const cur = current;
    if (!cur) return showPicker();
    const pick = (faster: boolean) => {
      changeChild(cur, setFasterPace(cur.child, faster));
      showPace();
      section.querySelector<HTMLElement>('.gu-pace[aria-pressed="true"]')?.focus({ preventScroll: true });
    };
    const body = renderPace(doc, cur.profile.nickname, cur.child.pace === 'faster', pick);
    screen('grown-ups gu-menu', cur.profile.theme, grownUpsBar(cur, 'Back to the grown-up menu', showGrownUps), body);
  }

  /** A grown-up's change to the skill model, saved at once. Rewards are a separate save and are not touched. */
  function changeChild(cur: Current, next: ChildState) {
    if (cur.canSave) saveQuietly(() => adapter.save(next));
    cur.child = next;
  }

  /** Which grade to move to. The panel over it then says what the move does. */
  function showGradeChoice() {
    const cur = current;
    if (!cur) return showPicker();
    const { grade } = cur.child;
    const body = renderGradeChoice(doc, cur.profile.nickname, grade, otherGrades(grade), openGradePanel, showGrownUps);
    screen('grown-ups gu-menu', cur.profile.theme, grownUpsBar(cur, 'Back to the grown-up menu', showGrownUps), body);
  }

  /** A game's name as plain words, for a grown-up to read. */
  const gameWords = (g: GameId) => gameModule(g)!.name.map((l) => l.pieces.map((p) => p.text).join(' ')).join(' ');

  /**
   * The adult summary of the skill model in memory, which is what is saved. Looking writes nothing; marking a skill
   * known, or bringing one back, is saved at once.
   * Four screens: the summary, the list of skills, one skill, and how this works.
   */
  function showProgress() {
    const cur = current;
    if (!cur) return showPicker();
    const read = () => progressView(adultSummary(cur.child, now()), cur.child.grade, cur.profile.nickname, gameWords);
    let view = read();
    const put = (backLabel: string, back: () => void, body: HTMLElement) => screen('grown-ups gu-progress', cur.profile.theme, grownUpsBar(cur, backLabel, back, view.title), body);
    const summary = () =>
      put('Back to the grown-up menu', showGrownUps, renderProgress(doc, view, { onList: (f) => list(f), onSkill: (r) => skill(r, summary), onGuide: () => put('Back to the summary', summary, renderGuide(doc)) }));
    /** `at`: the skill just looked at, brought back into view. */
    const list = (filter: SkillFilter, at?: SkillLine) => {
      put('Back to the summary', summary, renderSkillList(doc, view, filter, (f) => list(f), (r) => skill(r, () => list(filter, r))));
      if (at) section.querySelector<HTMLElement>(`.gu-row[data-skill="${at.skill}"]`)?.scrollIntoView({ block: 'center' });
    };
    const skill = (r: SkillLine, back: () => void) => {
      const change = (next: ChildState) => {
        changeChild(cur, next);
        view = read();
        skill(view.groups.flatMap((g) => g.rows).find((x) => x.skill === r.skill)!, back);
        section.querySelector<HTMLElement>('.gu-mark-known, .gu-bring-back')?.focus({ preventScroll: true });
      };
      put('Back', back, renderSkill(doc, r, cur.profile.nickname, { onMark: () => change(markKnown(cur.child, r.skill)), onBringBack: () => change(bringBackSkill(cur.child, r.skill)) }));
    };
    summary();
  }

  /**
   * The grade panel over the grade choice, as a modal dialog: what is behind it is inert, focus starts on Cancel
   * and returns to the grade tapped when it closes. Only the held "Yes" changes the grade; the page hidden mid-hold stops it.
   */
  function openGradePanel(to: Grade) {
    const cur = current;
    if (!cur) return;
    const change = gradeChange(cur.child, cur.profile.nickname, deps.games ?? BUILT_GAMES, gameWords, to);
    openHoldPanel(`[data-grade="${to}"]`, (close, confirm) => renderGradePanel(doc, change, GRADE_CONFIRM_HOLD_MS, close, confirm), () => changeGrade(change.to));
  }

  /** `opener`: what gets the focus back. `onConfirmed` runs only after a completed hold on this screen, with the page in view. */
  function openHoldPanel(openerSel: string, render: (close: () => void, confirm: () => void) => HoldPanel, onConfirmed: () => void) {
    if (section.querySelector('.gu-veil')) return;
    const my = token;
    const opener = section.querySelector<HTMLElement>(openerSel);
    const behind = [...section.children];
    const close = () => {
      panel.hold.cancel();
      panel.el.remove();
      for (const el of behind) el.removeAttribute('inert');
      if (my === token) {
        onHidden = null;
        opener?.focus();
      }
    };
    const panel = render(close, () => {
      if (my === token && !doc.hidden) onConfirmed();
    });
    for (const el of behind) el.setAttribute('inert', '');
    section.append(panel.el);
    // The panel opens at its top: focusing Cancel must not scroll past what the grown-up is to read.
    panel.cancel.focus({ preventScroll: true });
    onHidden = () => panel.hold.cancel();
  }

  /** The profile's nickname, and deleting it (Interpretation 77). */
  function showProfileSettings() {
    const cur = current;
    if (!cur) return showPicker();
    const { id, nickname: nick } = cur.profile;
    const others = roster.list().filter((p) => p.id !== id).map((p) => p.nickname);
    const body = renderProfileSettings(
      doc,
      nick,
      others,
      (to) => {
        if (roster.rename(id, to) === 'not-saved') return NOT_SAVED;
        const listed = roster.list().find((p) => p.id === id);
        if (!listed) return NOT_SAVED;
        cur.profile = toAppProfile(listed);
        showGrownUps();
        return null;
      },
      () =>
        openHoldPanel('.gu-delete', (close, confirm) => renderDeletePanel(doc, nick, GRADE_CONFIRM_HOLD_MS, close, confirm), () => {
          if (roster.remove(id) === 'saved') return showPicker();
          showProfileSettings();
          section.querySelector('.gu-problem')!.textContent = NOT_SAVED;
        }),
    );
    screen('grown-ups gu-settings', cur.profile.theme, grownUpsBar(cur, 'Back to the grown-up menu', showGrownUps, `${nick}’s profile`), body);
  }

  /** setGrade, saved at once (it removes nothing; rewards are a separate save and are not touched), then the hub. */
  function changeGrade(to: Grade) {
    const cur = current;
    if (!cur) return showPicker();
    changeChild(cur, setGrade(cur.child, to));
    showHub();
  }

  // ---------- My sky (Interpretation 65)

  /**
   * The way into My sky: a moon button on the hub's top bar, beside the repeat button. The one place it is made. Its
   * place is the owner's decision of 2026-11-16 (ADR 0012, amended), with a risk to revisit: a child may not find it,
   * and then it grows or the rest card points to it. Moving it is a change here alone.
   */
  function mySkyButton() {
    return iconButton('icon-btn my-sky-btn', 'My sky', ICONS.moon, showMySky);
  }

  /**
   * Every constellation the profile has earned, each kind once, at home in one of six places the child flies the Sky
   * Tiger through (Interpretation 80), the newest twinkling. Tapped, a picture wakes; put together, two of them play.
   * Nothing on it starts or replays a flight, nothing on it can change what was earned, and it shows no number. Drawn
   * in SVG and CSS: no 3D. A sky with nothing in it yet is the tiger alone.
   */
  function showMySky() {
    const cur = current;
    if (!cur || cur.tryOut) return showHub();
    const sky = skyOf(cur.collection.constellations);
    const bar = h(doc, 'div', { class: 'topbar' }, iconButton('icon-btn', 'Back to the games', ICONS.home, () => showHub()), nameTag(cur.profile), h(doc, 'span', { class: 'spacer' }), repeatButton(() => line));
    let line: Utterance = LINES.mySky(sky.length === 0);
    const view =
      sky.length === 0
        ? null
        : createSkyView({
            doc,
            top: () => bar.offsetTop + bar.offsetHeight,
            sky,
            still: reducedMotion(),
            sound: skySound,
            say: (u) => {
              line = u;
              void say(u);
            },
          });
    const my = screen(
      'my-sky',
      cur.profile.theme,
      fromMarkup(doc, backgroundStarsMarkup()),
      bar,
      view?.el ?? h(doc, 'div', { class: 'sky-body', 'data-empty': '' }, h(doc, 'div', { class: 'sky-tiger', 'aria-hidden': 'true' }, fromMarkup(doc, SKY_TIGER))),
    );
    if (view) {
      // Laid out for the screen's size now; again whenever the screen changes size.
      const win = doc.defaultView;
      const fit = () => {
        if (my !== token) win?.removeEventListener('resize', fit);
        else view.fit();
      };
      fit();
      afterPaint(fit);
      win?.addEventListener('resize', fit);
    }
    void sayScreen(line);
  }

  // ---------- Rest card

  /** `starSeen`: the session's constellation was seen at the end of its flight, so the rest card does not show it again. */
  async function showRest(play: Play, starSeen = false) {
    const cur = current;
    if (!cur) return showPicker();
    const theme = cur.profile.theme;
    const star = !starSeen && cur.justStarred ? constellationById(cur.justStarred) : undefined;
    cur.justStarred = null;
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

    const egg = h(doc, 'div', { class: 'art egg wobble', style: `--tint:${theme.egg.tint}`, 'aria-hidden': 'true' }, fromMarkup(doc, theme.world.egg));
    const name = h(doc, 'div', { class: 'name' });
    // Where no flight was seen to its end, the constellation is shown here instead, once the egg has hatched: first in
    // the row under the hatchling, before any mastery creature.
    const starCard = star ? h(doc, 'div', { class: 'rest-star hidden', 'data-constellation': star.id, 'aria-hidden': 'true' }, fromMarkup(doc, constellationMarkup(star))) : null;
    const friends = h(doc, 'div', { class: 'friends' }, starCard);
    const offRow = h(doc, 'div', { class: 'offscreen hidden' }, repeatButton(() => offLine), h(doc, 'span', { class: 'off-art', 'aria-hidden': 'true' }, offScreenArt(off.kind, off.fact)));
    const tryOut = cur.tryOut;
    const actions = h(
      doc,
      'div',
      { class: 'rest-actions hidden' },
      tryOut
        ? iconButton('icon-btn', 'Back to the try-out list', ICONS.home, leaveTryOut)
        : iconButton('icon-btn', 'Back to the games', ICONS.home, () => showHub()),
      // In a try-out, keep going stays in it: the same skill and stage, still unsaved.
      iconButton('big-btn', 'Keep going', ICONS.play, () => (tryOut ? startTryOut(tryOut.skill, tryOut.stage) : startGame(play.game))),
    );
    // The character stands beside the egg and cheers when it hatches.
    const hatch = h(doc, 'div', { class: 'hatch' }, egg, name);
    const my = screen(
      'rest',
      theme,
      tryOut ? h(doc, 'div', { class: 'topbar' }, tryOutMark()) : null,
      h(doc, 'div', { class: 'rest-card' }, h(doc, 'div', { class: 'hatch-row' }, renderCharacter(doc, theme.world), hatch), friends, offRow, actions),
    );
    const live = () => my === token;

    // Each step waits for the page to be visible, so hatch, reveal and prompt each happen once, seen.
    await Promise.all([sayScreen(LINES.eggHatching()), screenWait(HATCH_MS)]);
    await untilVisible();
    if (!live()) return;
    if (hatchling) {
      egg.replaceWith(creatureArt(theme, hatchling, 'art hatched'));
      setMood(section, 'happy');
      hatch.prepend(renderBurst(doc, 20));
      name.textContent = hatchling.name;
      const word = theme.flavourWords[cur.collection.hatchlings.length % Math.max(1, theme.flavourWords.length)];
      await sayScreen([...(word ? [LINES.flavour(themed(theme.id, word.id, word.text))] : []), LINES.meet(themed(theme.id, hatchling.id, hatchling.name))]);
      if (!live()) return;
    }
    if (star && starCard) {
      await untilVisible();
      if (!live()) return;
      starCard.classList.remove('hidden');
      friends.classList.add('has-star');
      await sayScreen([starsMade(star)]);
      if (!live()) return;
    }
    // A mastery creature arrives here, between sessions, never during a question.
    for (const { skill, creature } of masters) {
      await untilVisible();
      if (!live()) return;
      if (creature) friends.append(h(doc, 'div', { class: 'friend' }, creatureArt(theme, creature, 'art mastery'), h(doc, 'div', { class: 'name' }, creature.name)));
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

/** The off-screen prompt's card: an icon for the kind and the fact's numbers (exported for tests). */
export function offScreenArt(kind: OffScreenKind, fact: Fact): string {
  const icon = kind === 'fingers' ? '🖐️' : kind === 'cubes' ? '🧊' : '🗣️';
  if (fact.kind === 'teen') return `${icon} 10 + ${fact.ones}`;
  if (fact.kind === 'quantity') return `${icon} ${fact.n - (fact.n % 10)} + ${fact.n % 10}`;
  if (fact.kind === 'see') return `${icon} ${fact.count} → ${fact.target}`;
  if (fact.kind === 'bond') return `${icon} ${fact.total} = ${fact.part} + ?`;
  if (fact.kind === 'join') return `${icon} ${fact.a} + ${fact.b} = ?`;
  return icon;
}
