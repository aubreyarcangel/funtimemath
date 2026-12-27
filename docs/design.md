# funtimemath design

Status: settled. Nothing is built. Words in **bold** are defined in [CONTEXT.md](../CONTEXT.md). Anything marked "not decided yet" is open.

## 1. Players and product

- Two **profiles** share one iPad: Rex 🦖 (age 5, kindergarten, red) and Sparkle 🦄 (age 7, grade 1, blue). These are nicknames. Decided 2026-12-27, not built yet ([ADR 0013](adr/0013-a-grown-up-sets-the-start-and-the-pace.md)): a grown-up creates profiles, each with a nickname, a starting grade and either world; the grade's earlier skills are marked known instead of placed. Where this page speaks of two fixed profiles, a world tied to one of them, or placement, that is the app today.
- The games are laid out for the shared iPad. The owner also opens them on a phone (an iPhone 16 in Safari) for quick sessions, held upright, sometimes sideways; every screen fits it, and the iPad stays exactly as it is ([app/61](app/61-every-screen-fits-a-phone.md), issue #102).
- A "Who's playing?" picker shows one big avatar card each, as in the earlier project.
- The games are designed for a child playing alone. An adult view exists (section 5).
- The games are original. Ten frames, number bonds, make-10 and bar models are generic teaching tools. Greg Tang's named puzzles and worksheet layouts are not recreated, and his name does not appear in the product. His teaching is the default for how the games teach, and a rule may differ from him where learning-science evidence supports it ([ADR 0010](adr/0010-his-teaching-is-the-reference.md), amended 2026-11-19); copies of his material the owner shares are kept in `reference/greg-tang/` for checking, never used in the product ([ADR 0005](adr/0005-original-games-no-greg-tang-recreation.md)).
- Successor in spirit to the owner's earlier "afterschoolgames" project. An outside audit of that project drives many decisions here (section 8).

### First release: three games

1. **Flash frame**: a ten frame flashes; the child says how many, then how many more make 10.
2. **Bond builder**: split a total into two parts in several ways, including equal groups, with predict-then-check.
3. **Make-ten mover**: move part of one number to fill a ten, then name the total. Sums past 10 are grade 1 only.

Added after the first release (issue #14, owner decisions 2026-11-11 and 2026-11-12): **Match maker**, comparing two numbers box over box: are they the same, or which has more (or fewer), then how many more (or fewer). Kindergarten within 5 and within 10, grade 1 within 20; counters stage only ([teaching/match-maker.md](teaching/match-maker.md)).

Added on 2026-11-20 (issue #122), both built at the owner's request before any child had played their throwaway prototypes:

- **Steady scale**: a written statement with a two-pan scale for its equal sign. The child says what each side is worth, then whether the statement is true or false, and the scale is let go to check; the last stage finds the missing number that keeps it balanced. Addition only. Kindergarten within 5 and within 10, grade 1 within 20; counters, numerals and missing stages ([teaching/steady-scale.md](teaching/steady-scale.md)).
- **Many ways**: counters in a frame in two parts, and three cards that each show a number bond or an equation; the child taps the card with the same parts, then fills in its blank. Kindergarten within 5, within 10 and 11 to 19, counters stage only; grade 1 meets it as placement and has no skill of its own ([teaching/many-ways.md](teaching/many-ways.md)).

Neither has been played by a child, and the owner has decided none of the open points on their pages.

Added on 2026-12-21, picked by the owner from three playable prototypes:

- **Story boxes**: a story told a sentence at a time. The child puts each number in the total box or a part box, then finds the number the story does not give. Kindergarten within 5 and within 10, the end missing; grade 1 within 20, the end, then the change, then the start missing; counters and numerals stages ([teaching/story-boxes.md](teaching/story-boxes.md)). No child has played it.

Added on 2026-12-23, picked by the owner from three playable prototypes:

- **Equal cuts**: a bar, a square or a circle to cut into 2, 3 or 4 equal parts. The child makes and moves the cuts, checks, then names a part: 1 half, 1 third or 1 fourth. Kindergarten bars, then squares; grade 1 circles; counters stage only ([teaching/equal-cuts.md](teaching/equal-cuts.md)). No child has played it.

Added on 2026-12-27, picked by the owner from three playable prototypes:

- **Bridge builder**: number planks that add up to a gap, then another way with different planks. Kindergarten gaps of 5 to 10 with 2 planks; grade 1 gaps of 11 to 20 with 2 or 3; counters and numerals stages ([teaching/bridge-builder.md](teaching/bridge-builder.md)). No child has played it.

Kindergarten gets the first two, plus teen numbers as "10 and n", and Match maker, and, late in the order, Steady scale, Many ways, Story boxes, Equal cuts and Bridge builder.

### Later

- Grade 2 (issue #124): the owner wants Sparkle to be able to move up to grade 2 work once grade 1 is complete (2026-11-20), so [ADR 0001](adr/0001-grade-caps-and-depth-stages.md) gained a third grade (amendment of 2026-11-21); on 2026-11-21 the owner agreed the decisions and the order of building in the [grade 2 skill map](teaching/grade-2-skill-map.md). Its first nine skills, all within 100, were built on 2026-12-27 in Many ways, Bond builder and Make-ten mover (§2). In that order, the existing games come first (his grade 2 units 1 and 3); then the next new strand is word problems with bar models (the 15 additive problem types), the first new game; the grade 2 cap and skills are added to §2 below only as each skill is built.
- Later still: picture graphs, geometry.
- A comparison-symbol idea (dots joined so the symbol draws itself) is noted for a later game. Not decided yet.

## 2. Mastery without racing ahead

The owner's central goal: children gain more mastery without levelling up too far past their grade level.

### Grade caps

- Kindergarten: within 10, plus teens as "10 and n", plus seeing quantities from 21 to 99 at a glance on ten frames, as tens and ones, never a multiple of ten (widened 2026-11-11 by the [ADR 0001](adr/0001-grade-caps-and-depth-stages.md) amendment, when that skill was built: he subitizes to 100 in kindergarten, rules R95). Kindergarten adds and subtracts only within 10.
- Grade 1: within 20, plus make-the-next-ten and adding a single digit across the next ten within 100, plus subtracting a single digit across a ten within 100 by taking to the ten first: a start number from 21 to 99, not a multiple of ten, take away 2 to 9, more than its ones (25 − 6; widened 2026-11-12 by the [ADR 0001](adr/0001-grade-caps-and-depth-stages.md) amendment, when that skill was built: he subtracts within 100 in grade 1, rules R81, R100; owner decisions on issue #12). Also shifting a ten within 50 (21 to 49, never a multiple of ten; widened 2026-11-12 by the [ADR 0001 amendment for shifting a ten](adr/0001-grade-caps-and-depth-stages.md#amendment-2026-11-12-shifting-a-ten-within-50-issue-11-part-a) when that skill was built: he places shifting a ten in grade 1, "within 50" first, rules R85, R101).
- Grade 2: within 100, for its first nine skills only (2026-12-27, [ADR 0001](adr/0001-grade-caps-and-depth-stages.md)): 21 to 99 as tens and ones; shifting a ten from 51 to 99; three single digits, two of which make ten; tens added and taken to 100; two or three two-digit numbers added to 99; a two-digit number taken from another. Never a speed stage.
- An adult sets each profile's grade. Promotion to the next grade is an adult action, never automatic.
- A grade 1 child starts with a short check of the kindergarten skills.

### Depth, never bigger numbers

Each skill moves through **stages**: counters shown, then blank frame (visualise), then numerals only, then missing part.

The **speed stage** applies only within 5 for kindergarten and within 10 for grade 1. This matches CCSS K.OA.5 and 1.OA.6; "from memory" is an end-of-grade-2 goal (2.OA.2). Teens and quantities past 20 (K) and sums 11 to 20 (grade 1) are mastered at the strategy stage, never by speed.

Equal-groups seeing ("two groups of four") appears as an alternative way of seeing inside skills, with no multiplication notation. It is not a tracked skill.

### Mastery bar

Two gates per skill stage:

1. At least 9 of the last 10 **first-try** answers correct. There is no streak rule.
2. **Delayed checks**: short, silent, unhelped, on later calendar days at roughly 1, 3 and 7 days. A skill is **mastered** only after passing all three. A failed check sends the skill back to practice (a **slip**).

These numbers are design judgement and starting values. They are to be tuned by watching the children.

Delayed checks are woven into the first questions of a session as ordinary-looking questions with no hints; the child is never told. After a long absence the session opens with them.

### One shared skill model

There is one **skill model** per child across all games; games are views onto the same skills. The model enforces order: numerals-only play for a skill only after the child has shown it with quantities on screen.

### Skill map: kindergarten (Rex)

1. See 1 to 5 on a five frame without counting, and say how many more make 5.
2. See 6 to 10 on a ten frame as "5 and some more", and say how many are missing.
3. Say how many more make 10.
4. Split totals to 5, then to 10, into two parts in several ways (speed stage only within 5).
5. See teen numbers as "10 and n".
6. See quantities from 21 to 50, then from 51 to 100, at a glance on ten frames, as tens and ones (owner decision, 2026-11-11). Their flash steps down to 1 second, not shorter (his 1 second by the end of kindergarten, rules R95, R116).
7. Compare two numbers within 5, then within 10: are they the same, which has more or fewer, and how many (Match maker).
8. Say whether a statement is true or false, each side one number or two added, within 5 then within 10, then find the missing number that keeps the scale balanced (Steady scale).
9. Match counters in two parts to the number bond or equation with the same parts, within 5, within 10 and for teens, and fill in its blank (Many ways).
10. Say whether each number in a story is a part or the total, and find how many at the end, within 5 then within 10 (Story boxes).
11. Cut a bar, then a square, into 2, 3 or 4 equal parts, and name one part (Equal cuts).
12. Find two different pairs of numbers that make the same total, 5 to 10 (Bridge builder).

### Skill map: grade 1 (Sparkle)

1. Short check of the six kindergarten skills.
2. Know all pairs for each total to 10, including the missing part (speed stage within 10).
3. See numbers to 20 on two ten frames, and say how many more make 20.
4. Add across 10 by making ten (8 + 6 becomes 10 + 4), splitting the second number first. "Split either number" is a later, deeper stage.
5. Subtract across 10 three ways: take to ten, take from ten, find the missing part.
6. How many more to the next ten within 100 (65 needs 5).
7. Add a single digit across the next ten within 100 (87 + 7, 65 + 8).
8. Shift a ten within 50: 43 is 40 and 3, and also 30 and 13 (issue #11 part A).
8. Compare two numbers within 20, each as one strip of 20 boxes, one over the other: are they the same, which has more or fewer, and how many (Match maker).
9. Subtract a single digit across a ten within 100 by taking to the ten first (25 − 6: take 5, then 1). The other two subtracting methods within 100 are not built.
10. Say whether a statement is true or false, and find the missing number that keeps the scale balanced, within 20 (Steady scale). A grade 1 child also meets the kindergarten skills of Steady scale, Many ways, Story boxes, Equal cuts and Bridge builder as the short check of item 1.
11. Story problems within 20: how many at the end, then how many came or left, then how many at first (Story boxes).
12. Cut a circle into 2, 3 or 4 equal parts, and name one part (Equal cuts).
13. Find two different sets of 2 or 3 numbers that make the same total, 11 to 20 (Bridge builder).

## 3. What the child experiences

### Hub and session

- The hub shows only games the skill model has unlocked, with one highlighted as today's suggestion. The child chooses freely among unlocked games.
- Each game's tile on the hub is a place in the child's own world (Rex's or Sparkle's), under a sky of the game's own colour, with the game's name written along the bottom. A child who cannot read knows the games by colour and by the shape of the place; the name is there for whoever can read it (owner decision, [app.md](app/40-the-hubs-tiles-are-places-in-the-childs-world.md), Interpretation 40).
- No level numbers, ranks or scores on child screens. Each profile shows only its own progress.
- A **session** is about 12 to 15 questions, one unscored **play break** at the midpoint, then the **flight**, then a **rest card** with a keep-going button. There is no time limit and no daily cap (owner's decision).
- The play break is the **run-up**: the **Sky Tiger** gallops up a rainbow and stops before its end, a spoken line says to finish the questions to take off, then the "Keep playing" button. After the last question the whole flight plays, about 40 seconds: the run-up, the leap off the rainbow, about 30 seconds of flying by dragging a finger, and a glide down to a nest on the moon with the session's egg in it. The flight is one of four things the tiger does at the end of a session, in turn: the flight, **Star tracks** (a dot to dot), **Cloud pounce** (stars hiding in clouds) and **Moon dance** (a dance to make up), each under a minute or so and none of them failable ([app.md](app/82-the-tigers-acts.md), Interpretation 82). Each flight goes through one of five **skies** (cloud canyon, aurora, comet shower, ringed planet, star whale), taken in order, the next each time the flight comes round; the run-up at its play break shows the same sky. Then the rest card hatches the egg. Where the flight cannot be drawn, or motion is reduced, the play break is the creatures to tap and the rest card follows the last question ([ADR 0012](adr/0012-the-rainbow-flight.md), [app.md](app/64-the-rainbow-flight.md), Interpretation 64).
- Each session ends with one **off-screen prompt**: show it on your fingers, build it with real cubes, or say it to a grown-up. The app does not check speech or handwriting.

### Interaction

- Every prompt is spoken, with a tap-to-repeat button. Nothing depends on reading.
- Answers are taps and drags only; no typing.
- Counters move in groups: one tap places a whole five, drags move chunks, never one at a time.
- The maths action is the game action: no mazes, walking, steering or timers wrapped around it, and no animation plays on top of a question.
- Flash timing: the picture's display time shrinks from about 3 seconds toward 0.5 seconds (1 second for kindergarten quantities past 20) as accuracy holds. The answer itself is never timed. An untimed "show it again" turns a miss into a self-check.

### Wrong answers and slips

- No buzzer, no "wrong". The frame reveals and stays; the child fixes the answer with the model in view.
- Only the first try counts toward mastery. A second miss on the same item drops that item one depth stage.
- Nothing earned is ever visibly removed. A slipped skill returns to rotation framed as "let's practise this one". Only the adult view shows the true state.

### Rewards

Modelled on what the children love in the earlier Rainbow Dragon game: a creature whose reward restates the maths, eggs that hatch at rest into a named family, nothing ever lost, rewards between questions and never during.

- Per right answer: a short celebration that shows the maths again. It stays until its spoken line has been said (heard or not, at least its estimated length), then a moment longer to look at the card, longer when the card shows more maths (owner decision, 2026-11-12, from watching a child play; it replaces "under 2 seconds": [ADR 0008](adr/0008-rewards-never-removed-never-tied-to-speed.md), [app.md](app.md), "How long worked maths stays").
- Per finished session: an **egg**, whatever the score, that hatches on the rest card. Before the rest card, the **flight** carries it to a nest on the moon: of a fixed length, or in its turn the tiger does one of its other acts (Interpretation 82), chosen by how many sessions the child has finished and nothing else, with nothing to fail or lose and no number shown, and no way to start it again except more maths. The flight's sky changes from one flight to the next by the same count, never by score or speed: no sky is rarer or better than another ([ADR 0012](adr/0012-the-rainbow-flight.md)).
- Per skill that passes its delayed checks: a special, rarer **mastery creature**. It is the only reward tied to mastery, and cannot be earned by speed or volume.
- Per finished session, with its egg: a **constellation**, whatever the score or what was caught in the flight. The stars fly out ahead of the gliding Sky Tiger and snap into it at the end of the flight (in the tiger's other acts, the child draws it or finds its stars; on the rest card where none was seen to its end). They come from a fixed roster of original shapes in a fixed order, round again after the last, and the child sees every one in **My sky**, opened from the hub, at home in one of six **sky places** where it wakes when tapped and plays with another when they are put together, with no number anywhere ([app.md](app/80-the-sky-places.md), Interpretation 80) ([ADR 0012](adr/0012-the-rainbow-flight.md), amended for issue #117).
- The **collection** is larger than 12.
- No streak or speed multipliers. The reward economy does not escalate.

### Theme

- One shared world. The ten frame and counters look identical in every game. One colour means tens and another means ones, everywhere.
- A picture that compares two numbers (Match maker) draws each number as one unbroken shape, and what separates the two numbers is always clearly stronger than anything that marks five or ten inside a number (owner's rule, 2026-11-12; [teaching/match-maker.md](teaching/match-maker.md), [app.md](app/60-match-makers-picture-one-shape-per-number.md), Interpretation 60).
- Creatures: dragons for Rex, unicorns for Sparkle, drawn to go with the Sky Tiger (owner's choice, 2026-12-22, [app.md](app/73-the-sky-crew.md), Interpretation 73). Later games may use different creatures.
- The **Sky Tiger** of the flight is one hero for both profiles, outside the swappable theme: a tiger with gold wings, a gold horn and gold sunglasses, drawn in code after a print the owner owns ([ADR 0012](adr/0012-the-rainbow-flight.md)). The flight's **sky** is one swappable thing, and there are five, each drawn in code around the same course (issue #116).
- The **theme** is a swappable layer, separate from the maths and the skill model. It gives each profile its own world (a scene behind every screen) and a drawn character that stands in it, calm during a question and cheering after a right answer (see [app.md](app/29-the-worlds-and-characters.md), Interpretation 29).
- A question screen is plain and calm: the child's world behind it, still and softened under a wash of the world's calm colour, the picture on its white panel, the character small and calm in a corner, plain keys standing on the calm colour, so the picture is the loudest thing on it (owner's choice, issue #19; the softened world, the owner's decision from the live site, issue #37, at the strength the owner picked from pictures on 2026-11-12, "soft"; [app.md](app.md), Interpretations 51 and 56). How strong the world is is one setting, so it can be made softer or stronger later.

## 4. Games and the skill model

Games are views onto shared skills, so a game asks the model what to present rather than holding its own progress. How each game teaches is recorded on its own page in [teaching/](teaching/README.md). Game pages: [Flash frame](teaching/flash-frame.md), [Bond builder](teaching/bond-builder.md), [Make-ten mover](teaching/make-ten-mover.md), [Match maker](teaching/match-maker.md), [Steady scale](teaching/steady-scale.md), [Many ways](teaching/many-ways.md), [Story boxes](teaching/story-boxes.md), [Equal cuts](teaching/equal-cuts.md), [Bridge builder](teaching/bridge-builder.md).

## 5. Adult side

- The **adult view** sits behind a hold-to-open gate (about 3 seconds).
- It shows a plain summary first, then each skill as not started, learning, checking it sticks or knows it, worked out from the true mastery state ([app.md](app/76-the-progress-screen-in-a-parents-words.md), Interpretation 76). A skill marked known shows as "You said they know it" (Interpretation 78).
- It holds three quick weekly **transfer probes** with tap-to-record (pass or not yet).
- Written routine: sit alongside the first time a new skill appears; spend two minutes a week on the transfer probes.
- Setting the grade and promoting to the next grade happen here: the grown-up menu's Grade button ([app.md](app/49-the-grown-up-menu-progress-screen-and-grade.md), Interpretation 49). The transfer probes are not built yet.

## 6. Build

- Clean start: no afterschoolgames code is copied. Ideas are ported: exposure floors and a real mastery bar, spaced review, the **voice gate**, and the recorded-voice pipeline.
- TypeScript on Vite. Small, tested modules. One runtime dependency, Three.js, for the flight only, in a chunk of its own loaded in the background once a session is under way ([ADR 0012](adr/0012-the-rainbow-flight.md)). A static site on Vercel. An installable PWA that works offline after first load (code and voice clips cached).
- Progress is stored on the device only: no accounts, no server, no children's data collected.
- Voice: pre-rendered Kokoro TTS clips, voice af_heart (the voice the children know), one clip per sentence piece. A test checks that every spoken line has a clip. If any piece of a line is missing, the whole line falls back to the device voice.
- Reuse the locally cached Kokoro model if present. Ask the owner before downloading it (about 350 MB).
- The throwaway prototype uses the device voice. Recording starts once spoken lines settle.
- Known iPad points from the earlier project: audio unlocks on first touch; iOS parks speech when the tab is backgrounded. Both are iOS's, so they hold on an iPhone too. On a phone, Safari's own bars leave the page about 393 × 659 upright and 852 × 283 sideways (issue #102), and a phone held sideways has safe-area insets on its left and right as well as at the bottom.
- Workflow: feature branches and pull requests; implementation test-first; independent review before merge; tests in GitHub Actions on every PR; `main` deploys to Vercel.

### First work, in parallel

- (a) The shared skill model and mastery engine as pure tested logic with no UI.
- (b) A throwaway Flash frame prototype to try on the iPad with the children. It tunes flash durations and tests whether predict-then-check works for a five-year-old.

### Owner's own steps

- Connect the repo to Vercel.
- Watch the children play the prototype.

## 7. Evidence and its limits

Most of the numbers here are design judgement, not research findings. What was and was not found:

### Supported

- **Grade caps and fluency ranges**: CCSS K.OA.5, 1.OA.6, 2.OA.2. Secondary summaries were read, not the standards text itself.
- **Spaced beats massed practice in maths**: a meta-analysis, g = 0.28 over 27 studies. Seen as a search snippet only; the age range was not seen.
- **Avoiding distracting decoration**: Hirsh-Pasek et al. 2015; Meyer et al. 2021. Abstracts and snippets only.
- **Concreteness fading**: Fyfe et al. 2014. Abstract only.
- **Maths apps for about 5-year-olds**: a randomised trial (Outhwaite et al. 2019), full text read. It used about 30 minutes a day for 12 weeks under supervision and found d = 0.21 to 0.31. That is a larger dose, supervised, than this design assumes, so the effect size should not be expected here.

### No evidence found for

- The 9-of-10 threshold.
- The 1, 3 and 7 day gaps.
- Any session length or daily cap.
- Flash exposure durations. His tool offers static, 3, 2, 1 and half a second, 2 seconds by default, and his grade 1 guide says 2 seconds; he wants 1 second and half a second, with teen numbers, by the end of kindergarten, and not half a second at the start of the year ([rules](teaching/rules.md) R115, R116). The teacher sets the time (R115). Our 3-second start is one of his tool's choices; the steps between are ours, and no study tests any duration (R118, judgement; [research](research/subitizing-and-flash-time.md)). For quantities to 100 he gives 1 second by the end of kindergarten (R95), so those stop at 1 second.
- Predict-then-check at ages 5 to 7. Explain-prompts are shown to help from about age 8, and younger children's explanations are often empty. The Flash prototype is meant to test this.
- Harm or benefit of timing at this age. The research is contested.

## 8. Sources of the design

### The afterschoolgames audit

An outside review of the earlier project (notes/teaching-audit-2026-11-10.md in that project). It was written by an AI and no play was watched, so its findings are hypotheses. It found:

- A 3-in-a-row streak lets a 70% or even 50% child climb.
- Nothing re-checked old rungs.
- The five-year-old met symbols before quantities.
- Drops were visible and unframed.
- Sibling comparison on a shared hub.
- Escalating rewards.
- Spacing counted in questions, not days.
- Five separate saves for make-ten.
- The adult role was unspecified.
- No recorded transfer checks.
- Maze wrappers competed for working memory.

### Greg Tang's public teaching

Read read-only: workshop transcripts, kindergarten and grade 1 puzzle packs, and his Skool community. Used only to inform skill sequencing. The points taken:

- Subitizing on ten frames daily is the one thing he would have every school do.
- Always tie "how many" to "how many more make 10".
- Anchor at 5, then 10.
- Think in groups, not ones.
- Use structured frames in rows, not scattered counters.
- Virtual counters should place in groups.
- Concrete, pictorial, abstract, with predict-then-check so the child checks their own thinking.
- End-of-grade-1 big ideas: make-10 to totals within 100, and the 15 word-problem types.
- Start-unknown and change-unknown problems are the hard ones; result-unknown comes in kindergarten.

### Decision records

Hard-to-reverse decisions are in [adr/](adr/).
