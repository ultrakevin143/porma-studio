import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { loadImage } from './photo';
import type { OutfitWarp, PhotoSettings } from './photo';
import { paintPhoto } from './paint-photo';
import { compositionGeometry } from './composition.mjs';
import { moveLayer, resizeLayer, stretchOutfit } from './transform.mjs';
import { createWarp, garmentPoint, garmentUV, moveWarpPoint, warpControl } from './warp.mjs';

type Layer = 'photo' | 'attire';
type Corner = 'nw' | 'ne' | 'sw' | 'se';
type Edge = 'n' | 'e' | 's' | 'w';
type Control = 'move' | Corner | Edge | 'rotate' | 'brush' | `warp-${number}`;
type Gesture = { id: number; x: number; y: number; width: number; frameWidth: number; frameHeight: number;
  mode: Control; origin: PhotoSettings; target: HTMLButtonElement; garment?: { x: number; y: number; width: number; height: number }; warp?: OutfitWarp; photo?: { x: number; y: number; width: number; height: number };
  pivot: { x: number; y: number }; startAngle: number; brushPoints?: number[][]; radius?: number; clone?: number[] };
const corners: Corner[] = ['nw', 'ne', 'sw', 'se'];
const edges: Edge[] = ['n', 'e', 's', 'w'];
const cornerNames = { nw: 'top left', ne: 'top right', sw: 'bottom left', se: 'bottom right' };
const edgeNames = { n: 'top', e: 'right', s: 'bottom', w: 'left' };
const warpNames = ['upper left shoulder', 'collar center', 'upper right shoulder', 'left chest', 'chest center', 'right chest', 'lower left', 'lower center', 'lower right'];
const boundsCache = new Map<string, Promise<{ x: number; y: number; width: number; height: number }>>();
function alphaBounds(url: string) {
  if (!boundsCache.has(url)) boundsCache.set(url, loadImage(url).then(image => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 160;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(image, 0, 0, 160, 160);
    const data = ctx.getImageData(0, 0, 160, 160).data;
    let left = 160, top = 160, right = 0, bottom = 0;
    for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) if (data[(y * 160 + x) * 4 + 3] > 32) {
      left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1);
    }
    return { x: left / 160, y: top / 160, width: (right - left) / 160, height: (bottom - top) / 160 };
  }));
  return boundsCache.get(url)!;
}

