# Recorded Kokoro voice with whole-line device fallback

Status: accepted

## Context

Every prompt must be spoken because nothing depends on reading. The children know the Kokoro voice af_heart from the earlier project. iOS device speech is parked when the tab is backgrounded and varies by device.

## Decision

Pre-render Kokoro TTS clips with voice af_heart, one clip per sentence piece, and cache them for offline use. A test checks that every spoken line has a clip. If any piece of a line is missing, the whole line uses the device voice, never a mix. The throwaway prototype uses the device voice; recording starts once spoken lines settle.

## Consequences

- Changing a spoken line means re-rendering clips, so lines should settle before recording.
- The locally cached Kokoro model is reused if present; the owner is asked before downloading it (about 350 MB).
- Clips add to the offline cache size; how large is not decided yet.
- The voice gate (a question the child had to hear is not scored while muted) depends on the voice being a defined line, not free text.
