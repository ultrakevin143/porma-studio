import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { loadImage } from './photo';
import type { PhotoSettings } from './photo';
import { paintPhoto } from './paint-photo';

type Gesture = { id: number; clientX: number; clientY: number; x: number; y: number; width: number };
export function OutfitDragHandle({ source, settings, ratio, onMove }: {
  source: string; settings: PhotoSettings; ratio: number; onMove: (x: number, y: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [dragging, setDragging] = useState(false);
  const [ready, setReady] = useState(false);
  const move = (x: number, y: number) => onMove(Math.max(-30, Math.min(30, x)), Math.max(5, Math.min(70, y)));

  // The small interactive canvas paints without JPEG encoding or a worker
  // round trip. The print sheet can finish its higher-cost preview after a drag.
  useEffect(() => {
    let disposed = false, frame = 0;
    Promise.all([loadImage(source), loadImage(`/assets/${settings.outfit}-template.png`), document.fonts.ready]).then(([image, garment]) => {
      if (disposed) return;
      frame = requestAnimationFrame(() => {
        if (!canvas.current || disposed) return;
        const target = canvas.current;
        if (target.width !== 360 || target.height !== Math.round(360 * ratio)) {
          target.width = 360; target.height = Math.round(360 * ratio);
        }
        paintPhoto(target.getContext('2d')!, image, garment, settings, target.width, target.height);
        setReady(true);
      });
    }).catch(() => { if (!disposed) setReady(false); });
    return () => { disposed = true; cancelAnimationFrame(frame); };
  }, [source, settings, ratio]);

  function finish(restore: boolean) {
    const active = gesture.current;
    if (!active) return;
    gesture.current = null;
    if (handle.current?.hasPointerCapture(active.id)) handle.current.releasePointerCapture(active.id);
    if (restore) onMove(active.x, active.y);
    setDragging(false);
  }
  useEffect(() => {
    const blur = () => finish(true);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('blur', blur);
      gesture.current = null;
    };
  }, [onMove]);

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (gesture.current) { finish(true); return; }
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    gesture.current = { id: event.pointerId, clientX: event.clientX, clientY: event.clientY,
      x: settings.outfitX, y: settings.outfitY, width: event.currentTarget.getBoundingClientRect().width };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function drag(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    move(active.x + (event.clientX - active.clientX) / active.width * 100,
      active.y + (event.clientY - active.clientY) / active.width * 100);
  }
  function key(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape') { event.preventDefault(); finish(true); return; }
    const step = event.shiftKey ? 5 : 1;
    const direction = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!direction) return;
    event.preventDefault();
    move(settings.outfitX + direction[0], settings.outfitY + direction[1]);
  }
  return <button ref={handle} type="button" className={`outfit-drag-surface ${dragging ? 'is-dragging' : ''}`}
    aria-label="Move attire. Drag to position, or use arrow keys. Hold Shift for larger steps."
    aria-describedby="outfit-drag-hint" onPointerDown={start} onPointerMove={drag}
    onPointerUp={event => { if (gesture.current?.id === event.pointerId) finish(false); }}
    onPointerCancel={() => finish(true)} onLostPointerCapture={() => finish(true)} onKeyDown={key}>
    <canvas ref={canvas} aria-hidden="true" style={{ opacity: ready ? 1 : 0 }} />
  </button>;
}
