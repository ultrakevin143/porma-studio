import type { EraseStroke } from './photo';
type Source = HTMLImageElement | ImageBitmap;
type MaskCanvas = HTMLCanvasElement | OffscreenCanvas;
const cache: { source: Source; restoreSource: Source; strokes: EraseStroke[]; size: number; canvas: MaskCanvas }[] = [];

export function maskedImage(source: Source, strokes: EraseStroke[], outputWidth: number, restoreSource: Source = source): Source | MaskCanvas {
  if (!strokes?.length) return source;
  const size = Math.min(source.width, Math.max(512, Math.ceil(outputWidth * 2)));
  const match = cache.find(item => item.source === source && item.restoreSource === restoreSource && item.strokes === strokes && item.size === size);
  if (match) return match.canvas;
  const canvas: MaskCanvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, Math.round(size*source.height/source.width)) : document.createElement('canvas');
  canvas.width = size; canvas.height = Math.round(size*source.height/source.width);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  let snapshot: MaskCanvas | undefined, patch: MaskCanvas | undefined;
  for (const stroke of strokes) {
    if (!stroke.points.length) continue;
    const radius = stroke.radius * canvas.width;
    ctx.save(); ctx.beginPath();
    if (stroke.clone?.length === 2 && stroke.clone.every(Number.isFinite)) {
      // Freeze the photo before this stroke: overlapping stamps must never
      // repeatedly sample their own output. Coordinates stay in source space.
      const makeLayer = () => {
        const layer: MaskCanvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(canvas.width,canvas.height) : document.createElement('canvas');
        layer.width=canvas.width; layer.height=canvas.height; return layer;
      };
      snapshot ||= makeLayer(); patch ||= makeLayer();
      const frozen=snapshot.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
      frozen.clearRect(0,0,canvas.width,canvas.height); frozen.drawImage(canvas,0,0);
      const brush=patch.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
      brush.globalCompositeOperation='source-over'; brush.clearRect(0,0,canvas.width,canvas.height);
      for(let i=0;i<stroke.points.length;i++) {
        const a=stroke.points[Math.max(0,i-1)], b=stroke.points[i];
        const distance=Math.hypot((b[0]-a[0])*canvas.width,(b[1]-a[1])*canvas.height);
        const count=Math.max(1,Math.ceil(distance/Math.max(1,radius*.2)));
        for(let j=i===0?count:1;j<=count;j++) {
          const x=(a[0]+(b[0]-a[0])*j/count)*canvas.width, y=(a[1]+(b[1]-a[1])*j/count)*canvas.height;
          const fade=brush.createRadialGradient(x,y,radius*.55,x,y,radius);
          fade.addColorStop(0,'rgba(0,0,0,1)'); fade.addColorStop(1,'rgba(0,0,0,0)');
          brush.fillStyle=fade; brush.fillRect(x-radius,y-radius,radius*2,radius*2);
        }
      }
      brush.globalCompositeOperation='source-in';
      brush.drawImage(snapshot,-stroke.clone[0]*canvas.width,-stroke.clone[1]*canvas.height);
      brush.globalCompositeOperation='source-over'; ctx.drawImage(patch,0,0);
    } else if (stroke.restore) {
      // Clip to a union of brush stamps, then restore only pixels from the specified original layer.
      for (let i = 0; i < stroke.points.length; i++) {
        const a = stroke.points[Math.max(0,i-1)], b = stroke.points[i];
        const length = Math.hypot((b[0]-a[0])*canvas.width,(b[1]-a[1])*canvas.height);
        const count = Math.max(1,Math.ceil(length/Math.max(1,radius*.4)));
        for (let j = 0; j <= count; j++) {
          const x = (a[0]+(b[0]-a[0])*j/count)*canvas.width, y = (a[1]+(b[1]-a[1])*j/count)*canvas.height;
          ctx.moveTo(x+radius,y); ctx.arc(x,y,radius,0,Math.PI*2);
        }
      }
      ctx.clip(); ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(restoreSource,0,0,canvas.width,canvas.height);
    } else {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = radius*2; ctx.lineCap = ctx.lineJoin = 'round';
      const first = stroke.points[0]; ctx.moveTo(first[0]*canvas.width,first[1]*canvas.height);
      for (const p of stroke.points.slice(1)) ctx.lineTo(p[0]*canvas.width,p[1]*canvas.height);
      if (stroke.points.length === 1) { ctx.arc(first[0]*canvas.width,first[1]*canvas.height,radius,0,Math.PI*2); ctx.fill(); }
      else ctx.stroke();
    }
    ctx.restore();
  }
  cache.push({ source, restoreSource, strokes, size, canvas });
  while (cache.length>3) cache.shift();
  return canvas;
}

export const maskedGarment = maskedImage;
