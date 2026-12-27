# funtimemath

Original maths games for two children on one shared iPad, built around a shared
skill model that enforces grade caps and depth over bigger numbers.

## Language

### People and settings

**Profile**:
One child's identity on the shared iPad: a nickname, an avatar, a grade, and that child's own skill model. A grown-up creates, renames and deletes profiles, and picks each one's starting grade and world ([ADR 0013](docs/adr/0013-a-grown-up-sets-the-start-and-the-pace.md)). Rex (age 5, kindergarten) and Sparkle (age 7, grade 1) came with the app and stay on the devices that have them; a new device has neither. Each profile sees only its own progress.
_Avoid_: Account, user, player level

**Grade cap**:
The hard limit on number range for a profile's grade, set by an adult. Kindergarten is within 10, plus teens as "10 and n", plus seeing quantities from 21 to 99 (never a multiple of ten) on ten frames as tens and ones. Grade 1 is within 20, plus make-the-next-ten, adding a single digit across the next ten within 100, and subtracting a single digit across a ten within 100 by taking to the ten first (21 to 99, never a multiple of ten, take 2 to 9 more than its ones). Grade 2 is within 100, for the skills built so far: numbers as tens and ones, tens added and taken, two or three two-digit numbers added, and one taken from another.
_Avoid_: Level limit, difficulty setting

**Adult view**:
The grown-up screens behind a hold-to-open gate: holding the child's name tag on the hub for 3 seconds opens the grown-up menu (Progress, Grade, Try a game, Profile). The progress screen shows each skill's **standing**; the grade setting changes the child's grade after a 2-second held confirm. The transfer probes are not built yet.
_Avoid_: Parent mode, dashboard

### Skills and mastery

**Skill**:
One thing a child can do with numbers, such as "see 6 to 10 on a ten frame as 5 and some more". Skills are shared across all games.
_Avoid_: Level, rung, topic

**Skill model**:
The single record, per profile, of every skill, its stage, and its checks. All games read and write it; it decides which skills and stages are available.
_Avoid_: Progress tracker, level system

**Stage**:
How much support a skill is shown with. In order: counters shown, blank frame (visualise), numerals only, missing part. Progress is moving through stages, never to bigger numbers.
_Avoid_: Level, rung, tier

**Marked known**:
A skill a grown-up says the child can do already, one at a time or by picking a starting grade. The child is not asked it, and the grown-up can bring it back. No check has passed, so it is not **mastered**. Picking a starting grade and moving up mark skills today; marking one skill at a time is not built yet.
_Avoid_: Proficient, skipped, mastered (for this)

**Opening questions**:
The 4 unhelped questions a skill can start with, to see whether the child can do it already; 3 or more right skips the practice stages, never the delayed checks. Today only a grade 1 child's unplayed kindergarten skills start this way (placement). Decided 2026-12-27, not built yet: **faster pace**, a grown-up's setting per profile, off by default, gives them to every new skill.
_Avoid_: Test, quiz, speed-up (nothing is timed)

**Speed stage**:
An extra "fast" stage that applies only within 5 for kindergarten and within 10 for grade 1. Teens and quantities past 20 (K) and sums 11 to 20 (grade 1) are mastered at the strategy stage, never by speed. Grade 2 has none.
_Avoid_: Timed mode, race

**First try**:
A child's first answer to an item before any reveal or fix. Only first-try answers count toward the mastery bar.

**Mastery bar**:
The two gates a skill stage must pass: at least 9 of the last 10 first-try answers correct, then all delayed checks. The numbers are starting values to tune.
_Avoid_: Streak, threshold

**Delayed check**:
A short, silent, unhelped question on a later calendar day, at roughly 1, 3 and 7 days after the accuracy gate. It looks like an ordinary question; the child is not told. Since 2026-11-20 "unhelped" means no help before the answer is recorded; showing the model after a recorded miss is decided and not built yet ([ADR 0002](docs/adr/0002-mastery-accuracy-window-plus-delayed-checks.md), clarified).
_Avoid_: Review, quiz, test

**Standing**:
Where a skill is, in the words a grown-up reads: **Not started** (practice has not begun), **Learning** (a stage is still in practice), **Checking it sticks** (every stage through the accuracy gate, checks still to pass) or **Knows it** (mastered). A skill marked known has its own standing, **You said they know it**.
_Avoid_: Grade (that is the school year), score, shaky

**Mastered**:
A skill that has passed all three delayed checks. Only then does the mastery creature arrive.

**Grade complete**:
Every skill of a profile's grade is mastered at every stage. For grade 1 that includes the kindergarten skills it places. The engine's adult summary reports it so the adult can know when to promote; the grown-up progress screen shows it as a banner. The engine never promotes: a grown-up moves the child up from the grown-up menu. A skill **marked known** does not hold the grade back, and the banner says how many were marked.
_Avoid_: Level up, finished, graduated

