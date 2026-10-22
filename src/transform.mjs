const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export function moveLayer(layer, origin, dx, dy) {
  return layer === 'photo' ? { x: clamp(origin.x + dx, -40, 40), y: clamp(origin.y + dy, -40, 40) }
    : { outfitX: clamp(origin.outfitX + dx, -30, 30), outfitY: clamp(origin.outfitY + dy, 5, 70) };
}
export function resizeLayer(layer, origin, factor) {
  if (layer === 'photo') return { zoom: clamp(origin.zoom * factor, .5, 2.5) };
  const outfitScale = clamp(origin.outfitScale * factor, 70, 170);
  // Anchor the resize around the collar instead of moving it down as it grows.
  return { outfitScale, outfitY: clamp(origin.outfitY + (origin.outfitScale - outfitScale) * .4, 5, 70) };
}
