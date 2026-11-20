# Many ways (throwaway prototype, issue 122)

The child matches one number shown in different forms: counters on a ten frame, a number bond, an equation, a numeral. It is the second prototype of issue 122, for the owner to try with the two children. It is not a game: fixed lists, no engine, no skill model, no rewards, nothing saved. The name and every spoken line are placeholders. Delete the folder once the questions below are answered.

**No child has played it.** Everything under "What playing alone showed" comes from an agent clicking through every list in a browser and from reading the screenshots. Treat it as hypotheses until a child is watched.

## Open it

- On a computer: `npm run dev`, then `/src/prototypes/same-number/`.
- On the iPad: the branch's preview deploy serves the same address. The hub does not link to it.
- Tap Start (this unlocks the voice). The dark "Grown-up" tab at the bottom switches the settings; each is in the address.

| Setting | Values | What it is |
| --- | --- | --- |
| `action` | `pick`, `pairs` | pick the one card of three that shows the same number as the top card; or find the three pairs among six cards |
| `step` | `counters`, `symbols` | counters are part of the question; or no counters until a miss |
| `range` | `10`, `20` | kindergarten within 10; grade 1 within 20 |
| `totals` | `hidden`, `shown` | a bond's total and an equation's total are blank; or written in |
| `voice` | `on`, `off` | the device voice |

Six questions per pick list, four boards per pairs list, eight lists, addition only. Nothing is timed and no score is kept or shown.

## The questions it is built to answer

Issue 122 gives this prototype no questions of its own, only "same rules, same README". These five are the planning agent's, shaped like the balance prototype's.

| Question | Open | Look for |
| --- | --- | --- |
| 1. What does the child do? | `action=pick`, then `action=pairs` | Which the child understands without help, and which keeps the child thinking about number. |
| 2. Do the forms have to be worked out? | `totals=hidden`, then `totals=shown` | Whether the child adds the parts or hunts for a matching numeral. |
| 3. From counters to symbols | `step=counters`, then `step=symbols` | Where the child stops being able to answer without the counters. |
| 4. After a wrong answer | tap a card that does not match | Whether the child compares the two sets of counters before trying again. |
| 5. One game or two? | `range=10`, then `range=20` | Whether both children are doing the same thing with different numbers. |

## How it plays

- **Pick:** the top card has a gold edge; three cards sit below it. One shows the same number. Of the other two, each is within 2 of it or shares a part with it, and each list has a trap: a card that contains the top card's number as a part (top card 7; the card `7 + 1 = ▢`).
- **Pairs:** six cards face up. Tap one (it lifts), then another. A found pair takes a shared tint and its totals are written in.
- **After a miss:** the cards tapped show their number as counters on ten frames beneath the form, at one size, and keep them. A blank stays blank, so the miss does not hand over the number. The line says "Look at the counters." and asks again.
- **After a right answer:** the counters appear under both cards, blanks are filled, one plain line ("Yes. 3 plus 4 is the same as 7."), then Next (in pairs, once the board is done).

## What playing alone showed

### 1. Pick or pairs

- Both play. In pick, a miss leaves two cards to choose from, so the second try still needs thought.
- **Pairs can be finished by trial and error.** Tapping pairs at random took 2 to 4 misses a board. Each miss adds counters, so a board drifts toward "match the counters".

### 2. Totals hidden or shown

- **With totals shown, no adding is needed.** Every symbol card carries its number, so the child matches written numerals and never uses the parts.
- With totals hidden, a numeral on top against bonds and equations needs real adding. A bond or equation on top against numerals becomes "work out the total, then find it".

### 3. Counters to symbols

- At the counters step the child can always count the frame. Within 20 the full ten in the tens colour makes that quick.
- At the symbols step nothing can be counted until a miss.

### 4. After a wrong answer

- No word or mark says the answer was not right; the counters under the two cards do.
- Once any card shows counters, every card takes a taller shape so the counters line up. The forms get small: on the iPad a pairs card's bond has circles of about 30 px, and on a phone the bond's numbers are hard to read. A frame card then has an empty band on top.

### 5. One game or two

The same cards and flow serve both ranges. Within 10 the work is seeing or adding small parts; within 20 it is seeing a teen as ten and some more (`10 and 4`, `8 + 6`, `14`). From playing alone it reads as one game.

## What I would change

- Drop `totals=shown`, unless watching shows the 5-year-old needs it as a first step.
- Give a bond more room on a card once counters are showing.
- In pairs, limit how far trial and error can carry a board (for example, fewer cards at first).
- Size it for the phone only if the owner wants it there; it was sized for the iPad.

## What could not be settled without watching a child

- Whether the 5-year-old can read a bond or an equation with a blank total at all.
- Whether a child adds the parts or guesses and waits for the counters.
- Whether the trap cards catch a child who matches on the numeral they can see.
- Whether three forms on one screen are too much for the 5-year-old (the research found no test of showing frame, bond and equation together at this age).
- Whether pairs holds a child longer than pick, and whether that time is spent on number.

## How this overlaps the games already built

Each of the four games already moves a skill from counters to a bond to an equation inside itself, and Bond builder already asks for the total of two parts. With totals shown this prototype asks for less than they do; with totals hidden it asks for much the same in a different wrapper. That is a reason to weigh before building it as a game.

## What it takes from his teaching, and how the screen differs

Taken, as method: joining the same value shown in different forms. The puzzle catalog lists it in more units than any other mechanic (15 of the 36 units from kindergarten to grade 2): frames to bonds, frames to equations with a missing number, teen numbers as ten and ones. His pages set look-alike traps (several frames that share a full top row); ours is a card that shares a visible number, which is our own.

Different from him, on a decided rule: after a miss the model is shown and the child tries again (R177); nothing is timed (R178).

His pages, as the notes describe them: two or three columns of items in different orders, joined by lines the child draws, so the lines cross. Ours: cards on a table, chosen by a tap, with no columns, dots or lines; the shared counters, frames and number bond; counters under a card as the check. No name, title, artwork, text or page of his is used, and nothing here reads from the reference folder.
