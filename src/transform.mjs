const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export function moveLayer(layer, origin, dx, dy, snap = false) {
  const x = layer === 'photo' ? origin.x + dx : origin.outfitX + dx;
  const centered = snap && Math.abs(x) < 1.5 ? 0 : x;
  return layer === 'photo' ? { x: clamp(centered, -40, 40), y: clamp(origin.y + dy, -40, 40) }
    : { outfitX: clamp(centered, -30, 30), outfitY: clamp(origin.outfitY + dy, 5, 70) };
}
export function resizeLayer(layer, origin, factor) {
  if (layer === 'photo') return { zoom: clamp(origin.zoom * factor, .5, 2.5) };
  const outfitScale = clamp(origin.outfitScale * factor, 70, 170);
  // Anchor the resize around the collar instead of moving it down as it grows.
  return { outfitScale, outfitY: clamp(origin.outfitY + (origin.outfitScale - outfitScale) * .4 * (origin.outfitAspect || 1), 5, 70) };
}
export function stretchOutfit(origin, axis, factor) {
  const aspect = origin.outfitAspect || 1;
  if (axis === 'vertical') {
    const outfitAspect = clamp(aspect * factor, .65, 1.5);
    return { outfitAspect, outfitY: clamp(origin.outfitY + origin.outfitScale * (aspect-outfitAspect) * .4, 5, 70) };
  }
  let outfitScale = clamp(origin.outfitScale * factor, 70, 170);
  const outfitAspect = clamp(origin.outfitScale * aspect / outfitScale, .65, 1.5);
  outfitScale = origin.outfitScale * aspect / outfitAspect;
  return { outfitScale, outfitAspect };
}
