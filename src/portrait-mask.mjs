// MediaPipe's multiclass model labels background as category zero. Every other
// category belongs to the person: hair, body skin, face skin, clothing, accessories.
export function personAlpha(backgroundConfidence) {
  if (!Number.isFinite(backgroundConfidence)) return 0;
  const foreground = Math.max(0, Math.min(1, 1 - backgroundConfidence));
  const t = Math.max(0, Math.min(1, (foreground - .1) / .8));
  return Math.round(t * t * (3 - 2 * t) * 255);
}
