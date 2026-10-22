import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { loadImage } from './photo';
import type { PhotoSettings } from './photo';
import { paintPhoto } from './paint-photo';
import { compositionGeometry } from './composition.mjs';
import { moveLayer, resizeLayer } from './transform.mjs';

type Layer = 'photo' | 'attire';
type Corner = 'nw' | 'ne' | 'sw' | 'se';
type Gesture = { id: number; x: number; y: number; width: number; frameWidth: number; frameHeight: number;
  mode: 'move' | Corner; origin: PhotoSettings; target: HTMLButtonElement };
const corners: Corner[] = ['nw', 'ne', 'sw', 'se'];
const cornerNames = { nw: 'top left', ne: 'top right', sw: 'bottom left', se: 'bottom right' };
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

export function TransformEditor({ source, settings, ratio, layer, onChange, onBegin, onEnd, onCancel }: {
  source: string; settings: PhotoSettings; ratio: number; layer: Layer;
  onChange: (patch: Partial<PhotoSettings>) => void; onBegin: () => void; onEnd: () => void; onCancel: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [dragging, setDragging] = useState(false), [ready, setReady] = useState(false);
  const [box, setBox] = useState({ width: 240, height: 240 * ratio });
  const [assets, setAssets] = useState<{ image: HTMLImageElement; garment?: HTMLImageElement; bounds?: Awaited<ReturnType<typeof alphaBounds>> }>();
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }));
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let disposed = false;
    const outfitUrl = `/assets/${settings.outfit}-template.png`;
    Promise.all([loadImage(source), settings.outfit !== 'original' ? loadImage(outfitUrl) : undefined,
      settings.outfit !== 'original' ? alphaBounds(outfitUrl) : undefined]).then(([image, garment, bounds]) => {
      if (!disposed) setAssets({ image, garment, bounds });
    }).catch(() => { if (!disposed) setAssets(undefined); });
    return () => { disposed = true; };
  }, [source, settings.outfit]);
  useEffect(() => {
    if (!assets) return;
    let disposed = false, frame = 0;
    void document.fonts.ready.then(() => {
      if (disposed) return;
      frame = requestAnimationFrame(() => {
        const target = canvas.current;
        if (!target || disposed) return;
        if (target.width !== 360 || target.height !== Math.round(360 * ratio)) {
          target.width = 360; target.height = Math.round(360 * ratio);
        }
        paintPhoto(target.getContext('2d')!, assets.image, assets.garment, settings, target.width, target.height);
        setReady(true);
      });
    });
    return () => { disposed = true; cancelAnimationFrame(frame); };
  }, [assets, settings, ratio]);

  let left = 22, top = 22, right = box.width - 22, bottom = box.height - 22;
  if (layer === 'attire' && assets?.garment && assets.bounds) {
    const g = compositionGeometry(assets.image, settings, box.width, box.height, assets.garment).garment!;
    const b = assets.bounds, px = g.x + g.width / 2, py = g.y + g.height * .4;
    const angle = settings.outfitRotation * Math.PI / 180;
    const points = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => {
      const dx = g.x + x * g.width - px, dy = g.y + y * g.height - py;
      return [px + dx * Math.cos(angle) - dy * Math.sin(angle), py + dx * Math.sin(angle) + dy * Math.cos(angle)];
    });
    left = Math.max(22, Math.min(box.width - 74, Math.min(...points.map(p => p[0]))));
    top = Math.max(22, Math.min(box.height - 74, Math.min(...points.map(p => p[1]))));
    right = Math.max(left + 52, Math.min(box.width - 22, Math.max(...points.map(p => p[0]))));
    bottom = Math.max(top + 52, Math.min(box.height - 22, Math.max(...points.map(p => p[1]))));
  }
  const frame = { left, top, width: right - left, height: bottom - top };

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
    if (gesture.current) { finish(true); return; }
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault(); event.currentTarget.focus({ preventScroll: true });
    onBegin();
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, width: box.width,
      frameWidth: frame.width, frameHeight: frame.height, mode, origin: { ...settings }, target: event.currentTarget };
    event.currentTarget.setPointerCapture(event.pointerId); setDragging(true);
  }
  function drag(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current;
    if (!active || event.pointerId !== active.id) return;
    const dx = event.clientX - active.x, dy = event.clientY - active.y;
    if (active.mode === 'move') onChange(moveLayer(layer, active.origin, dx / active.width * 100, dy / active.width * 100));
    else {
      const sx = active.mode.endsWith('e') ? 1 : -1, sy = active.mode.startsWith('s') ? 1 : -1;
      const factor = Math.max(.1, 1 + .5 * (sx * dx / active.frameWidth + sy * dy / active.frameHeight));
      onChange(resizeLayer(layer, active.origin, factor));
    }
  }
  function key(event: KeyboardEvent<HTMLButtonElement>, resize = false) {
    if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(event.key.toLowerCase())) { finish(false); return; }
    if (event.key === 'Escape') { event.preventDefault(); finish(true); return; }
    const step = event.shiftKey ? 5 : 1;
    const direction = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!direction) return;
    event.preventDefault();
    onChange(resize ? resizeLayer(layer, settings, 1 + (direction[0] + direction[1]) / 100) : moveLayer(layer, settings, direction[0], direction[1]));
  }
  const pointerEvents = { onPointerMove: drag, onPointerUp: () => finish(false), onPointerCancel: () => finish(true), onLostPointerCapture: () => finish(true) };
  return <div ref={root} className={`transform-editor ${dragging ? 'is-transforming' : ''}`}>
    <button type="button" className={`outfit-drag-surface ${dragging ? 'is-dragging' : ''}`}
      aria-label={`Move ${layer}. Drag to position, or use arrow keys. Hold Shift for larger steps.`}
      aria-describedby="outfit-drag-hint" onPointerDown={event => start(event, 'move')} {...pointerEvents} onKeyDown={event => key(event)}>
      <canvas ref={canvas} aria-hidden="true" style={{ opacity: ready ? 1 : 0 }} />
    </button>
    <div className="transform-frame" style={frame} aria-hidden="true" />
    {corners.map(corner => <button type="button" key={corner} className={`transform-handle ${corner}`} title={`Resize ${layer}`}
      aria-label={`Resize ${layer} from ${cornerNames[corner]}. Drag or use arrow keys.`}
      style={{ left: (corner.endsWith('w') ? left : right) - 22, top: (corner.startsWith('n') ? top : bottom) - 22 }}
      onPointerDown={event => start(event, corner)} {...pointerEvents} onKeyDown={event => key(event, true)}><span /></button>)}
  </div>;
}
