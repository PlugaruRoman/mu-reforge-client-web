// The pure half of the debuff rows: how high a row stands over its owner, and where on the screen.

/** More rows than this are noise: the nearest characters win. */
export const MAX_ROWS = 24;

/** The icon's edge as a share of the view's height, as our C++ client's. */
const ICON_SHARE = 0.042;
const MIN_ICON = 26;
const MAX_ICON = 90;
const GAP_SHARE = 0.04;
/** The row of a giant whose head is above the screen stays in view, under the target's bar. */
const TOP_SHARE = 0.08;
const SCREEN_MARGIN = 50;

/** The row follows the head (a mount, a transformation) but not the nods and blows of the animation. */
const IGNORED_HEIGHT_CHANGE = 0.25;
/** Share of the way a second at 60 frames covers 0.15 a frame. */
const EASE_PER_SECOND = 9.75;

export const iconSize = (viewH: number): number => Math.round(Math.min(MAX_ICON, Math.max(MIN_ICON, viewH * ICON_SHARE)));

export interface RowHeight {
  shown: number;
  target: number;
}

export function stepHeight(height: RowHeight, measured: number, dt: number): number {
  if (Math.abs(measured - height.target) > IGNORED_HEIGHT_CHANGE) height.target = measured;
  height.shown += (height.target - height.shown) * (1 - Math.exp(-EASE_PER_SECOND * dt));
  return height.shown;
}

/** The bottom of the row: over the head, over the name and the party bar when they are up, and in view for a boss. Null off the screen. */
export function rowBottom(
  x: number,
  headY: number,
  tagTop: number | undefined,
  barTop: number | undefined,
  isBoss: boolean,
  size: number,
  viewW: number,
  viewH: number
): number | null {
  if (x < -SCREEN_MARGIN || x > viewW + SCREEN_MARGIN || headY > viewH + SCREEN_MARGIN) return null;
  if (headY < -SCREEN_MARGIN && !isBoss) return null;
  const bottom = Math.min(headY, tagTop ?? headY, barTop ?? headY) - size * GAP_SHARE;
  return isBoss ? Math.max(bottom, viewH * TOP_SHARE + size) : bottom;
}
