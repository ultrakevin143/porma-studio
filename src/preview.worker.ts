/// <reference lib="webworker" />
import fontUrl from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2?url';
import type { PhotoSettings } from './photo';
import { paintPhoto } from './paint-photo';

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = async (event: MessageEvent<{ source: string; originalSource?: string; settings: PhotoSettings }>) => {
  const { source, originalSource, settings } = event.data;
  let image: ImageBitmap | undefined;
  let garment: ImageBitmap | undefined;
  let restoreImage: ImageBitmap | undefined;
  try {
    image = await createImageBitmap(await fetch(source).then(r => r.blob()));
    if (originalSource && settings.photoErase?.some(stroke => stroke.restore)) restoreImage = await createImageBitmap(await fetch(originalSource).then(r=>r.blob()));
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
      paintPhoto(ctx, image, garment, settings, width, height, false, restoreImage);
      entries.push([size.id, await canvas.convertToBlob({ type: 'image/jpeg', quality: .9 })]);
    }
    scope.postMessage({ entries });
  } catch {
    scope.postMessage({ error: true });
  } finally { image?.close(); garment?.close(); restoreImage?.close(); }
};
