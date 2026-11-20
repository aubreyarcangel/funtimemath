# Steady scale (throwaway prototype, issue 122)

A two-pan scale that stands for the equal sign, for the owner to try with the two children before deciding whether to build the game. It is not the game: fixed lists, no engine, no skill model, no rewards, nothing saved. The name and every spoken line are placeholders. Delete the folder once the questions below are answered.

**No child has played it.** Everything under "What playing alone showed" comes from an agent clicking through every list in a browser and from reading the screenshots. Treat it as hypotheses until a child is watched.

## Open it

- On a computer: `npm run dev`, then `/src/prototypes/balance/`.
- On the iPad: the branch's preview deploy serves the same address, `/src/prototypes/balance/`. The hub does not link to it.
- Tap Start (this unlocks the voice). Turn the sound up; the device voice says each line and the speaker key repeats it.
- The dark "Grown-up" tab at the bottom switches action, step, range, beam and voice. Each choice is in the address, so a link reopens the same screen.

| Setting | Values | What it is |
| --- | --- | --- |
| `action` | `make`, `judge` | make the pans the same; or say whether they are the same |
| `step` | `counters`, `numerals`, `equations` | the path of question 3 |
| `range` | `5`, `10`, `20` | kindergarten within 5 and within 10; grade 1 within 20 |
| `beam` | `held`, `live` | `live` works for make at the counters step only |
| `voice` | `on`, `off` | the device voice |

Six questions per list, 18 lists, addition only. Nothing is timed and no score is kept or shown.

## Which screen answers which question

| Issue 122's question | Open | Look for |
| --- | --- | --- |
| 1. What does the child do? | `action=make` and `action=judge` at each step; then `beam=live` at `step=counters` | Which action the child understands without help. Whether the child thinks before "Let go", or taps and waits for the beam. |
| 2. Does the picture carry the meaning without words? | `step=counters`, `voice=off` | Whether the child reads "the lower pan has more" and "flat with the pointer in its notch means the same". Whether the two stands read as "held, not decided yet". |
| 3. From counters to numerals | the same action at `counters`, then `numerals`, then `equations` | Where the child stops being able to answer. Whether cards on the pans help before a written equation, or are the same step twice. |
| 4. After a wrong answer | answer wrongly on purpose at each step | Whether the child looks at the tipped beam and the counters before trying again, or just taps another key. |
| 5. One game or two? | the same lists at `range=5`, `10` and `20` | Whether the 5-year-old and the 7-year-old are doing the same thing with different numbers, or different things. |

## How it plays

- **The beam is held until the child answers.** Two stands prop the pans. On the answer the stands drop: the beam stays flat with the pointer in its notch, or tips toward the pan with more, always by the same angle.
- **Make, counters:** the child's pan has a gold ring. Tapping an empty box fills the frame up to that box; tapping a counter takes it and every one after it. "Let go" releases the beam.
- **Make, numerals:** the frames are under covers and the pans carry numeral cards with no sign; one card is empty. A number key fills it and answers.
- **Make, equations:** the equation is written along the beam with one blank, total first (`7 = 4 + ▢`), both sides (`3 + 4 = 5 + ▢`), and now and then the usual form. It is read "7 is the same as 4 plus what?".
- **Judge:** two keys, "Same" and "Not the same"; at the equations step "True" and "Not true".
- **After a miss:** the beam shows the truth, the covers lift, each side's total is written under its pan, the line says "Look at the scale." and asks again. The counters stay in view. For make, the beam is then live while the child fixes it.
- **After a right answer:** the same picture, one plain line ("Yes. 3 plus 4 is the same as 5 plus 2."), and a Next key.

## What playing alone showed

### 1. What the child does

- Both actions play at all three steps.
- **Make at the counters step needs no number.** Both frames fill top row first, so copying the other pan's pattern box for box solves it. It may still be the right first meeting with the scale; only watching will tell.
- **With the live beam, trial and error is enough.** The question ends the moment the pans match. With the held beam the child has to commit before seeing anything.
- **Make at the numerals and equations steps is a missing-number question** with the blank on either side and the total sometimes first. This is the part no existing game has.
- **Judge with one numeral on each pan is reading two numerals.** It becomes arithmetic only when a pan carries two cards.

### 2. The picture

