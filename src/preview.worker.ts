/// <reference lib="webworker" />
import fontUrl from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2?url';
import type { PhotoSettings } from './photo';

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = async (event: MessageEvent<{ source: string; settings: PhotoSettings }>) => {
  const { source, settings } = event.data;
  let image: ImageBitmap | undefined;
  let garment: ImageBitmap | undefined;
  try {
    image = await createImageBitmap(await fetch(source).then(r => r.blob()));
    if (settings.outfit !== 'original') garment = await createImageBitmap(await fetch(`/assets/${settings.outfit}-template.png`).then(r => r.blob()));
    if (settings.nameEnabled && settings.name.trim()) {
      const font = new FontFace('Manrope Variable', `url(${fontUrl})`, { weight: '200 800' });
      await font.load(); self.fonts.add(font);
    }
    const entries = [];
    for (const size of [{ id: 'one', w: 1, h: 1 }, { id: 'two', w: 1, h: 1 }, { id: 'passport', w: 35, h: 45 }]) {
      const width = 360, height = Math.round(360 * size.h / size.w);
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = settings.background; ctx.fillRect(0, 0, width, height);
      const scale = Math.max(width / image.width, height / image.height) * settings.zoom;
      const w = image.width * scale, h = image.height * scale;
      ctx.filter = `brightness(${settings.brightness}%)`;
      ctx.drawImage(image, (width - w) / 2 + settings.x * width / 100, (height - h) / 2 + settings.y * height / 100, w, h);
      ctx.filter = 'none';
      if (garment) {
        const gw = width * settings.outfitScale / 100;
        ctx.drawImage(garment, (width - gw) / 2 + width * settings.outfitX / 100, height * settings.outfitY / 100, gw, gw * garment.height / garment.width);
      }
      if (settings.nameEnabled && settings.name.trim()) {
        const strip = height * .1;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, height - strip, width, strip);
        ctx.fillStyle = '#111111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        let fontSize = height * .037;
        ctx.font = `700 ${fontSize}px Manrope Variable, sans-serif`;
        while (ctx.measureText(settings.name.trim()).width > width * .94 && fontSize > height * .015) { fontSize -= .5; ctx.font = `700 ${fontSize}px Manrope Variable, sans-serif`; }
        ctx.fillText(settings.name.trim(), width / 2, height - strip / 2, width * .94);
      }
      entries.push([size.id, await canvas.convertToBlob({ type: 'image/jpeg', quality: .9 })]);
    }
    scope.postMessage({ entries });
  } catch {
    scope.postMessage({ error: true });
  } finally { image?.close(); garment?.close(); }
};
