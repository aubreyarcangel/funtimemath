/** Spoken lines and the speaker. Every prompt is spoken; nothing depends on reading. */
export { LINES, PART_NAMES, allSampleUtterances, storyLines, constellationName, nickname, offScreenKinds, themed, type OffScreenKind } from './catalogue';
export { lineText, utteranceText, type Line, type Piece, type Utterance } from './line';
export { browserSpeechDeps, createDeviceSpeaker, createSilentSpeaker, spokenMsEstimate, type SpeakResult, type Speaker, type SpeechLike, type UtteranceLike } from './speaker';