- Held (stands, no pointer), tipped (pointer off its notch) and balanced (pointer in a filled notch) look different. The balanced sign is small and quiet beside the beam.
- The tilt is the same whatever the difference, so the picture says "more", never "how many more".
- **Within 20 the shared colours add noise.** A full ten beside more ones is drawn in the tens colour, so the child's pan turns from one colour to the other at the 11th counter, and a pan of 10 and a pan of 14 differ in colour as well as in count.
- A pan that shows two parts marks the second part's counters with a white dot. The dot is small and partly merges with the counter's shine on smaller screens.

### 3. Counters to numerals to equations

- The path works mechanically: counters; numeral cards on covered pans; an equation along the beam with the pans covered.
- With no sign, two cards "2" and "2" read as 22 until the gap between cards was widened. The numerals step reads its cards "4 and 3", so its confirmation is "4 and 3 is the same as 7".
- At the equations step the scale is covered, so the equation carries the whole question and the scale comes back only as the check.

### 4. After a wrong answer

- No word or mark says the answer was not right; the beam, the counters and the totals do.
- **In judge, the second try carries no information**: with two keys, the other one is right. The beam does the teaching and the second tap is a formality.
- Nothing shows which key was pressed.
- A very large pick at range 20 (10 and 20) grows a third frame on the pan and the picture rescales.

### 5. One game or two

One picture, one flow and one set of keys serve all three ranges, so it is one build. What the child does differs:

- **Within 5 and within 10** the counters and numeral cards are the work: what the scale means, same amounts, a missing number within 10.
- **Within 20** the counters are busy (two frames a pan, the colour change at ten) and are needed mainly as the model after a miss. The work is the equations, and the useful ones are the make-ten forms (`8 + 6 = 10 + 4`, `14 = 10 + 4`), which tie the scale to Make-ten mover.

My reading, from playing alone: one game with one picture, whose kindergarten part lives at the first two steps and whose grade 1 part lives at the third.

## What I would change

- Draw the balanced sign larger.
- Find a clearer mark than the white dot for a pan's second part.
- In judge, follow a miss with a question that needs the model (Match maker asks which has more, then how many more), not the same two keys.
- Keep a pan from outgrowing its frames after an oversized pick.
- Decide whether within 5 uses a five frame; the prototype uses a ten frame everywhere.
- The counters step is too small to tap on a phone held upright (boxes about 14 px). It was sized for the iPad.

## What could not be settled without watching a child

- Whether a 5-year-old reads the lower pan as "more" unprompted.
- Whether the stands read as "held", and whether "Let go" is understood.
- Held or live beam at the counters step: which one the child learns from.
- Whether the child predicts before the release or taps and waits.
- Whether the words "true" and "not true" mean anything to the 5-year-old.
- Whether the numeral cards are a useful step before the written equation.
- Whether a miss sends the child to the counters or to another key.
- Whether a child who reads "=" as "the answer comes next" falls for the trap questions (`3 + 2 = 5 + 1`), and whether the scale changes that.
- How long a list of six holds each child.

## What it takes from his teaching, and how the screen differs

Taken, as method (rules R20 and R177; the teacher guide notes for kindergarten units 3, 4, 7 and 8 and grade 1 units 2, 4 and 5, cited in the rule book as TG K U3 and so on):

- A balance stands for the equal sign from kindergarten: the same value on both sides is balanced, different values are not, and the lower side is the greater value.
- The equal sign is said "is the same as".
- Statements are judged true or not true, equations are written with the total first and with an operation on both sides, and one known error is set as a trap (the number after the sign is the first side's total).
- A missing number is found by looking at both sides.
- Each side's total is written by that side after the answer.
- Predict first, then check against the model.

Different from him, on a decided rule: no clock (R178); after a miss the model is shown and the child tries again (R177); "left" and "right" are never said (R16).

His lesson screen, as the notes describe it: a grey see-saw with a ten frame on each pan, two oval buttons above it, the equation with each side's sum under a bracket, the working in orange. Ours: pans that hang from a beam on a stand in the app's navy; stands that hold the beam until the answer; a pointer and notch for balanced; covers over the frames; the shared counters and frames; keys below the picture in the app's own style; the equation laid along the beam; a gold ring for the child's pan. No name, title, artwork, text or screen of his is used, and nothing here reads from the reference folder.
