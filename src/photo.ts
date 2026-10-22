export type PhotoSettings = {
  zoom: number; x: number; y: number; brightness: number;
  background: string; outfit: 'original' | 'suit' | 'blazer';
  outfitY: number; outfitX: number; outfitScale: number;
  nameEnabled: boolean; name: string;
};
const imageCache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(url: string) {
  if (!imageCache.has(url)) imageCache.set(url, new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => { imageCache.delete(url); reject(new Error('The image could not be opened. Try a JPG, PNG, or WebP photo.')); };
    image.src = url;
  }));
  return imageCache.get(url)!;
}
export function forgetImage(url: string) { imageCache.delete(url); }

export async function renderPhoto(source: string, settings: PhotoSettings, width: number, height: number, original = false) {
  const image = await loadImage(source);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = original ? '#ffffff' : settings.background;
  ctx.fillRect(0, 0, width, height);
  const scale = Math.max(width / image.width, height / image.height) * settings.zoom;
  const drawW = image.width * scale, drawH = image.height * scale;
  const x = (width - drawW) / 2 + settings.x * width / 100;
  const y = (height - drawH) / 2 + settings.y * height / 100;
  ctx.filter = `brightness(${original ? 100 : settings.brightness}%)`;
  ctx.drawImage(image, x, y, drawW, drawH);
  ctx.filter = 'none';
  if (!original && settings.outfit !== 'original') {
    const garment = await loadImage(`/assets/${settings.outfit}-template.png`);
    const garmentWidth = width * settings.outfitScale / 100;
    const garmentHeight = garmentWidth * garment.height / garment.width;
    ctx.drawImage(garment, (width - garmentWidth) / 2 + width * settings.outfitX / 100, height * settings.outfitY / 100, garmentWidth, garmentHeight);
  }
  if (!original && settings.nameEnabled && settings.name.trim()) {
    const strip = height * .10;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, height - strip, width, strip);
    ctx.fillStyle = '#111111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let fontSize = height * .037;
    ctx.font = `700 ${fontSize}px Manrope Variable, sans-serif`;
    const text = settings.name.trim();
    while (ctx.measureText(text).width > width * .94 && fontSize > height * .015) { fontSize -= .5; ctx.font = `700 ${fontSize}px Manrope Variable, sans-serif`; }
    ctx.fillText(text, width / 2, height - strip / 2, width * .94);
  }
  return canvas;
}
