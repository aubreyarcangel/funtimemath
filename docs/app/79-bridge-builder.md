# Interpretation 79: Bridge builder

79. **Bridge builder** (picked by the owner from three prototypes, 2026-12-27; [teaching page](../teaching/bridge-builder.md)). Planks that add up to a gap, twice, in two ways. Code: [src/games/bridge-builder/](../../src/games/bridge-builder/), the maths [bridge.ts](../../src/pictures/bridge.ts), the drawing [bridge-render.ts](../../src/pictures/bridge-render.ts).

    - **The child's planks are kept on the page**, as Equal cuts' lines are (Interpretation 75): [building.ts](../../src/games/bridge-builder/building.ts) carries them through the help, and the first way through the second.
    - **Answering.** Check is a pad key (`.num-btn`) whose `data-value` is a `BRIDGE_RESULT`. It is off until there are two planks. The plank keys and Undo are not pad keys.
    - **The keys** are 1 to 5 with Undo, and 6 to 10 with Check, in two rows of six on every screen. Within 10 there is no 10, which could never be one of two.
    - **The crossing** is a step between the two parts, 1.6 s, and the celebration's; with reduced motion the character stands on the far bank at once. `Decor` has a second pose, `wait`, for the character before it crosses.
    - **Too long.** Planks that run off the picture are cut at its edge, their number in the part still seen.
    - **Hub tile.** No full hue is left, and the browns and greys tried fall within 30 of another tile in protan or deutan vision. One tile may now be **soft** (lightness L* 75 to 85, chroma C* at most 35), let off the hue gap; every other colour test holds it. Pale blue `#a8ccfc` is built for now; the owner has not confirmed it. The places are a stack of planks and a jetty, since Bond builder's are both bridges.
    - **The hub with nine games.** Five over four sideways on an iPad, the character a little smaller; three rows of three upright; on a phone upright the ninth stands beside the character in the fifth row; on a phone sideways five over four.
    - **Measurements** (`npm run measure`, 2026-12-27, Chromium): both skills at both stages, the phone sizes with their insets and the iPad sizes, both worlds, a wrong first try at each part: no problems. `npm run flight-check -- --hub-only`: no problems. Not checked: the read-aloud voice, a real iPad or phone, a child.
