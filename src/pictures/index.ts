/** The shared frame pictures: layout (pure) and a thin SVG renderer. Reused by every game. */
export { capacity, isPictureKind, layoutFrame, type Cell, type FrameLayout, type PictureKind } from './layout';
export { FRAME_FILL, FRAME_LINE, ONES_COLOUR, TENS_COLOUR, renderFrames, type RenderOptions } from './render';
export { COVER_COLOUR, layoutSplit, renderSplit, type SplitCell, type SplitFrame, type SplitLayout, type SplitRenderOptions } from './split';
