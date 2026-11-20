/** The shared frame pictures: layout (pure) and a thin SVG renderer. Reused by every game. */
export { capacity, isPictureKind, layoutFrame, type Cell, type FrameLayout, type PictureKind } from './layout';
export { FRAME_FILL, FRAME_LINE, ONES_COLOUR, TENS_COLOUR, renderFrames, type RenderOptions } from './render';
export { layoutMakeTen, layoutTensAndOnes, tenFrameRows, type Box, type FrameRows, type MakeTenLayout, type MakeTenScene, type Move, type TensAndOnesLayout } from './make-ten';
export { layoutTakeAcrossTen, type Cover, type TakeAcrossTenLayout, type TakeFrame, type TakeGroup, type TakeScene } from './take-across-ten';
export { COVER_COLOUR, layoutSplit, renderSplit, type SplitCell, type SplitFrame, type SplitLayout, type SplitState } from './split';
export { MAKE_TEN_GEOMETRY, makeTenPositions, renderMakeTen, type MakeTenState } from './make-ten-render';
export { TENS_AND_ONES_GEOMETRY, renderTensAndOnes } from './tens-and-ones-render';
export { TAKE_ACROSS_TEN_GEOMETRY, renderTakeAcrossTen, type TakeAcrossTenState } from './take-across-ten-render';
export { BOND_BLANK, BOND_UNKNOWN, bondLabel, bondNum, drawBond, drawStep, layoutBond, renderBond, stepWidth, type Bond, type BondCell, type BondLabels, type MathItem, type PictureWork } from './bond';
export { FIVE_AND_FIVE_GEOMETRY, layoutFiveAndFive, renderFiveAndFive, type FiveAndFiveLayout, type FiveAndFiveState } from './five-and-five';
export { layoutFramesTo100, type FramesTo100Layout } from './frames-to-100';
export { FRAMES_TO_100_GEOMETRY, renderFramesTo100 } from './frames-to-100-render';
export { isTakeWithin100, layoutTakeWithin100, type TakeWithin100Group, type TakeWithin100Layout, type TakeWithin100Scene } from './take-within-100';
export { TAKE_WITHIN_100_GEOMETRY, renderTakeWithin100, type TakeWithin100State } from './take-within-100-render';
export { COMPARE_GEOMETRY, layoutCompare, renderCompare, type CompareLayout, type CompareOptions, type StripLayout } from './compare';
export { STACK_GAP, type Arrangement } from './arrangement';
export { SHIFT_ARROW_COLOUR, layoutShiftTen, renderShiftBond, renderShiftTen, type ShiftBond, type ShiftTenLayout, type ShiftTenOptions, type ShiftTenState } from './shift-ten';
export { PARTS_GEOMETRY, PARTS_RING, PART_TINT, PART_TINT_RIM, layoutParts, partsBond, renderParts, ringOutline, type PartFill, type PartsBox, type PartsCounter, type PartsLayout, type PartsNumber, type PartsOptions, type PartsRing } from './parts';
