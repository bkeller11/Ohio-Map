/**
 * Compute tooltip position given pointer coords and tooltip box dimensions.
 *
 * The tooltip is anchored to the cursor with a configurable gutter, and
 * automatically flipped along either axis if it would overflow the viewport.
 * This is critical for the "feels native" UX on edge polygons.
 */
export interface TooltipPlacement {
  left: number;
  top: number;
  /** Indicates which sides the anchor ended up on (for stylistic tweaks). */
  flippedX: boolean;
  flippedY: boolean;
}

export function placeTooltip(
  pointerX: number,
  pointerY: number,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  gutter = 16,
): TooltipPlacement {
  let left = pointerX + gutter;
  let top = pointerY + gutter;
  let flippedX = false;
  let flippedY = false;

  if (left + width + gutter > viewportWidth) {
    left = pointerX - width - gutter;
    flippedX = true;
  }
  if (top + height + gutter > viewportHeight) {
    top = pointerY - height - gutter;
    flippedY = true;
  }
  // Clamp to viewport.
  left = Math.max(gutter, Math.min(viewportWidth - width - gutter, left));
  top = Math.max(gutter, Math.min(viewportHeight - height - gutter, top));

  return { left, top, flippedX, flippedY };
}
