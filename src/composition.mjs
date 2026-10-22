// A square is the common editing stage. Taller formats reveal more above/below
// that stage; changing the format must never move a collar relative to a face.
export function compositionGeometry(image, settings, width, height, garment) {
  const offsetY = (height - width) / 2;
  const scale = Math.max(width / image.width, width / image.height) * settings.zoom;
  const w = image.width * scale, h = image.height * scale;
  const photo = { x: (width - w) / 2 + settings.x * width / 100,
    y: (height - h) / 2 + settings.y * width / 100, width: w, height: h };
  if (!garment) return { photo };
  const gw = width * settings.outfitScale / 100;
  return { photo, garment: { x: (width - gw) / 2 + width * settings.outfitX / 100,
    y: offsetY + width * settings.outfitY / 100, width: gw, height: gw * garment.height / garment.width * (settings.outfitAspect || 1) } };
}
