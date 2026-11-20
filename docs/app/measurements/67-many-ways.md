# Measurements for Interpretation 67: Many ways

Back to [Interpretation 67](../67-many-ways.md).

**Measured with `npm run measure`** (2026-11-20, Chromium, device scale 2, the font of a cloud session; [measuring.md](../../agents/measuring.md)): the three skills at the four iPad sizes and the four phone sizes with their insets, both worlds, every state reached with a wrong first try at each part (asked, helped, the blank, the blank helped, the celebration). The questions: 3 and 2 within 5; 3 and 6 on bond cards and 5 and 3 on equation cards within 10; a ten and 4 with the total blank and with the ones blank. 300 screens at the iPad sizes and 400 at the phone sizes: **no problem** (nothing outside the screen, under the top bar, over the pad's place or over the character's drawing; the celebration card never meets the frame's panel or the cards; the panel, its drawing, the row of cards, each card and the pad's place are the same box in every state of a question).

**Counter diameters** (px):

| Size | Within 5 | Within 10 | Teens |
| --- | --- | --- | --- |
| 1180×820 | 122.2 | 90.3 | 63.5 |
| 1024×768 (inset 0, 20, 34) | 105.3 | 75.5, 69.2, 64.8 | 52.8, 46.5, 42.1 |
| 820×1180 | 82.7 | 82.7 | 42.9 |
| 744×1133 | 74.2 | 74.2 | 38.5 |
| 393×659 and 393×852 (inset 0, 34) | 38.3 | 38.3 | 19.9 |
| 852×393 (inset 0, 21) | 35.3 | 35.3 | 18.3 |
| 852×283 (inset 0, 21) | 35.3 | 35.3, 30.3 | 20.5, 13.9 |

The smallest, 13.9 px, is a teen on a phone held sideways with Safari's tab bar and the bottom inset; every screen is over the 12 px floor.

**Cards** (each, px): 213.4 × 158 at 1180×820 and 1024×768; 221.4 × 164 at 820×1180 and 744×1133; 102.3 × 78.2 at 393×659 and 99 × 75.7 at 393×852; 150.1 × 114 at 852×393 and at 852×283 within 10, 122.1 × 93 at 852×283 for a teen (94 × 72 with the inset). A bond's numbers on a card stand about 30 px tall at 1180×820 and about 16 px on a phone held upright (their text boxes).

**Played in Chromium with real taps** (Playwright, the built app served by `vite preview`, from the grown-up menu's Try a game): each skill at 1180×820, 744×1133 and 393×659, through a right answer, a wrong match then a right fix, a wrong match twice (the right card shown, then the blank), a wrong blank then a right fix, and a wrong blank twice; the screenshots were looked at for overlap, cut-off pieces, the two parts told apart, the cards' bonds readable and each ring reading as one group. Both worlds' hub tiles, with the sand tile and the redrawn fossil slabs, at 1180×820.
