import type { SelectionRect } from '../shared/messages';

export type CropBounds = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
};

/**
 * Convert CSS-pixel selection coordinates to physical image pixel bounds.
 * Scaling by image/viewport dimensions naturally accounts for both
 * devicePixelRatio and browser zoom without double-multiplying.
 */
export function calculateCropBounds(
  selection: SelectionRect,
  imageWidth: number,
  imageHeight: number,
): CropBounds | null {
  if (
    !Number.isFinite(imageWidth)
    || !Number.isFinite(imageHeight)
    || imageWidth <= 0
    || imageHeight <= 0
    || selection.viewportWidth <= 0
    || selection.viewportHeight <= 0
    || selection.width <= 0
    || selection.height <= 0
  ) {
    return null;
  }

  const scaleX = imageWidth / selection.viewportWidth;
  const scaleY = imageHeight / selection.viewportHeight;

  const rawLeft = Math.round(selection.x * scaleX);
  const rawTop = Math.round(selection.y * scaleY);
  const rawRight = Math.round((selection.x + selection.width) * scaleX);
  const rawBottom = Math.round((selection.y + selection.height) * scaleY);

  const sx = Math.max(0, Math.min(rawLeft, imageWidth - 1));
  const sy = Math.max(0, Math.min(rawTop, imageHeight - 1));
  const right = Math.max(sx + 1, Math.min(rawRight, imageWidth));
  const bottom = Math.max(sy + 1, Math.min(rawBottom, imageHeight));

  const sw = right - sx;
  const sh = bottom - sy;

  if (sw < 1 || sh < 1) {
    return null;
  }

  return { sx, sy, sw, sh };
}