**Slip**:
A failed delayed check. The skill returns to practice, framed to the child as "let's practise this one". Nothing earned is visibly removed; only the adult view shows the true state.
_Avoid_: Demotion, drop, lose a level

### Playing

**Session**:
One sitting of about 12 to 15 questions with a play break at the midpoint, then the flight or another of the tiger's acts and the rest card. It has no time limit and no daily cap.
_Avoid_: Round, level

**Try-out**:
A grown-up's session of any skill at any stage, opened from the grown-up menu (Try a game). It plays like a session but saves nothing: neither the skill model nor the collection changes.
_Avoid_: Demo mode, test mode

**Play break**:
The unscored break at the midpoint of a session: the run-up, where a tap makes the Sky Tiger hop for stars over the rainbow, then a "Keep playing" button. Where the flight cannot be drawn, or motion is reduced, it is creatures to tap instead.

**Flight**:
The first of the acts: the Sky Tiger's 3D flight after a session's last question, before the rest card, through one of five skies and along the session's own course: the run-up, the leap off the end of the rainbow, flying by dragging a finger, and a glide down to the egg's nest on the moon, as the session's constellation snaps together ahead of it. Its length is fixed; nothing in it can be failed or lost, no number is shown, and it cannot be replayed.
_Avoid_: Level, round, bonus game, mini-game

