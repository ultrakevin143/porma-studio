import { paintPhoto } from './paint-photo';

export type OutfitWarp = { origin: number[]; axisX: number[]; axisY: number[]; offsets: { x: number; y: number }[] };
export type EraseStroke = { points: number[][]; radius: number; restore: boolean; clone?: number[] };
export type PhotoSettings = {
  zoom: number; x: number; y: number; brightness: number; naturalLight: number; warmth: number;
  photoErase: EraseStroke[]; background: string; outfit: 'original' | 'suit' | 'blazer' | 'tuxedo-men' | 'tuxedo-women';
  outfitY: number; outfitX: number; outfitScale: number; outfitRotation: number; outfitAspect: number; outfitWarp: OutfitWarp | null; outfitErase: EraseStroke[];
  nameEnabled: boolean; name: string;
};
const imageCache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(url: string) {
  if (!imageCache.has(url)) imageCache.set(url, new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => { imageCache.delete(url); reject(new Error('The prepared photo could not be opened. Try a smaller copy saved from your Photos app.')); };
    image.src = url;
  }));
  return imageCache.get(url)!;
}
export function forgetImage(url: string) { imageCache.delete(url); }

export async function renderPhoto(source: string, settings: PhotoSettings, width: number, height: number, original = false, originalSource?: string) {
  const image = await loadImage(source);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const garment = !original && settings.outfit !== 'original' ? await loadImage(`/assets/${settings.outfit}-template.png`) : undefined;
  const restoreImage = !original && originalSource && settings.photoErase?.some(stroke => stroke.restore) ? await loadImage(originalSource) : undefined;
  paintPhoto(ctx, image, garment, settings, width, height, original, restoreImage);
  return canvas;
}
