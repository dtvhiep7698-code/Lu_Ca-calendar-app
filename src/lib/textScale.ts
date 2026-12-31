export const LARGE_TEXT_SCALE = 1.5;

export function textBoost(fontScale: number, maxScale = LARGE_TEXT_SCALE): number {
  return Math.max(1, Math.min(LARGE_TEXT_SCALE, maxScale) / fontScale);
}