export function TransformEditor({ source, originalSource, settings, ratio, layer, mode = 'transform', brushSize = 18, resolution = 360, locked = false, cloneSource, pickingSource = false, onPickSource, onChange, onBegin, onEnd, onCancel }: {
  source: string; originalSource?: string; settings: PhotoSettings; ratio: number; layer: Layer; mode?: 'transform' | 'warp' | 'erase' | 'restore' | 'clone'; brushSize?: number; resolution?: number; locked?: boolean;
  cloneSource?: number[]; pickingSource?: boolean; onPickSource?: (point:number[]) => void;
  onChange: (patch: Partial<PhotoSettings>) => void; onBegin: () => void; onEnd: () => void; onCancel: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [dragging, setDragging] = useState(false), [ready, setReady] = useState(false);
  const [box, setBox] = useState({ width: 240, height: 240 * ratio });
  const [brushCursor, setBrushCursor] = useState<{x:number;y:number} | null>(null);
  const [assets, setAssets] = useState<{ image: HTMLImageElement; restoreImage?: HTMLImageElement; garment?: HTMLImageElement; bounds?: Awaited<ReturnType<typeof alphaBounds>> }>();
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }));
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let disposed = false;
    const outfitUrl = `/assets/${settings.outfit}-template.png`;
    Promise.all([loadImage(source), settings.outfit !== 'original' ? loadImage(outfitUrl) : undefined,
      settings.outfit !== 'original' ? alphaBounds(outfitUrl) : undefined, originalSource ? loadImage(originalSource) : undefined]).then(([image, garment, bounds, restoreImage]) => {
      if (!disposed) setAssets({ image, garment, bounds, restoreImage });
    }).catch(() => { if (!disposed) setAssets(undefined); });
    return () => { disposed = true; };
  }, [source, originalSource, settings.outfit]);
  useEffect(() => {
    if (!assets) return;
    let disposed = false, frame = 0;
    void document.fonts.ready.then(() => {
      if (disposed) return;
      frame = requestAnimationFrame(() => {
        const target = canvas.current;
        if (!target || disposed) return;
        if (target.width !== resolution || target.height !== Math.round(resolution * ratio)) {
          target.width = resolution; target.height = Math.round(resolution * ratio);
        }
        paintPhoto(target.getContext('2d')!, assets.image, assets.garment, settings, target.width, target.height, false, assets.restoreImage);
        setReady(true);
      });
    });
    return () => { disposed = true; cancelAnimationFrame(frame); };
  }, [assets, settings, ratio, resolution]);

  const garmentGeometry = assets?.garment ? compositionGeometry(assets.image, settings, box.width, box.height, assets.garment).garment : undefined;
  const warpMode = layer === 'attire' && mode === 'warp';
  const cloneMode = layer === 'photo' && mode === 'clone';
  const brushMode = mode === 'erase' || mode === 'restore' || cloneMode;
  const sampling = cloneMode && (pickingSource || !cloneSource);
  const photoGeometry = assets ? compositionGeometry(assets.image, settings, box.width, box.height).photo : undefined;
  const inset = Math.min(22,Math.max(0,(Math.min(box.width,box.height)-8)/2));
  const extent = Math.max(4,Math.min(layer === 'attire' ? 96 : 52,box.width-2*inset,box.height-2*inset));
  let left = inset, top = inset, right = box.width - inset, bottom = box.height - inset;
  if (layer === 'attire' && assets?.garment && assets.bounds) {
    const g = compositionGeometry(assets.image, settings, box.width, box.height, assets.garment).garment!;
    const b = assets.bounds, px = g.x + g.width / 2, py = g.y + g.height * .4;
    const angle = settings.outfitRotation * Math.PI / 180;
    const points = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => {
      const dx = g.x + x * g.width - px, dy = g.y + y * g.height - py;
      return [px + dx * Math.cos(angle) - dy * Math.sin(angle), py + dx * Math.sin(angle) + dy * Math.cos(angle)];
    });
    left = Math.max(inset, Math.min(box.width - extent - inset, Math.min(...points.map(p => p[0]))));
    top = Math.max(inset, Math.min(box.height - extent - inset, Math.min(...points.map(p => p[1]))));
    right = Math.max(left + extent, Math.min(box.width - inset, Math.max(...points.map(p => p[0]))));
    bottom = Math.max(top + extent, Math.min(box.height - inset, Math.max(...points.map(p => p[1]))));
  }
  const frame = { left, top, width: right - left, height: bottom - top };
  const warp = garmentGeometry ? settings.outfitWarp || createWarp(frame, garmentGeometry, settings.outfitRotation) : undefined;
  const warpPoints = warp && garmentGeometry ? Array.from({ length: 9 }, (_,i) => warpControl(warp,i,garmentGeometry,settings.outfitRotation)) : [];
  const warpReady = warpPoints.length === 9 && warpPoints.every(point => Number.isFinite(point.x) && Number.isFinite(point.y));
  const pivot = garmentGeometry ? garmentPoint(.5,.4,garmentGeometry,settings.outfitRotation) : { x: box.width/2, y: box.height/2 };
  const rotationDot = { x: (left+right)/2, y: Math.max(inset,top-48) };
  function movedWarpPoint(original: OutfitWarp, index: number, dx: number, dy: number, garment: NonNullable<Gesture['garment']>, rotation: number) {
    const rect = root.current!.getBoundingClientRect();
    const pane = root.current!.closest('.portrait-area')?.getBoundingClientRect();
    const point = warpControl(original,index,garment,rotation);
    // Outer dots start 22px inside the photo. That is a hit-target inset, not
    // a fitting limit: allow outward movement into the surrounding workspace.
    const zoomed = !!root.current!.closest('.is-zoomed');
    const minX = zoomed ? -16 : Math.max(-16,Math.max(0,pane?.left||0)+22-rect.left);
    const maxX = zoomed ? box.width+16 : Math.min(box.width+16,Math.min(innerWidth,pane?.right||innerWidth)-22-rect.left);
    const x = Math.max(minX,Math.min(maxX,point.x+dx));
    const y = Math.max(0,Math.min(box.height,point.y+dy));
    return moveWarpPoint(original,index,x-point.x,y-point.y,garment,rotation);
  }
  function addBrushPoint(active: Gesture, x: number, y: number) {
    if (!active.brushPoints || (layer === 'photo' ? !active.photo : !active.garment)) return;
    const point = layer === 'photo'
      ? { u:(x-active.photo!.x)/active.photo!.width, v:(y-active.photo!.y)/active.photo!.height }
      : garmentUV(x,y,active.garment!,active.origin.outfitRotation,active.origin.outfitWarp);
    const p = [Math.max(-.2,Math.min(1.2,point.u)),Math.max(-.2,Math.min(1.2,point.v))];
    const last = active.brushPoints.at(-1);
    if (last && Math.hypot(p[0]-last[0],p[1]-last[1])<.001) return;
    if (active.brushPoints.length<4000) active.brushPoints.push(p);
    const field = layer === 'photo' ? 'photoErase' : 'outfitErase';
    onChange({ [field]: [...(active.origin[field] || []), { points: active.brushPoints.map(p=>[...p]), radius:active.radius!, restore:mode==='restore', ...(active.clone ? { clone:active.clone } : {}) }] });
  }

  function finish(restore: boolean) {
    const active = gesture.current;
    if (!active) return;
    gesture.current = null;
    if (active.target.hasPointerCapture(active.id)) active.target.releasePointerCapture(active.id);
    if (restore) onCancel(); else onEnd();
    setDragging(false);
  }
  useEffect(() => {
    const blur = () => finish(true);
    const secondPointer = (event: globalThis.PointerEvent) => { if (gesture.current && event.pointerId !== gesture.current.id) finish(true); };
    window.addEventListener('blur', blur); window.addEventListener('pointerdown', secondPointer);
    return () => {
      window.removeEventListener('blur', blur); window.removeEventListener('pointerdown', secondPointer);
      if (gesture.current) { gesture.current = null; onCancel(); }
    };
  }, [onCancel, onEnd]);
  function start(event: PointerEvent<HTMLButtonElement>, mode: Gesture['mode']) {
    if (locked) return;
    if (gesture.current) { finish(true); return; }
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault(); event.currentTarget.focus({ preventScroll: true });
    const rootBox = root.current!.getBoundingClientRect();
    if (sampling && photoGeometry) {
      const u=(event.clientX-rootBox.x-photoGeometry.x)/photoGeometry.width, v=(event.clientY-rootBox.y-photoGeometry.y)/photoGeometry.height;
      if(u>=0&&u<=1&&v>=0&&v<=1) onPickSource?.([u,v]);
      return;
    }
    onBegin();
    const clientPivot = { x: rootBox.x + pivot.x, y: rootBox.y + pivot.y };
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, width: box.width,
      frameWidth: frame.width, frameHeight: frame.height, mode, origin: { ...settings }, target: event.currentTarget,
      garment: garmentGeometry, photo: photoGeometry, warp, pivot: clientPivot, startAngle: Math.atan2(event.clientY-clientPivot.y,event.clientX-clientPivot.x) };
    const brushGeometry = layer === 'photo' ? photoGeometry : garmentGeometry;
    if (mode === 'brush' && brushGeometry) {
      gesture.current.brushPoints = []; gesture.current.radius = brushSize/2/brushGeometry.width;
      if(cloneMode && cloneSource) gesture.current.clone=[cloneSource[0]-(event.clientX-rootBox.x-brushGeometry.x)/brushGeometry.width,cloneSource[1]-(event.clientY-rootBox.y-brushGeometry.y)/brushGeometry.height];
      addBrushPoint(gesture.current,event.clientX-rootBox.x,event.clientY-rootBox.y);
    }
    event.currentTarget.setPointerCapture(event.pointerId); setDragging(true);
  }
  function drag(event: PointerEvent<HTMLButtonElement>) {
    const rootBox = root.current!.getBoundingClientRect();
    if (brushMode) setBrushCursor({x:event.clientX-rootBox.x,y:event.clientY-rootBox.y});
    const active = gesture.current;
    if (!active || event.pointerId !== active.id) return;
    const dx = event.clientX - active.x, dy = event.clientY - active.y;
    if (active.mode === 'brush') { addBrushPoint(active,event.clientX-rootBox.x,event.clientY-rootBox.y); return; }
    if (active.mode === 'move') onChange(moveLayer(layer, active.origin, dx / active.width * 100, dy / active.width * 100, true));
    else if (active.mode.startsWith('warp-') && active.warp && active.garment) {
      const index = Number(active.mode.slice(5));
      onChange({ outfitWarp: movedWarpPoint(active.warp,index,dx,dy,active.garment,active.origin.outfitRotation) });
    } else if (active.mode === 'rotate') {
      let delta = (Math.atan2(event.clientY-active.pivot.y,event.clientX-active.pivot.x)-active.startAngle)*180/Math.PI;
      delta = ((delta+540)%360)-180;
      let angle = Math.max(-15,Math.min(15,active.origin.outfitRotation+delta));
      if (event.shiftKey) angle = Math.round(angle/5)*5;
      if (Math.abs(angle)<.7) angle = 0;
      onChange({ outfitRotation: angle });
    } else if (edges.includes(active.mode as Edge)) {
      const horizontal = active.mode === 'e' || active.mode === 'w';
      const sign = active.mode === 'e' || active.mode === 's' ? 1 : -1;
      const factor = Math.max(.1, 1 + sign * (horizontal ? dx/active.frameWidth : dy/active.frameHeight));
      onChange(stretchOutfit(active.origin,horizontal ? 'horizontal' : 'vertical',factor));
    } else {
      const sx = active.mode.endsWith('e') ? 1 : -1, sy = active.mode.startsWith('s') ? 1 : -1;
      const factor = Math.max(.1, 1 + .5 * (sx * dx / active.frameWidth + sy * dy / active.frameHeight));
      onChange(resizeLayer(layer, active.origin, factor));
    }
  }
  function key(event: KeyboardEvent<HTMLButtonElement>, control: Control = 'move') {
    if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(event.key.toLowerCase())) { finish(false); return; }
    if (event.key === 'Escape') { event.preventDefault(); finish(true); return; }
    if (brushMode && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      const geometry = layer === 'photo' ? photoGeometry : garmentGeometry;
      if (!geometry) return;
      const point = brushCursor || {x:box.width/2,y:frame.top};
      const uv = layer === 'photo' ? {u:(point.x-geometry.x)/geometry.width,v:(point.y-geometry.y)/geometry.height} : garmentUV(point.x,point.y,geometry,settings.outfitRotation,settings.outfitWarp);
      const field = layer === 'photo' ? 'photoErase' : 'outfitErase';
      if(sampling) { if(uv.u>=0&&uv.u<=1&&uv.v>=0&&uv.v<=1)onPickSource?.([uv.u,uv.v]);return; }
      onBegin(); onChange({ [field]:[...(settings[field]||[]),{ points:[[uv.u,uv.v]],radius:brushSize/2/geometry.width,restore:mode==='restore',...(cloneMode && cloneSource ? {clone:[cloneSource[0]-uv.u,cloneSource[1]-uv.v]} : {}) }] }); onEnd(); return;
    }
    const step = event.shiftKey ? 5 : 1;
    const direction = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!direction) return;
    event.preventDefault();
    if (brushMode) { const p=brushCursor||{x:box.width/2,y:frame.top};setBrushCursor({x:Math.max(0,Math.min(box.width,p.x+direction[0])),y:Math.max(0,Math.min(box.height,p.y+direction[1]))});return; }
    if (control.startsWith('warp-') && warp && garmentGeometry) {
      onChange({ outfitWarp: movedWarpPoint(warp,Number(control.slice(5)),direction[0],direction[1],garmentGeometry,settings.outfitRotation) });
    } else if (control === 'rotate') onChange({ outfitRotation: Math.max(-15,Math.min(15,settings.outfitRotation+direction[0]+direction[1])) });
    else if (edges.includes(control as Edge)) {
      const horizontal = control === 'e' || control === 'w', sign = control === 'e' || control === 's' ? 1 : -1;
      onChange(stretchOutfit(settings,horizontal ? 'horizontal' : 'vertical',1+sign*(horizontal ? direction[0] : direction[1])/100));
    } else onChange(control === 'move' ? moveLayer(layer, settings, direction[0], direction[1]) : resizeLayer(layer, settings, 1+(direction[0]+direction[1])/100));
  }
  useEffect(() => { if (locked) finish(true); }, [locked]);
  const pointerEvents = { onPointerMove: drag, onPointerUp: () => finish(false), onPointerCancel: () => finish(true), onLostPointerCapture: () => finish(true) };
  return <div ref={root} data-fit-mode={layer === 'attire' || brushMode ? mode : undefined} className={`transform-editor ${dragging ? 'is-transforming' : ''} ${locked ? 'is-locked' : ''}`}>
    <button type="button" className={`outfit-drag-surface ${dragging ? 'is-dragging' : ''}${brushMode ? ' brush-surface' : ''}`}
      aria-label={locked ? 'Photo locked. Turn Pan on to move or resize.' : cloneMode ? `${sampling ? 'Pick a clean source area' : 'Clone retouch photo'}. Position with arrow keys and press Space, or tap the photo.` : brushMode ? `${mode === 'erase' ? 'Erase' : 'Restore'} ${layer === 'photo' ? 'photo pixels' : 'attire on photo'}. Drag to brush, or position with arrow keys and press Space.` : `Move ${layer}. Drag to position, or use arrow keys. Hold Shift for larger steps.`}
      aria-disabled={locked} tabIndex={locked ? -1 : 0} aria-describedby="outfit-drag-hint" onPointerDown={event => start(event, brushMode ? 'brush' : 'move')} {...pointerEvents} onPointerLeave={()=>{if(!gesture.current)setBrushCursor(null)}} onKeyDown={event => { if (!locked) key(event); }}>
      <canvas ref={canvas} aria-hidden="true" style={{ opacity: ready ? 1 : 0 }} />
    </button>
    {dragging && gesture.current?.mode === 'move' && Math.abs(layer === 'attire' ? settings.outfitX : settings.x) < .1 && <div className="alignment-guide" aria-hidden="true"><span>Centered</span></div>}
    {brushMode && brushCursor && <div className="brush-cursor" aria-hidden="true" style={{left:brushCursor.x-brushSize/2,top:brushCursor.y-brushSize/2,width:brushSize,height:brushSize}} />}
    {cloneMode && cloneSource && photoGeometry && <div className="clone-source-overlay"><div className="clone-source-mark" aria-hidden="true" style={{left:photoGeometry.x+(dragging && gesture.current?.clone && brushCursor ? (brushCursor.x-photoGeometry.x)/photoGeometry.width+gesture.current.clone[0] : cloneSource[0])*photoGeometry.width,top:photoGeometry.y+(dragging && gesture.current?.clone && brushCursor ? (brushCursor.y-photoGeometry.y)/photoGeometry.height+gesture.current.clone[1] : cloneSource[1])*photoGeometry.height}} /></div>}
    {!locked && !warpMode && !brushMode && <><div className="transform-frame" style={frame} aria-hidden="true" />
    {layer === 'attire' && edges.map(edge => <button key={`line-${edge}`} className={`transform-edge ${edge}`} type="button" aria-label={`Move attire using ${edgeNames[edge]} outline`}
      style={edge === 'n' || edge === 's' ? { left: left+22, top: (edge === 'n' ? top : bottom)-10, width: Math.max(0,frame.width-44), height:20 } : { left:(edge === 'w'?left:right)-10, top:top+22, width:20, height:Math.max(0,frame.height-44) }}
      onPointerDown={event => start(event,'move')} {...pointerEvents} onKeyDown={event => key(event)} />)}
    {corners.map(corner => <button type="button" key={corner} className={`transform-handle ${corner}`} title={`Resize ${layer}`}
      aria-label={`Resize ${layer} from ${cornerNames[corner]}. Drag or use arrow keys.`}
      style={{ left: (corner.endsWith('w') ? left : right) - 22, top: (corner.startsWith('n') ? top : bottom) - 22 }}
      onPointerDown={event => start(event, corner)} {...pointerEvents} onKeyDown={event => key(event, corner)}><span /></button>)}
    {layer === 'attire' && <>{edges.map(edge => <button key={edge} type="button" className={`transform-handle edge-dot ${edge}`} aria-label={`Resize attire using ${edgeNames[edge]} dot`}
      style={{ left:(edge === 'w'?left:edge === 'e'?right:(left+right)/2)-22, top:(edge === 'n'?top:edge === 's'?bottom:(top+bottom)/2)-22 }}
      onPointerDown={event => start(event,edge)} {...pointerEvents} onKeyDown={event => key(event,edge)}><span /></button>)}
      <svg className="rotation-stem" width={box.width} height={box.height} aria-hidden="true"><line x1={rotationDot.x} y1={top} x2={rotationDot.x} y2={rotationDot.y} /></svg>
      <button type="button" className="transform-handle rotation-dot" aria-label="Rotate attire using top dot" style={{ left:rotationDot.x-22,top:rotationDot.y-22 }} onPointerDown={event => start(event,'rotate')} {...pointerEvents} onKeyDown={event => key(event,'rotate')}><span /></button>
    </>}</>}
    {warpMode && warpReady && <><svg className="warp-grid" width={box.width} height={box.height} aria-hidden="true">
      {[0,1,2].map(i=><g key={i}><polyline points={[0,1,2].map(j=>`${warpPoints[i*3+j].x},${warpPoints[i*3+j].y}`).join(' ')} /><polyline points={[0,1,2].map(j=>`${warpPoints[j*3+i].x},${warpPoints[j*3+i].y}`).join(' ')} /></g>)}
    </svg>{warpPoints.map((point,i)=><button type="button" className="transform-handle warp-dot" key={i} aria-label={`Warp ${warpNames[i]} point`} style={{ left:point.x-22,top:point.y-22 }} onPointerDown={event=>start(event,`warp-${i}`)} {...pointerEvents} onKeyDown={event=>key(event,`warp-${i}`)}><span /></button>)}</>}
  </div>;
}
