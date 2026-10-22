import { enhancePixels } from './lighting.mjs';
import type { PhotoSettings } from './photo';

type ImageSource = HTMLImageElement | ImageBitmap | HTMLCanvasElement | OffscreenCanvas;
type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const cache: {image:ImageSource;key:string;canvas:Canvas}[]=[];

export function paintPortrait(ctx:Context,image:ImageSource,p:{x:number;y:number;width:number;height:number},settings:PhotoSettings,width:number,height:number,original:boolean) {
  // Do not retain decoded uploads after a new source replaces them.
  if(cache.length && cache[0].image!==image)cache.length=0;
  const light=original ? 0 : settings.naturalLight||0, warmth=original ? 0 : settings.warmth||0;
  const brightness=original ? 100 : settings.brightness;
  if (!light && !warmth) {
    ctx.filter=`brightness(${brightness}%)`;ctx.drawImage(image,p.x,p.y,p.width,p.height);ctx.filter='none';return;
  }
  const key=[width,height,p.x,p.y,p.width,p.height,brightness,light,warmth].join(':');
  let layer=cache.find(item=>item.image===image&&item.key===key)?.canvas;
  if (!layer) {
    layer=typeof OffscreenCanvas!=='undefined' ? new OffscreenCanvas(width,height) : document.createElement('canvas');
    layer.width=width;layer.height=height;
    const target=layer.getContext('2d',{willReadFrequently:true}) as Context;
    target.filter=`brightness(${brightness}%)`;target.drawImage(image,p.x,p.y,p.width,p.height);target.filter='none';
    const pixels=target.getImageData(0,0,width,height);
    enhancePixels(pixels.data,light,warmth);target.putImageData(pixels,0,0);
    cache.push({image,key,canvas:layer});while(cache.length>3)cache.shift();
  }
  ctx.drawImage(layer,0,0);
}
