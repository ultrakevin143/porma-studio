import { compositionGeometry } from './composition.mjs';
import type { PhotoSettings } from './photo';
import { drawWarpedGarment, warpActive } from './warp.mjs';
import { maskedGarment, maskedImage } from './garment-mask';
import { paintPortrait } from './photo-lighting';

type PortraitImage = (HTMLImageElement | ImageBitmap);
export function paintPhoto(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  image: PortraitImage, garment: PortraitImage | undefined, settings: PhotoSettings,
  width: number, height: number, original = false, restoreImage?: PortraitImage) {
  ctx.fillStyle = original ? '#ffffff' : settings.background;
  ctx.fillRect(0, 0, width, height);
  const geometry = compositionGeometry(image, settings, width, height, garment);
  const p = geometry.photo;
  const portrait = original ? image : maskedImage(image,settings.photoErase,width,restoreImage);
  paintPortrait(ctx,portrait,p,settings,width,height,original);
  if (garment && geometry.garment) {
    const g = geometry.garment;
    const fabric = maskedGarment(garment,settings.outfitErase,width);
    ctx.save();
    ctx.translate(g.x + g.width / 2, g.y + g.height * .4);
    ctx.rotate((settings.outfitRotation || 0) * Math.PI / 180);
    if (warpActive(settings.outfitWarp)) drawWarpedGarment(ctx, fabric, g, settings.outfitWarp);
    else ctx.drawImage(fabric, -g.width / 2, -g.height * .4, g.width, g.height);
    ctx.restore();
  }
  if (!original && settings.nameEnabled && settings.name.trim()) {
    const strip = width * .10;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, height - strip, width, strip);
    ctx.fillStyle = '#111111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let fontSize = width * .037;
    ctx.font = `700 ${fontSize}px Manrope Variable, sans-serif`;
    const text = settings.name.trim();
    while (ctx.measureText(text).width > width * .94 && fontSize > width * .015) {
      fontSize -= .5; ctx.font = `700 ${fontSize}px Manrope Variable, sans-serif`;
    }
    ctx.fillText(text, width / 2, height - strip / 2, width * .94);
  }
}
