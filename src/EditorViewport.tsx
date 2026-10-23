import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Hand, Minus, Plus, FrameCorners } from '@phosphor-icons/react';

type Pan = { x: number; y: number };
export function EditorViewport({ ratio, children, photoPan, onPhotoPanChange }: { ratio: number; children: (resolution: number) => ReactNode; photoPan?: boolean; onPhotoPanChange?: (value:boolean) => void }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 300, height: 300 * ratio });
  const [zoom, setZoom] = useState(1), [pan, setPan] = useState<Pan>({ x: 0, y: 0 });
  const [hand, setHand] = useState(false), [space, setSpace] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; origin: Pan } | null>(null);
  const fit = Math.min(360, size.width, size.height / ratio);
  const clamp = (p: Pan, z = zoom): Pan => ({
    x: Math.max(-Math.max(0, (fit * z - size.width) / 2), Math.min(Math.max(0, (fit * z - size.width) / 2), p.x)),
    y: Math.max(-Math.max(0, (fit * z * ratio - size.height) / 2), Math.min(Math.max(0, (fit * z * ratio - size.height) / 2), p.y)),
  });
  const shownPan = clamp(pan);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    if (viewport.current) observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || (event.target as HTMLElement)?.closest('input,select,textarea,button,[contenteditable=true]')) return;
      if (viewport.current?.contains(document.activeElement)) { event.preventDefault(); setSpace(true); }
    };
    const release = () => { setSpace(false); if (drag.current) { setPan(drag.current.origin); drag.current = null; } };
    window.addEventListener('keydown', keydown); window.addEventListener('keyup', release); window.addEventListener('blur', release);
    return () => { window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', release); window.removeEventListener('blur', release); };
  }, []);
  function changeZoom(value: number) { setZoom(value); setPan(p => clamp(p, value)); if (value <= 1) { setPan({ x: 0, y: 0 }); setHand(false); } }
  return <>
    <div className="view-controls" aria-label="Editor view controls">
      <button type="button" aria-label="Zoom out editing view" disabled={zoom === .25} onClick={() => changeZoom(Math.max(.25, zoom - (zoom <= 1 ? .25 : .5)))}><Minus size={15} /></button>
      <output aria-label="Editing view zoom" title="View scale only. Fit returns to 100%; printed dimensions stay unchanged.">{Math.round(zoom * 100)}%</output>
      <button type="button" aria-label="Zoom in editing view" disabled={zoom === 4} onClick={() => changeZoom(Math.min(4, zoom + (zoom < 1 ? .25 : .5)))}><Plus size={15} /></button>
      <button type="button" className="view-fit" onClick={() => changeZoom(1)} title="Fit photo in editing view"><FrameCorners size={15} />Fit</button>
      {onPhotoPanChange && <button type="button" className="photo-pan-toggle" aria-label="Pan photo" aria-pressed={photoPan} onClick={() => { setHand(false); onPhotoPanChange(!photoPan); }}><Hand size={16} />Pan {photoPan ? 'on' : 'off'}</button>}
      {zoom > 1 && <button type="button" aria-label="Pan editing view" aria-pressed={hand} onClick={() => { onPhotoPanChange?.(false); setHand(v => !v); }}><Hand size={16} />Pan view</button>}
    </div>
    <div className={`portrait-stage view-stage ${zoom > 1 ? 'is-zoomed' : ''}`} style={{ '--photo-ratio': ratio } as CSSProperties}>
      <div className={`editor-viewport ${hand || space ? 'hand-active' : ''}`} ref={viewport} tabIndex={0} aria-label="Photo editing viewport. Hold Space or select Pan to move the view. Arrow keys pan when Pan is selected."
        onKeyDown={event => {
          if (!(hand || space) || event.target !== event.currentTarget) return;
          const step = event.shiftKey ? 50 : 15;
          const delta = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
          if (delta) { event.preventDefault(); setPan(p => clamp({ x: p.x + delta[0], y: p.y + delta[1] })); }
        }}
        onPointerDownCapture={event => {
          if (drag.current && drag.current.id !== event.pointerId) { setPan(drag.current.origin); drag.current = null; return; }
          if (!(hand || space) || zoom <= 1 || !event.isPrimary || event.button !== 0) return;
          event.preventDefault(); event.stopPropagation(); event.currentTarget.focus({ preventScroll: true });
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: shownPan };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => { const d = drag.current; if (d?.id === event.pointerId) { event.stopPropagation(); setPan(clamp({ x: d.origin.x + event.clientX - d.x, y: d.origin.y + event.clientY - d.y })); } }}
        onPointerUp={event => { if (drag.current?.id === event.pointerId) { drag.current = null; event.currentTarget.releasePointerCapture(event.pointerId); } }}
        onPointerCancel={() => { if (drag.current) setPan(drag.current.origin); drag.current = null; }}
        onLostPointerCapture={() => { if (drag.current) setPan(drag.current.origin); drag.current = null; }}>
        <div className="viewport-photo" style={{ width: fit * zoom, height: fit * zoom * ratio, transform: `translate(${shownPan.x}px, ${shownPan.y}px)` }}>{children(zoom > 1 ? 720 : 360)}</div>
      </div>
    </div>
  </>;
}