**Act**:
What the Sky Tiger does at the end of a session, before the rest card, one of four in turn: the flight, **Star tracks** (a dot to dot of the session's constellation, the tiger galloping the lines), **Cloud pounce** (tap a cloud and the tiger pounces for the stars in it) and **Moon dance** (make up a dance from five stones, then watch it). Which one comes from how many sessions the profile had finished, never from the score, first tries or speed. Nothing in an act can be failed or lost, no number is shown, and each ends with the session's constellation whole.
_Avoid_: Mini-game, level, bonus, prize

**Run-up**:
The first part of the flight: the Sky Tiger gallops up a glowing rainbow. At the play break it is all there is: a tap makes the tiger hop for the stars over the rainbow, and it stops before the rainbow's end.

**Sky Tiger**:
The flight's hero, the same for both profiles and outside the theme: a tiger with gold wings, a gold horn and gold sunglasses, drawn in code after a print the owner owns.
_Avoid_: Creature, character (those are the theme's)

**Sky**:
What is around the Sky Tiger in one flight, one of five in this order: cloud canyon, aurora, comet shower, ringed planet, star whale. The flight takes the next each time it comes round, and each other act has its own; so a session's sky comes from how many sessions the profile had finished before it, never from the score, first tries or speed; the run-up at its play break shows the same sky. A try-out starts at the first. Each sky has a big moment of its own in the middle of the flying. The run-up, the length and the landing on the moon are the same in every sky.
_Avoid_: Level, world (the theme's), unlock, prize

**Course**:
Where the stars, star rings, clouds and boost hoops of one flight are, and the stars over the rainbow at its play break. A new one every session, from the same count as the sky, never from the score, first tries or speed; every course has as many rings, clouds and hoops as any other.
_Avoid_: Level, track, stage

**Big moment**:
One thing of a sky's own in the middle of the flying, the same every time that sky is flown through: the canyon's falls of glitter, the aurora's arches, the great comet, the planet's rings of moons, the star whale's spray of stars. It happens whatever the child does and catches nothing.
_Avoid_: Bonus, event, boss

**Rest card**:
The screen at the end of a session, after the flight, where the egg hatches. It has a keep-going button.

**Off-screen prompt**:
The one request at the end of each session to do the maths away from the screen: show it on fingers, build it with real cubes, or say it to a grown-up. The app does not check it.

**Transfer probe**:
One of three quick weekly adult-run checks, recorded in the adult view as pass or not yet, that test whether a skill carries over off the screen.

**Flash**:
Showing a picture (usually a ten frame) briefly, then hiding it. The display time shrinks from about 3 seconds toward 0.5 seconds as accuracy holds; the answer is never timed.

### Maths pictures

**Ten frame**:
A two-row grid of ten boxes, five per row, in which counters sit in structured rows.

**Five frame**:
One row of five boxes, used to see 1 to 5 and to anchor on 5.

**Number bond (part-part-total)**:
A total and two parts that make it, such as 10 as 6 and 4. Drawn the standard way: the total in a circle on top, the two parts in smaller circles below, each joined to the total by a line, labelled "total" and "part" while a child is learning it. Where an equation beside the bond already labels the total (Make-ten mover's missing stage, and its missing part's numerals stage), the bond is labelled only "part" and "part" (owner decision 2026-11-11). Said with "total", never "whole": "The total is 10. One part is 6. What's the other part?". Includes seeing a total as equal groups ("two groups of four"), without multiplication notation.
_Avoid_: Fact family, whole

**Join**:
A number bond asked the other way: two parts are given and the total is asked ("One part is 2. The other part is 3. What's the total?"). It comes before the missing part in each range.
_Avoid_: Combine, sum question

**Work**:
The written steps of a method shown with its picture: the bond of the number broken apart and the two equations in order (8 + 2 = 10, then 10 + 4 = 14; or 14 − 4 = 10, then 10 − 2 = 8). It never shows the number being asked for.
_Avoid_: Working out, solution

**Make-ten**:
Moving part of one number to fill a ten, then naming the total (8 + 6 becomes 10 + 4).
_Avoid_: Bridging, carrying

**Make 10 strategy (subtracting)**:
His name for taking away across 10 by first taking the ones to reach 10, then the rest from the ten (14 − 6: 14 − 4 = 10, then 10 − 2 = 8). The first subtracting method a child meets. The other two are named to the child as he names them: the from 10 strategy (take from ten) and the missing part strategy (owner decision, 2026-11-19).
_Avoid_: Names of our own for his ways

**Tens colour / ones colour**:
The two counter colours every game shares. A full ten is drawn in the tens colour only beside more ones; every other counter, a single full frame included, is in the ones colour.

**Small tens**:
Full tens within 100, each drawn as a small filled ten frame in the tens colour, in a row with a gap after the fifth. 65 is six small tens and 5 on the working frame. On a phone held upright they stand in two rows of five instead, the first five on top (the rows stand for the gap after the fifth).

**Arrangement**:
Where a picture's pieces stand, everything else the same: **wide**, side by side (the iPad, either way up, and a phone held sideways); **stacked**, one above the other (a phone held upright); and, within 100 on an upright phone under 700 px tall, **rows** (the small tens in two rows of five, the working frame and the second place still side by side). The counters, colours, covers and moves are the same in every arrangement. A picture of one frame is never rearranged.
_Avoid_: Layout (that is the screen's), orientation (the arrangement follows the screen, not only how it is held)

**Working frame**:
The one normal-size ten frame beside the small tens, holding a number's ones with its empty boxes in view. Every move within 100 happens on it, as on the ten frame within 20.

**Cover**:
A plain, neutral shape over boxes of a frame, hiding the counters under it until it lifts. Nothing of what is under it is drawn while it is on, not even how many.
_Avoid_: Mask, curtain

**Tens and ones pad**:
The pad for a two-digit total: a row of tens keys (10 to 90) and a row of ones keys (0 to 9), with a readout of the child's picks. The tap that completes the pair answers. It takes the 0 to 20 pad's place exactly.
_Avoid_: Keypad, digit keys

**Compare**:
Two numbers, each as one strip of boxes in one unbroken board, five marked inside it, one strip over the other, box over box, each on its own tinted lane (Match maker). In his order: are they the same; if not, which has more (or fewer); then how many more (or fewer). Said with "more" and "fewer"; no line says "less" today, though the rule book allows it with numbers since 2026-11-19 ("Which number is less?"), keeping "fewer" for things that can be counted (rules R15). Never tied to adding or taking away.
_Avoid_: Less (for things that can be counted), bigger/smaller (for counts), difference (to the child)

**Strip**:
One number in Match maker drawn as one row of boxes (5, 10 or 20) in one unbroken board, so its partner's boxes line up straight beneath it. Five is marked inside the board by a little space and a light dashed divider; in a strip of 20, ten by more space and one dashed line down through both strips. The gap between the two strips is at least twice the widest gap inside one. Used only for comparing; every other game draws the two-by-five ten frame.
_Avoid_: Number line, track

**Same key**:
The "=" key beside a comparing picture: the answer when the two numbers are the same.

**Match them up**:
The comparing help model: a line joins each counter to the one beneath it, and a ring goes round each **extra**.

**Extra**:
A counter of the larger number with none beneath (or above) it to match; ringed in the help model. "How many more" is how many extras.

**Pad guard**:
The rule that a quick repeat tap cannot answer the next part or the fix by accident: a press that began before an answer does not answer, nor does one that begins less than 400 ms after it on the same spot. A quick tap elsewhere answers. It is not a time limit on answers.
_Avoid_: Cooldown, debounce

**Statement**:
A written equation the child judges (Steady scale). Each side is one number or two numbers added, in three forms: sum first (`3 + 2 = 4`), total first (`5 = 4 + 1`) and both sides (`2 + 3 = 4 + 1`). It is read aloud with "is the same as", never "the answer is". About half are true; a false one is out by 1. The child says what each side that adds is worth, then **True** or **False**.
_Avoid_: Sentence, expression, equation (to the child)

**Scale**:
The two-pan picture that stands for a statement's equal sign: a beam on a pivot with a pan at each end, holding that side's counters. It is balanced, with its pointer in the notch, when the two sides are worth the same; otherwise the side worth more goes lower. The sides are never called left or right; a side is picked out by a highlight.
_Avoid_: Seesaw, teeter-totter

**Pan**:
One of the scale's two dishes. It holds one side's counters: a five frame within 5, a ten frame within 10, two ten frames within 20 (the full one first). At the numerals stage it sits under a **cover**.

**Stands**:
The two props that hold the scale's beam still while a question is open. They drop only after the verdict, or as help, so the beam cannot be read before the child has answered.

**Verdict keys**:
The two keys that answer a statement: **True**, with a small balanced scale on it, and **False**, with a small tipped scale on it, drawn the same on every question. Each sends one fixed value whatever the statement.
_Avoid_: Yes and no keys

**Trap**:
A false both-sides statement whose number straight after the equal sign is the first side's total (`3 + 2 = 5 + 1`): the known error of reading "=" as "the answer comes next".

**Card**:
One of the three choices in Many ways: a labelled number bond or an equation with one blank. One card shows the counters' two parts in the counters' order; the other two are wrong on purpose (the same total with different parts, or the same first part with a different second part). A card never shows the same two parts the other way round.
_Avoid_: Option, tile

**Tint**:
How the second part is told from the first in one frame of Many ways: the same round counter in a clearly lighter shade of the same colour, with a dark rim. A ten and some ones need no tint; the ten is in the **tens colour** and the ones in the **ones colour**.

**Story box**:
One of the three boxes in Story boxes: the total over its two parts, each labelled. A number from the story goes in one of them; "?" stands for the number the story does not give.
_Avoid_: Bar, tape diagram

**Cut**:
A line a child makes across a shape in Equal cuts, to divide it into parts. It can be moved until the child checks.
_Avoid_: Slice, split (a split is a number in two parts)

**Equal parts**:
The parts of a shape when every one is the same size. One of them is 1 half, 1 third or 1 fourth.
_Avoid_: Pieces, shares, quarters

**Plank**:
A length with a number on it that a child lays over a gap in Bridge builder. It is as long as its number.
_Avoid_: Rod, bar, log

**Gap**:
The total in Bridge builder: how long a bridge of planks must be.
_Avoid_: River, hole, space

**Way**:
A set of planks that fits a gap. The same planks in another order are the same way.
_Avoid_: Solution, combination

### Rewards, voice and theme

**Collection**:
Everything a child has earned: eggs, hatchlings, mastery creatures and constellations. It only grows; nothing is removed. It holds more than 12 creatures.

**Egg**:
Earned for every finished session whatever the score; hatches on the rest card into a hatchling.

**Hatchling**:
A creature that hatches from an egg: one of a named family, or one of the four newcomers per world, each a kind of its own, that hatch after every family member.

**Constellation**:
A picture made of stars and lines, one for every finished session whatever the score: at the end of the flight the stars fly out ahead of the gliding Sky Tiger and snap into it, and in the other acts the child draws it or finds its stars (on the rest card instead where none was seen to its end). One of a roster of original shapes a child can name (a crown, a rocket, a kite...), in a fixed order, round again after the last. Kept in the collection for good and shown in My sky.
_Avoid_: Badge, trophy, prize, achievement, unlock

**My sky**:
A child's own night sky, opened from the moon button on the hub: every constellation the profile has earned, the newest twinkling, spread over six sky places the Sky Tiger flies through. A tapped constellation wakes: it moves and says its name. Two put together play, then go home. It shows no number: a constellation earned more than once has one small gold star under it, however many times it was earned. It cannot start or replay a flight.
_Avoid_: Gallery, trophy room, collection screen

**Sky place**:
One of the six parts of My sky, in this order: the star sea, the star garden, Star town, the star party, the star snow, and far, far space. Every constellation has its home in one, in the same spot for good. A place nothing lives in yet is dim, and nothing says what will come.
_Avoid_: Level, world (a theme's), album page

**Mastery creature**:
A rarer creature earned when a skill passes its delayed checks. It is the only reward tied to mastery.

**Theme**:
The creatures, art and world wrapped around the maths. It is a swappable layer, separate from the maths and the skill model.

**Voice gate**:
The rule that a question the child had to hear is not scored while the device is muted.

**Recorded voice / device voice**:
Recorded voice is pre-rendered Kokoro clips (voice af_heart), one per sentence piece. Device voice is the iPad's built-in speech, used for a whole line when any recorded piece is missing, and in the throwaway prototype.

## Avoid

The earlier project's words, deliberately not used here: **level**, **rung**, **ladder**, **streak**.
