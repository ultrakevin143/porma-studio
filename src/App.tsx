import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, DragEvent, ReactNode } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { flushSync } from 'react-dom';
import { ArrowClockwise, ArrowCounterClockwise, ArrowDown, ArrowLeft, ArrowRight, ArrowsOutSimple, Check, CheckCircle, CopySimple, Crosshair, DownloadSimple, Eraser, FrameCorners, ImageSquare, Info, Minus, Moon, PaintBrush, Plus, Printer, ShieldCheck, ShirtFolded, SlidersHorizontal, Stack, Sun, UploadSimple, X } from '@phosphor-icons/react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { clampCount, packPhotos, PAPERS, PHOTO_SIZES } from './layout.mjs';
import { forgetImage, loadImage, renderPhoto } from './photo';
import type { PhotoSettings } from './photo';
import { TransformEditor } from './TransformEditor';
import { EditorViewport } from './EditorViewport';
import { QuickGuide } from './QuickGuide';
import { importPhoto } from './import-photo';
import { PHOTO_ACCEPT } from './image-file.mjs';
import { useLocalDraft } from './useLocalDraft';
import type { StoredDraft } from './draft';
import { SAMPLE_CREDIT, creditSamplePng } from './sample-credit';
import { usePhotoHistory } from './usePhotoHistory';
import { stretchOutfit } from './transform.mjs';

type PaperId = keyof typeof PAPERS;
type Counts = Record<string, number>;
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const DEFAULT_PHOTO: PhotoSettings = { zoom: 1, x: 0, y: 0, brightness:100, naturalLight: 0, warmth: 0, background: '#ffffff', outfit: 'original', outfitY: 26, outfitX: 0, outfitScale: 112, outfitRotation: 0, outfitAspect: 1, outfitWarp: null, outfitErase: [], photoErase: [], nameEnabled: false, name: '' };
const OUTFITS = [
  { id: 'original', title: 'Keep original', detail: 'Your own clothing', image: null },
  { id: 'suit', title: 'Suit & tie', detail: 'Navy jacket, white shirt', image: '/assets/suit-template.png' },
  { id: 'blazer', title: 'Classic blazer', detail: 'Charcoal with ivory blouse', image: '/assets/blazer-template.png' },
  { id: 'tuxedo-men', title: 'Men’s tuxedo', detail: 'Black satin, bow tie', image: '/assets/tuxedo-men-template.png' },
  { id: 'tuxedo-women', title: 'Women’s tuxedo', detail: 'Ivory jacket, ribbon bow', image: '/assets/tuxedo-women-template.png' },
] as const;

function Range({ label, value, onChange, min, max, step = 1, suffix = '' }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; suffix?: string }) {
  return <label className="range-field"><span>{label}<output aria-hidden="true">{Math.round(value * 100) / 100}{suffix}</output></span><input type="range" name={label.toLowerCase().replace(/[^a-z0-9]+/g,'-')} aria-label={label} min={min} max={max} step={step} value={value} onChange={e => flushSync(() => onChange(Number(e.target.value)))} /></label>;
}
function SectionHeading({ children, action }: { children: ReactNode; action?: ReactNode }) { return <div className="section-heading"><h2>{children}</h2>{action}</div>; }
function saveFile(blob: Blob, name: string) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); }

export default function App() {
  const { settings, setSettings, resetSettings, begin, end, cancel, undo, redo, canUndo, canRedo, isEditing } = usePhotoHistory({ ...DEFAULT_PHOTO });
  const [fitMode, setFitMode] = useState<'transform' | 'warp' | 'erase' | 'restore'>('transform');
  const [brushSize, setBrushSize] = useState(18);
  const [photoMode, setPhotoMode] = useState<'transform'|'erase'|'restore'|'clone'>('transform');
  const [cloneSource, setCloneSource] = useState<number[]>();
  const [pickingSource, setPickingSource] = useState(false);
  const [photoPan, setPhotoPan] = useState(false);
  const [photoSections, setPhotoSections] = useState(() => ({ upload:true, framing:!matchMedia('(max-width:760px)').matches, lighting:!matchMedia('(max-width:760px)').matches, background:false, cleanup:false }));
  const cleanupOpen = photoSections.cleanup;
  function closeCleanup() { setPhotoSections(current => ({ ...current, cleanup:false })); setPhotoMode('transform'); }
  function togglePhotoSection(key: keyof typeof photoSections, open: boolean) {
    setPhotoSections(current => current[key] === open ? current : open && matchMedia('(max-width:760px)').matches ? { upload:false, framing:false, lighting:false, background:false, cleanup:false, [key]:true } : { ...current, [key]:open });
    if (key === 'cleanup') {
      setPhotoMode(open ? 'clone' : 'transform'); setPhotoPan(false);
      if (open) setShowOriginal(false);
    }
  }
  const [catalogOpen, setCatalogOpen] = useState(true);
  const [assetKey, setAssetKey] = useState('sample-avril-generated-v2');
  const [source, setSource] = useState('/assets/avril-id-generated.png');
  const [originalSource, setOriginalSource] = useState('/assets/avril-id-generated.png');
  const [fileName, setFileName] = useState('Avril Lavigne · AI-generated demo');
  const [isDemo, setIsDemo] = useState(true);
  const [cutout, setCutout] = useState(false);
  const [tab, setTab] = useState('photo');
  const [mobileView, setMobileView] = useState('edit');
  const [previewSize, setPreviewSize] = useState('two');
  const [counts, setCounts] = useState<Counts>({ one: 6, two: 4, passport: 0 });
  const [paperId, setPaperId] = useState<PaperId>('letter');
  const [margin, setMargin] = useState(5);
  const [gap, setGap] = useState(0);
  const [cutGuides, setCutGuides] = useState(true);
  const [guides, setGuides] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [comparison, setComparison] = useState('');
  const [rendering, setRendering] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light');
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [guideStep, setGuideStep] = useState<number | null>(() => {
    try { return localStorage.getItem('porma-guide-v1') ? null : 0; }
    catch { return 0; }
  });
  const fileInput = useRef<HTMLInputElement>(null);
  const help = useRef<HTMLDialogElement>(null);
  const guideRegion = useRef<HTMLDivElement>(null);
  const guideButton = useRef<HTMLButtonElement>(null);
  const paperDetails = useRef<HTMLDetailsElement>(null);
  const objectUrls = useRef<string[]>([]);
  const previewUrls = useRef<string[]>([]);
  const uploadSequence = useRef(0);
  const uploadTask = useRef<AbortController | null>(null);
  const removalSequence = useRef(0);
  const removalTask = useRef<{ worker: Worker; timeout: ReturnType<typeof setTimeout> } | null>(null);
  const restoreDraft = useCallback((draft: StoredDraft) => {
    const original = draft.originalBlob ? URL.createObjectURL(draft.originalBlob) : draft.assetKey === 'sample-avril-v1' ? '/assets/avril-lavigne-sample.jpg' : '/assets/avril-id-generated.png';
    const current = draft.sourceBlob ? URL.createObjectURL(draft.sourceBlob) : original;
    objectUrls.current = [...new Set([original, current])].filter(url => url.startsWith('blob:'));
    setAssetKey(draft.assetKey); setSource(current); setOriginalSource(original); setFileName(draft.fileName); setIsDemo(draft.isDemo); setCutout(draft.cutout);
    resetSettings({ ...DEFAULT_PHOTO, ...draft.settings });
    setCounts(draft.counts); setPaperId(draft.paperId as PaperId); setMargin(draft.margin); setGap(draft.gap); setCutGuides(draft.cutGuides); setPreviewSize(draft.previewSize);
    setCatalogOpen(draft.settings.outfit === 'original');
  }, [resetSettings]);
  const draft = useLocalDraft({ assetKey, settings, source, originalSource, isDemo, fileName, cutout, counts, paperId, margin, gap, cutGuides, previewSize }, restoreDraft, isEditing);
  const paper = PAPERS[paperId];
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const selectedSize = PHOTO_SIZES.find(s => s.id === previewSize)!;
  const layout = useMemo(() => { try { return { pages: packPhotos(counts, paper, margin, gap), error: '' }; } catch (e) { return { pages: [], error: (e as Error).message }; } }, [counts, paper, margin, gap]);
  const pages = layout.pages;
  const currentPage = Math.min(pageIndex, Math.max(0, pages.length - 1));
  const { needRefresh: [needRefresh], offlineReady: [offlineReady], updateServiceWorker } = useRegisterSW();
  const update = <K extends keyof PhotoSettings>(key: K, value: PhotoSettings[K]) => setSettings(s => ({ ...s, [key]: value }));
  const transform = useCallback((patch: Partial<PhotoSettings>) => setSettings(s => ({ ...s, ...patch })), [setSettings]);
  const activeLayer = settings.outfit !== 'original' && tab === 'attire' ? 'attire' : 'photo';
  useEffect(() => { setPhotoPan(false); },[tab,source]);
  useEffect(() => { setCloneSource(undefined); setPickingSource(false); },[source]);
  const legacySample = assetKey === 'sample-avril-v1';
  const sampleCredit = legacySample ? SAMPLE_CREDIT : 'AI-generated demonstration portrait of Avril Lavigne for Porma Studio. Fictional studio image; not an official ID photo.';
  const selectedOutfit = OUTFITS.find(outfit => outfit.id === settings.outfit)!;
  const canTransform = (tab === 'photo' || tab === 'attire') && !showOriginal && !busy;
  function navigateGuide(step: number) {
    if (step === 0) setPhotoSections(current => matchMedia('(max-width:760px)').matches ? { upload:true, framing:false, lighting:false, background:false, cleanup:false } : { ...current, upload:true });
    setGuideStep(step);
    setTab(step === 0 ? 'photo' : step === 1 ? 'attire' : 'copies');
    setMobileView(step === 3 ? 'sheet' : 'edit');
    requestAnimationFrame(() => {
      guideRegion.current?.scrollIntoView({ block: 'nearest' });
      guideRegion.current?.querySelector('h2')?.focus({ preventScroll: true });
    });
  }
  function dismissGuide() {
    setGuideStep(null);
    try { localStorage.setItem('porma-guide-v1', 'seen'); } catch { /* The editor works without persistent storage. */ }
    guideButton.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (guideStep === null) return;
    const next = tab === 'photo' ? 0 : tab === 'attire' ? 1 : guideStep === 3 ? 3 : 2;
    if (next !== guideStep) setGuideStep(next);
    if (guideStep === 3 && paperDetails.current) paperDetails.current.open = true;
  }, [tab, guideStep]);
  useEffect(() => {
    const historyKey = (event: KeyboardEvent) => {
      if (busy || !(event.ctrlKey || event.metaKey) || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest('input:not([type=range]):not([type=checkbox]), textarea, [contenteditable=true]')) return;
      const key = event.key.toLowerCase();
      if (key === 'z' || key === 'y') { event.preventDefault(); if (key === 'y' || event.shiftKey) redo(); else undo(); }
    };
    window.addEventListener('keydown', historyKey);
    return () => window.removeEventListener('keydown', historyKey);
  }, [busy, undo, redo]);

  useEffect(() => {
    const install = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    const online = () => setOffline(!navigator.onLine);
    const installed = () => { setPrompt(null); setNotice('Porma Studio is installed.'); };
    window.addEventListener('beforeinstallprompt', install);
    window.addEventListener('appinstalled', installed);
    window.addEventListener('online', online); window.addEventListener('offline', online);
    return () => { window.removeEventListener('beforeinstallprompt', install); window.removeEventListener('appinstalled', installed); window.removeEventListener('online', online); window.removeEventListener('offline', online); };
  }, []);
  useEffect(() => { const media = matchMedia('(prefers-color-scheme:dark)'); const change = () => { if (!localStorage.getItem('porma-theme')) setTheme(media.matches ? 'dark' : 'light'); }; media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    let disposed = false;
    let worker: Worker | undefined;
    setRendering(true);
    const timeout = setTimeout(() => {
      const fallback = () => {
      const promises = PHOTO_SIZES.map(async size => {
        // Screen previews stay light; exports independently render at 300 PPI.
        const canvas = await renderPhoto(source, settings, 360, Math.round(360 * size.height / size.width), false, originalSource);
        return [size.id, canvas.toDataURL('image/jpeg', .9)] as const;
      });
      Promise.all(promises).then(entries => { if (!disposed) { setPreviews(Object.fromEntries(entries)); setRendering(false); } }).catch(e => { if (!disposed) { setError(e.message); setRendering(false); } });
      };
      if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
        worker = new Worker(new URL('./preview.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (event: MessageEvent<{ entries?: [string, Blob][]; error?: boolean }>) => {
          if (disposed) return;
          if (event.data.error || !event.data.entries) { worker?.terminate(); fallback(); return; }
          const oldUrls = previewUrls.current;
          const entries = event.data.entries.map(([id, blob]) => [id, URL.createObjectURL(blob)] as const);
          previewUrls.current = entries.map(([, url]) => url);
          setPreviews(Object.fromEntries(entries)); setRendering(false);
          setTimeout(() => oldUrls.forEach(url => URL.revokeObjectURL(url)), 500);
          worker?.terminate();
        };
        worker.onerror = () => { worker?.terminate(); if (!disposed) fallback(); };
        worker.postMessage({ source, settings, originalSource });
      } else fallback();
    }, 60);
    return () => { disposed = true; clearTimeout(timeout); worker?.terminate(); };
  }, [settings, source, originalSource]);
  useEffect(() => {
    let disposed = false;
    if (showOriginal) renderPhoto(originalSource, settings, 360, Math.round(360 * selectedSize.height / selectedSize.width), true).then(canvas => { if (!disposed) setComparison(canvas.toDataURL('image/jpeg', .9)); }).catch(() => { if (!disposed) setShowOriginal(false); });
    return () => { disposed = true; };
  }, [showOriginal, originalSource, selectedSize, settings]);
  useEffect(() => { if (!notice) return; const timeout = setTimeout(() => setNotice(''), 7000); return () => clearTimeout(timeout); }, [notice]);
  useEffect(() => () => {
    ++uploadSequence.current;
    uploadTask.current?.abort();
    ++removalSequence.current;
    removalTask.current?.worker.terminate();
    clearTimeout(removalTask.current?.timeout);
    for (const url of objectUrls.current) { forgetImage(url); URL.revokeObjectURL(url); }
    for (const url of previewUrls.current) URL.revokeObjectURL(url);
  }, []);

  async function upload(file?: File) {
    if (!file || busy || uploadTask.current || !draft.ready) return;
    if (fileInput.current) fileInput.current.value = '';
    setError('');
    const sequence = ++uploadSequence.current;
    const task = new AbortController(); uploadTask.current = task;
    setBusy('upload'); setProgress('Reading photo from your device…');
    let url = '';
    try {
      const prepared = await importPhoto(file,task.signal,text => { if (sequence === uploadSequence.current) setProgress(text); });
      if (sequence !== uploadSequence.current) return;
      url = URL.createObjectURL(prepared.blob);
      const image = await loadImage(url);
      if (sequence !== uploadSequence.current) return;
      for (const old of objectUrls.current) { forgetImage(old); URL.revokeObjectURL(old); }
      objectUrls.current = [url];
      setAssetKey(crypto.randomUUID?.() || `upload-${Date.now()}-${Math.random()}`); setSource(url); setOriginalSource(url); setFileName(file.name); setIsDemo(false); setCutout(false);
      url = '';
      resetSettings({ ...DEFAULT_PHOTO, name: settings.name, nameEnabled: settings.nameEnabled });
      setPhotoPan(false); setPhotoSections({ upload:false, framing:true, lighting:false, background:false, cleanup:false });
      setShowOriginal(false); setTab('photo'); setCatalogOpen(true); setFitMode('transform'); setPhotoMode('transform'); closeCleanup();
      setNotice(prepared.format === 'gif' || prepared.format === 'tiff' ? `Photo loaded from the first ${prepared.format === 'gif' ? 'frame' : 'page'}. Your image stays on this device.` : image.width < 600 || image.height < 600 ? 'Photo loaded. A higher-resolution image will give sharper large prints.' : `${prepared.label} photo loaded. Your image stays on this device.`);
    } catch (e) { if (sequence === uploadSequence.current && !task.signal.aborted) setError((e as Error).message); }
    finally {
      if (url) { forgetImage(url); URL.revokeObjectURL(url); }
      if (sequence === uploadSequence.current) { uploadTask.current = null; setBusy(''); setProgress(''); }
    }
  }
  function cancelUpload() {
    ++uploadSequence.current; uploadTask.current?.abort(); uploadTask.current = null;
    setBusy(''); setProgress(''); setNotice('Photo opening cancelled. Your current photo is unchanged.');
  }
  function cancelBackground() {
    ++removalSequence.current;
    removalTask.current?.worker.terminate();
    clearTimeout(removalTask.current?.timeout);
    removalTask.current = null;
    setBusy(''); setProgress(''); setNotice('Background removal cancelled. Your photo is unchanged.');
  }
  function removeBackground() {
    if (busy || removalTask.current) return;
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
      setError('Background removal needs a browser with worker image processing. Try a recent Chrome, Edge, Firefox, or Safari. You can still edit and download your original photo.');
      return;
    }
    const sequence = ++removalSequence.current;
    setBusy('background'); setError(''); setProgress('Loading the on-device background tool...');
    let finished = false;
    const finish = (message?: string) => {
      if (finished || sequence !== removalSequence.current) return;
      finished = true;
      removalTask.current?.worker.terminate();
      clearTimeout(removalTask.current?.timeout);
      removalTask.current = null;
      setBusy(''); setProgress('');
      if (message) setError(message);
    };
    const failureMessage = 'The background tool could not finish. Check your connection for its first model download, then try again. Your original photo is still available.';
    try {
      // Never fall back to main-thread inference: it can block Chrome's UI for minutes.
      const worker = new Worker(new URL('./background.worker.ts', import.meta.url), { type: 'module' });
      const timeout = setTimeout(() => finish('Background removal took longer than three minutes and was stopped. Your photo is unchanged. Try a smaller photo or another device.'), 180000);
      removalTask.current = { worker, timeout };
      worker.onmessage = (event: MessageEvent<{ type: string; message?: string; result?: Blob }>) => {
        if (sequence !== removalSequence.current || removalTask.current?.worker !== worker) return;
        if (event.data.type === 'progress') { setProgress(event.data.message || 'Separating your portrait from the background...'); return; }
        if (event.data.type === 'complete' && event.data.result instanceof Blob) {
          const url = URL.createObjectURL(event.data.result); objectUrls.current.push(url);
          setSource(url); setCutout(true); setNotice('Background removed. Choose a background color below.');
          finish();
        } else finish(failureMessage);
      };
      worker.onerror = () => finish(failureMessage);
      worker.postMessage({ source: originalSource });
    } catch { finish(failureMessage); }
  }
  function restoreBackground() { setSource(originalSource); setCutout(false); setNotice('Original background restored.'); }
  async function exportPdf() {
    if (!pages.length || busy) return;
    setBusy('export'); setError('');
    try {
      await document.fonts.ready;
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ unit: 'mm', format: [paper.width, paper.height], orientation: 'portrait', compress: true });
      pdf.setProperties({ title: 'Porma Studio print sheet', subject: 'Print at actual size (100%) on the matching paper size.' + (isDemo ? ' ' + sampleCredit : '') });
      pdf.viewerPreferences({ PrintScaling: 'None' });
      const rendered = new Map<string, string>();
      for (const size of PHOTO_SIZES.filter(s => counts[s.id] > 0)) {
        const canvas = await renderPhoto(source, settings, Math.round(size.width / 25.4 * 300), Math.round(size.height / 25.4 * 300), false, originalSource);
        rendered.set(size.id, canvas.toDataURL('image/png'));
      }
      pages.forEach((page, index) => {
        if (index) pdf.addPage([paper.width, paper.height], 'portrait');
        page.forEach(item => {
          pdf.addImage(rendered.get(item.id)!, 'PNG', item.x, item.y, item.width, item.height, item.id, 'FAST');
          if (cutGuides) { pdf.setDrawColor(180); pdf.setLineWidth(.08); pdf.rect(item.x, item.y, item.width, item.height); }
        });
      });
      pdf.save(`porma-${isDemo ? 'sample-' : ''}${total}pcs-${paperId}.pdf`);
      setNotice('PDF downloaded. Print at Actual size / 100% on matching paper.');
    } catch { setError('The PDF could not be created. Try fewer copies or a smaller source photo.'); }
    finally { setBusy(''); }
  }
  async function exportPhoto() {
    setBusy('photo'); setError('');
    try {
      await document.fonts.ready;
      const canvas = await renderPhoto(source, settings, Math.round(selectedSize.width / 25.4 * 300), Math.round(selectedSize.height / 25.4 * 300), false, originalSource);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(), 'image/png'));
      saveFile(isDemo ? await creditSamplePng(blob, sampleCredit) : blob, `porma-${isDemo ? 'sample-' : ''}${selectedSize.id}.png`); setNotice('Photo downloaded at 300 pixels per inch.');
    } catch { setError('The photo could not be downloaded. Please try again.'); }
    finally { setBusy(''); }
  }
  async function installApp() { if (prompt) { await prompt.prompt(); await prompt.userChoice; setPrompt(null); } else help.current?.showModal(); }
  function drop(event: DragEvent) { event.preventDefault(); setDragging(false); void upload(event.dataTransfer.files[0]); }
  function changeTheme(value: string) { setTheme(value); try { localStorage.setItem('porma-theme', value); } catch { /* Theme can still change when storage is unavailable. */ } }

  const fitTools = (<div className="fit-tools" aria-label="Attire editing tools"><div className="fit-tool-grid">
    <button aria-pressed={fitMode === 'transform'} disabled={!!busy} onClick={() => setFitMode('transform')}><ArrowsOutSimple size={16} />Transform</button>
    <button aria-pressed={fitMode === 'warp'} disabled={!!busy} onClick={() => { setFitMode('warp'); setShowOriginal(false); }}><FrameCorners size={16} />Warp</button>
    <button aria-pressed={fitMode === 'erase'} disabled={!!busy} onClick={() => { setFitMode('erase'); setShowOriginal(false); }}><Eraser size={16} />Erase</button>
    <button aria-pressed={fitMode === 'restore'} disabled={!!busy} onClick={() => { setFitMode('restore'); setShowOriginal(false); }}><PaintBrush size={16} />Restore</button>
  </div></div>);

  return <>
    <a className="skip-link" href="#workspace">Skip to editor</a>
    <header className="app-header">
      <a className="brand" href="/" aria-label="Porma Studio home"><img src="/logo.svg" width="38" height="38" alt="" /><span>Porma<span className="brand-light"> Studio</span></span></a>
      <div className="header-right"><span className="local-note"><ShieldCheck size={17} /> Edited on your device</span><div className="theme-toggle" aria-label="Appearance"><button aria-label="Use light theme" aria-pressed={theme === 'light'} onClick={() => changeTheme('light')}><Sun size={17} /></button><button aria-label="Use dark theme" aria-pressed={theme === 'dark'} onClick={() => changeTheme('dark')}><Moon size={17} /></button></div><button className="button ghost install-button" onClick={installApp}><ArrowDown size={16} /> Install app</button><button className="icon-button" aria-label="Help and print instructions" onClick={() => help.current?.showModal()}><Info size={20} /></button></div>
    </header>
    <main id="workspace">
      <div className="page-heading"><div><h1>Your photo. Ready for print.</h1><p>A little polish. The right number of copies.</p></div><div className="heading-actions"><button ref={guideButton} className="button secondary" aria-expanded={guideStep !== null} aria-controls="quick-guide" onClick={() => navigateGuide(0)}><Info size={17} />Quick guide</button><button className="button secondary" disabled={!!busy || !draft.ready} onClick={() => fileInput.current?.click()}><UploadSimple size={17} /> Upload photo</button></div></div>
      <input ref={fileInput} className="visually-hidden" type="file" name="portrait" accept={PHOTO_ACCEPT} aria-label="Upload portrait" onChange={e => void upload(e.target.files?.[0])} />
      {(offline || offlineReady || needRefresh) && <div className="app-notice"><CheckCircle size={16} /><span>{offline ? 'You are offline. Editing and downloads still work. The background tool may need a connection.' : needRefresh ? 'An app update is ready. Save your draft or download before reloading.' : 'Ready for offline editing.'}</span>{needRefresh && <button disabled={!draft.ready || draft.status.startsWith('Saving')} onClick={() => updateServiceWorker(true)}>Reload app</button>}</div>}
      {busy === 'upload' && <div className="app-notice upload-progress"><span role="status">{progress}</span><button className="text-button" onClick={cancelUpload}>Cancel opening</button></div>}
      {error && <div className="error-banner" role="alert"><Info size={18} /><span>{error}</span><button className="icon-button" aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button></div>}
      <div className="mobile-switch"><button className={mobileView === 'edit' ? 'selected' : ''} onClick={() => setMobileView('edit')}><SlidersHorizontal size={16} /> Edit photo</button><button className={mobileView === 'sheet' ? 'selected' : ''} onClick={() => { setMobileView('sheet'); setTab('copies'); }}><Stack size={16} /> Print sheet <span>{total}</span></button></div>
      <div className={`studio view-${mobileView} ${tab === 'attire' && catalogOpen ? 'choosing-outfit' : ''} ${tab === 'photo' && (photoSections.framing || photoSections.lighting || photoSections.cleanup) ? 'is-adjusting-photo' : ''}`}>
        <aside className="inspector" aria-label="Photo controls">
          <Tabs.Root value={tab} onValueChange={value => { setTab(value); if (value !== 'copies') { setMobileView('edit'); } }}>
            <Tabs.List className="tool-tabs" aria-label="Editing tools"><Tabs.Trigger value="photo"><ImageSquare size={17} /> Photo</Tabs.Trigger><Tabs.Trigger value="attire"><ShirtFolded size={17} /> Attire</Tabs.Trigger><Tabs.Trigger value="copies"><Stack size={17} /> Copies</Tabs.Trigger></Tabs.List>
            <div className="inspector-body" tabIndex={0} role="region" aria-label="Scrollable settings">
              <div ref={guideRegion} id="quick-guide">{guideStep !== null && <QuickGuide step={guideStep} onStep={navigateGuide} onDismiss={dismissGuide} />}</div>
              <Tabs.Content value="photo">
                <details className="photo-control-section upload-section" open={photoSections.upload} onToggle={event => togglePhotoSection('upload',event.currentTarget.open)}><summary>Upload photo<ArrowDown size={17} /></summary><div className="photo-section-content">
                <button type="button" className={`upload-zone ${dragging ? 'is-dragging' : ''}`} disabled={!!busy || !draft.ready} onClick={() => fileInput.current?.click()} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
                  <UploadSimple size={28} /><span className="upload-label">{busy === 'upload' ? 'Opening your photo…' : 'Drop a photo or browse'}</span><span className="upload-formats">JPG, PNG, WebP, HEIC / HEIF & more</span><span className="upload-limit">Up to 20 MB · Opens on your device</span>
                </button>
                <p className="hint">Face forward with your head and shoulders visible. Use even lighting.</p>
                {isDemo && legacySample && <button className="text-button" disabled={!!busy} onClick={() => {
                  for (const url of objectUrls.current) { forgetImage(url); URL.revokeObjectURL(url); } objectUrls.current=[];
                  setAssetKey('sample-avril-generated-v2'); setSource('/assets/avril-id-generated.png'); setOriginalSource('/assets/avril-id-generated.png'); setFileName('Avril Lavigne · AI-generated demo'); setCutout(false); resetSettings({...DEFAULT_PHOTO}); setPhotoMode('transform'); closeCleanup(); setShowOriginal(false); setCatalogOpen(true);
                }}>Try generated ID sample</button>}
                </div></details>
                <details className="photo-control-section framing-section" open={photoSections.framing} onToggle={event => togglePhotoSection('framing',event.currentTarget.open)}><summary>Framing<ArrowDown size={17} /></summary><div className="photo-section-content">
                <div className="photo-section-actions"><button className="text-button" disabled={!!busy} onClick={() => { setSettings(s => ({ ...s, zoom: 1, x: 0, y: 0 })); setNotice('Photo adjustments reset.'); }}>Reset framing</button></div>
                <Range label="Zoom" value={settings.zoom} min={.5} max={2.5} step={.01} suffix="×" onChange={v => update('zoom', v)} />
                <Range label="Horizontal position" value={settings.x} min={-40} max={40} onChange={v => update('x', v)} />
                <Range label="Vertical position" value={settings.y} min={-40} max={40} onChange={v => update('y', v)} />
                </div></details>
                <details className="photo-control-section lighting-section" open={photoSections.lighting} onToggle={event => togglePhotoSection('lighting',event.currentTarget.open)}><summary>Skin tone & lighting<ArrowDown size={17} /></summary><section className="photo-section-content lighting-controls" aria-label="Skin tone and lighting">
                  <div className="photo-section-actions"><button className="text-button" disabled={!!busy} onClick={() => setSettings(current => ({ ...current, brightness:100, naturalLight:0, warmth:0 }))}>Reset lighting</button></div>
                  <button className="button secondary full" disabled={!!busy} onClick={() => setSettings(current => ({ ...current, brightness:104, naturalLight:35, warmth:3 }))}><Sun size={17} />Enhance lighting</button>
                  <p className="hint">Lift shadows and balance warmth across your photo. Skin texture stays intact.</p>
                  <Range label="Natural light" value={settings.naturalLight} min={0} max={100} suffix="%" onChange={v => update('naturalLight',v)} />
                  <Range label="Brightness" value={settings.brightness} min={70} max={130} suffix="%" onChange={v => update('brightness',v)} />
                  <Range label="Warmth" value={settings.warmth} min={-20} max={20} onChange={v => update('warmth',v)} />
                </section></details>
                <details className="photo-control-section background-section" open={photoSections.background} onToggle={event => togglePhotoSection('background',event.currentTarget.open)}><summary>Background<ArrowDown size={17} /></summary><div className="photo-section-content"><button className="button secondary full" disabled={!!busy || cutout || offline} onClick={removeBackground}><FrameCorners size={17} />{cutout ? 'Background removed' : 'Remove background'}</button><p className="hint">Processes on your device. The first use downloads a model and may take a minute.</p><div className="swatches" aria-label="Background color">{[['#ffffff', 'White'], ['#dcebf4', 'Pale blue'], ['#e7e9e8', 'Light gray']].map(([color, name]) => <button key={color} disabled={(!cutout && !settings.photoErase.length) || !!busy} className={settings.background === color ? 'selected' : ''} aria-label={`${name} background`} aria-pressed={settings.background === color} onClick={() => update('background', color)} style={{ background: color }}>{settings.background === color && <Check size={17} color="#1d3028" />}</button>)}</div>{!cutout && <p className="hint">Remove the background or erase an edge to enable color changes.</p>}{cutout && <><button className="text-button" disabled={!!busy || offline} onClick={removeBackground}>Remove background again</button><button className="text-button" disabled={!!busy} onClick={restoreBackground}>Restore original background</button></>}
                </div></details>
                <details className="photo-control-section cleanup-section" open={photoSections.cleanup} onToggle={event => togglePhotoSection('cleanup',event.currentTarget.open)}><summary>Retouch & erase<ArrowDown size={17} /></summary><section className="photo-section-content photo-cleanup-settings" aria-label="Photo retouch and edge cleanup">
                  <p className="hint intro-hint">Hair over skin or clothing? Use Clone retouch. Pick a clean area of the same skin or fabric, then brush over the hair in small strokes.</p>
                  <Range label="Photo brush size" value={brushSize} min={6} max={56} step={2} suffix=" px" onChange={setBrushSize} />
                  <p className="hint">Clone copies nearby texture with soft edges. Pick a new source when moving to a different area. It cannot recreate skin or clothing hidden entirely by hair.</p>
                  <p className="hint">Erase edge is only for the outer silhouette: it reveals the background color. Restore photo brings back original pixels. Use Undo to reverse any brush stroke.</p>
                  <button className="text-button" disabled={!settings.photoErase.length || !!busy} onClick={() => update('photoErase',[])}>Reset photo cleanup</button>
                </section></details>
              </Tabs.Content>
              <Tabs.Content value="attire">
                {catalogOpen ? <>
                  <SectionHeading action={settings.outfit !== 'original' ? <button className="text-button" onClick={() => setCatalogOpen(false)}>Back to fit</button> : undefined}>Choose an outfit</SectionHeading>
                  <p className="hint intro-hint">Choose your look. Your face stays yours.</p>
                  <div className="outfit-list">{OUTFITS.map(outfit => <button className={`outfit ${settings.outfit === outfit.id ? 'selected' : ''}`} key={outfit.id} disabled={!!busy} aria-pressed={settings.outfit === outfit.id} onClick={() => { setSettings(current => current.outfit === outfit.id ? current : ({ ...current, outfit:outfit.id, outfitWarp:null, outfitErase:[] })); if (settings.outfit !== outfit.id) setFitMode('transform'); setCatalogOpen(false); setShowOriginal(false); }}><span className="outfit-thumb">{outfit.image ? <img src={outfit.image} alt="" /> : <ShirtFolded size={27} />}</span><span><strong>{outfit.title}</strong><small>{outfit.detail}</small></span><span className="selection-radio">{settings.outfit === outfit.id && <Check size={12} weight="bold" />}</span></button>)}</div>
                </> : <>
                  <SectionHeading>Selected outfit</SectionHeading>
                  <div className="selected-outfit"><span className="outfit-thumb">{selectedOutfit.image ? <img src={selectedOutfit.image} alt="" /> : <ShirtFolded size={26} />}</span><span><strong>{selectedOutfit.title}</strong><small>{selectedOutfit.detail}</small></span></div>
                  <button className="button secondary full change-outfit" disabled={!!busy} onClick={() => setCatalogOpen(true)}><ShirtFolded size={16} />Change outfit</button>
                  {settings.outfit !== 'original' ? <>
                    {(fitMode === 'erase' || fitMode === 'restore') && <section className="brush-settings"><SectionHeading>{fitMode === 'erase' ? 'Erase clothing' : 'Restore clothing'}</SectionHeading><Range label="Brush size" value={brushSize} min={6} max={56} step={2} suffix=" px" onChange={setBrushSize} /><p className="hint">{fitMode === 'erase' ? 'Brush over added clothing that overlaps your neck or hair.' : 'Brush to bring back clothing you erased.'}</p><button className="text-button" disabled={!settings.outfitErase.length || !!busy} onClick={() => update('outfitErase',[])}>Restore all clothing</button></section>}
                    {fitMode === 'warp' && <section className="warp-settings"><SectionHeading>Shape the fit</SectionHeading><p className="hint">Move the collar or shoulder dots on your photo.</p><button className="text-button" disabled={!settings.outfitWarp || !!busy} onClick={() => update('outfitWarp',null)}>Reset warp</button></section>}
                    <SectionHeading action={<button className="text-button" disabled={!!busy} onClick={() => setSettings(current => ({ ...current, outfitY:26, outfitX:0, outfitScale:112, outfitRotation:0, outfitAspect:1 }))}>Reset fit</button>}>Fit controls</SectionHeading>
                    <Range label="Vertical position" value={settings.outfitY} min={5} max={70} suffix="%" onChange={v => update('outfitY',v)} />
                    <Range label="Width" value={settings.outfitScale} min={70} max={170} suffix="%" onChange={v => update('outfitScale',v)} />
                    <details className="precise-adjustments"><summary>Precise adjustments</summary><div className="details-content">
                      <Range label="Horizontal position" value={settings.outfitX} min={-30} max={30} onChange={v => update('outfitX',v)} />
                      <Range label="Rotation" value={settings.outfitRotation} min={-15} max={15} step={.5} suffix="°" onChange={v => update('outfitRotation',v)} />
                      <Range label="Length" value={settings.outfitAspect * 100} min={65} max={150} suffix="%" onChange={v => setSettings(current => ({ ...current, ...stretchOutfit(current,'vertical',v/(current.outfitAspect*100)) }))} />
                    </div></details>
                  </> : <p className="hint">Your original clothing is kept. Choose a template to fit or clean an outfit.</p>}
                </>}
              </Tabs.Content>
              <Tabs.Content value="copies">
                <SectionHeading>How many pieces?</SectionHeading><p className="hint intro-hint">Mix the copies you need on one sheet.</p>
                <div className="copy-list">{PHOTO_SIZES.map(size => <div className="copy-row" key={size.id}><div><strong>{size.name}</strong><small>{size.id === 'passport' ? '35 × 45 mm' : `${size.name} inches`}</small></div><div className="counter"><button aria-label={`Remove one ${size.name} copy`} disabled={counts[size.id] === 0} onClick={() => setCounts(c => ({ ...c, [size.id]: clampCount(c[size.id] - 1) }))}><Minus size={14} /></button><input type="number" name={`copies-${size.id}`} inputMode="numeric" min="0" max="99" aria-label={`${size.name} pieces`} value={counts[size.id]} onChange={e => setCounts(c => ({ ...c, [size.id]: clampCount(e.target.value) }))} /><button aria-label={`Add one ${size.name} copy`} disabled={counts[size.id] === 99} onClick={() => setCounts(c => ({ ...c, [size.id]: clampCount(c[size.id] + 1) }))}><Plus size={14} /></button></div><span className="pcs">pcs</span></div>)}</div>
                <div className="copy-total"><span>Total pictures</span><strong>{total} pcs</strong></div>
                <SectionHeading>Name strip</SectionHeading><label className="check-label"><input type="checkbox" name="include-name" checked={settings.nameEnabled} onChange={e => update('nameEnabled', e.target.checked)} />Include a name on each photo</label>{settings.nameEnabled && <label className="field name-field"><span>Full name</span><input type="text" name="full-name" value={settings.name} maxLength={80} placeholder="e.g. DELA CRUZ, MIGUEL A." onChange={e => update('name', e.target.value)} /><small>Fits inside the selected photo size.</small></label>}
                <details ref={paperDetails}><summary>Paper & spacing</summary><div className="details-content"><label className="field"><span>Paper size</span><select name="paper-size" value={paperId} onChange={e => { setPaperId(e.target.value as PaperId); setPageIndex(0); }}>{Object.entries(PAPERS).map(([id, p]) => <option value={id} key={id}>{p.name} ({p.label})</option>)}</select></label><Range label="Outer margin" value={margin} min={0} max={15} suffix=" mm" onChange={setMargin} /><Range label="Space between photos" value={gap} min={0} max={5} suffix=" mm" onChange={setGap} /><label className="check-label"><input type="checkbox" name="cut-guides" checked={cutGuides} onChange={e => setCutGuides(e.target.checked)} />Thin cutting guides</label><p className="hint">A small outer margin helps prevent printer clipping. Borderless printing depends on your printer.</p></div></details>

              </Tabs.Content>
            </div>
          </Tabs.Root>
          <div className="inspector-foot draft-footer"><div><ShieldCheck size={15} /><span role="status">{draft.status}</span></div><button className="text-button" disabled={!draft.ready || !!busy} onClick={() => void draft.clear()}>Delete saved draft</button></div>
        </aside>
        <section className="portrait-area" aria-label="Photo preview">
          <div className="pane-heading"><span className="preview-title" title={fileName}>Photo preview<small>{isDemo ? legacySample ? 'Avril Lavigne · sample' : 'Avril Lavigne · AI demo' : fileName}</small></span><div className="history-controls" aria-label="Photo editing controls"><button className="icon-button" aria-label="Undo photo adjustment" title="Undo (Ctrl/⌘ Z)" disabled={!canUndo || !!busy} onClick={undo}><ArrowCounterClockwise size={17} /></button><button className="icon-button" aria-label="Redo photo adjustment" title="Redo (Ctrl/⌘ Shift Z)" disabled={!canRedo || !!busy} onClick={redo}><ArrowClockwise size={17} /></button><button className="icon-button" aria-label="Toggle face framing guides" aria-pressed={guides} onClick={() => setGuides(v => !v)}><FrameCorners size={19} /></button></div></div>
          {tab === 'attire' && settings.outfit !== 'original' && fitTools}
          {tab === 'photo' && cleanupOpen && <div className="fit-tools photo-cleanup-tools" aria-label="Photo retouch tools"><div className="fit-tool-grid">
            <button aria-pressed={photoMode === 'clone'} disabled={!!busy} onClick={() => { setPhotoMode('clone'); setShowOriginal(false); }}><CopySimple size={16} />Clone retouch</button>
            <button aria-pressed={photoMode === 'erase'} disabled={!!busy} onClick={() => { setPhotoMode('erase'); setShowOriginal(false); }}><Eraser size={16} />Erase edge</button>
            <button aria-pressed={photoMode === 'restore'} disabled={!!busy} onClick={() => { setPhotoMode('restore'); setShowOriginal(false); }}><PaintBrush size={16} />Restore photo</button>
          </div>{photoMode === 'clone' && <div className="clone-source-tools"><p role="status">{pickingSource || !cloneSource ? 'Tap clean skin or fabric to sample.' : 'Brush the hair. Crosshair shows the source.'}</p><button className="text-button" disabled={!!busy} aria-pressed={pickingSource || !cloneSource} onClick={() => setPickingSource(true)}><Crosshair size={16} />{cloneSource ? 'Change source' : 'Pick source'}</button></div>}</div>}
          <EditorViewport key={`${source}-${previewSize}`} ratio={selectedSize.height / selectedSize.width} printWidth={selectedSize.width} photoPan={photoPan} onPhotoPanChange={tab === 'photo' && photoMode === 'transform' ? setPhotoPan : undefined}>{resolution => <div className={`portrait-image ${rendering ? 'updating' : ''}`} style={{ aspectRatio: `${selectedSize.width} / ${selectedSize.height}`, '--photo-ratio': selectedSize.height / selectedSize.width } as CSSProperties}>
              {previews[previewSize] ? <img src={showOriginal && comparison ? comparison : previews[previewSize]} alt={isDemo ? legacySample ? 'Avril Lavigne sample photograph showing current edits' : 'Avril Lavigne AI-generated demo portrait showing current edits' : 'Your portrait with current edits'} draggable={false} /> : <div className="photo-skeleton" aria-label="Preparing photo preview" />}
              {guides && <div className="face-guides" aria-hidden="true"><div className="head-guide" /><span className="eye-guide" /><span className="chin-guide" /></div>}
              {canTransform && <TransformEditor key={`${source}-${previewSize}-${settings.outfit}-${activeLayer}-${activeLayer === 'attire' ? fitMode : tab === 'photo' ? photoMode : 'transform'}`} source={source} originalSource={originalSource} settings={settings} ratio={selectedSize.height / selectedSize.width} layer={activeLayer} mode={activeLayer === 'attire' ? fitMode : tab === 'photo' ? photoMode : 'transform'} brushSize={brushSize} resolution={resolution} locked={activeLayer === 'photo' && photoMode === 'transform' && !photoPan} cloneSource={cloneSource} pickingSource={pickingSource} onPickSource={point => { setCloneSource(point); setPickingSource(false); }} onChange={transform} onBegin={begin} onEnd={end} onCancel={cancel} />}
            </div>}
          </EditorViewport>
          {canTransform && <p className="outfit-drag-hint" id="outfit-drag-hint"><ArrowsOutSimple size={14} />{tab === 'photo' && photoMode === 'clone' ? 'Sample matching skin or fabric, then brush the hair. Use small strokes.' : tab === 'photo' && photoMode === 'transform' && !photoPan ? 'Photo locked. Turn Pan on to move or resize.' : tab === 'photo' && photoMode !== 'transform' ? `${photoMode === 'erase' ? 'Erase photo edges' : 'Restore original pixels'} with the brush. Undo works too.` : activeLayer === 'attire' && fitMode === 'warp' ? 'Drag a grid dot to reshape the clothing.' : activeLayer === 'attire' && (fitMode === 'erase' || fitMode === 'restore') ? `${fitMode === 'erase' ? 'Erase' : 'Restore'} clothing with the brush. Undo works too.` : `Drag ${activeLayer} to move. Pull a dot to resize.`}</p>}
          <div className="preview-footer"><div className="preview-size-switch" aria-label="Preview photo size">{PHOTO_SIZES.map(s => <button key={s.id} aria-pressed={previewSize === s.id} onClick={() => setPreviewSize(s.id)}>{s.name}</button>)}</div>

          <div className="photo-actions"><button className="button ghost" aria-pressed={showOriginal} title={showOriginal ? 'Show edited' : 'Compare original'} onClick={() => setShowOriginal(v => !v)}><ArrowsOutSimple size={16} />{showOriginal ? 'Show edited' : 'Compare original'}</button><button className="button ghost" title="Save photo" disabled={!!busy || rendering} onClick={exportPhoto}><DownloadSimple size={16} /> Save photo</button></div></div>
          <p className="photo-output-size" role="status">{previewSize === 'passport' ? '35 × 45 mm' : `${selectedSize.name} in`} · {Math.round(selectedSize.width / 25.4 * 300)} × {Math.round(selectedSize.height / 25.4 * 300)} px at 300 PPI<span>Preview uses relative print sizes. Zoom in to edit closely.</span></p>
          <div className="photo-caption"><span className="file-name">{fileName}</span>{isDemo && <small>Avril Lavigne demo. Image details in Help.</small>}</div>
        </section>
        <section className="sheet-area" aria-label="Print sheet preview">
          <div className="pane-heading"><span>Print sheet</span><span className="count-badge">{total} pcs</span></div>
          <div className="paper-meta"><strong>{paper.name}</strong><span>{paper.label}</span></div>
          <div className="sheet-stage"><div className="paper" data-testid="paper" style={{ aspectRatio: `${paper.width}/${paper.height}` }}>
            {(pages[currentPage] || []).map((item, index) => <div className={`paper-photo ${cutGuides ? 'cut-guides' : ''}`} key={`${currentPage}-${index}`} style={{ left: `${item.x / paper.width * 100}%`, top: `${item.y / paper.height * 100}%`, width: `${item.width / paper.width * 100}%`, height: `${item.height / paper.height * 100}%` }}><img src={previews[item.id]} alt="" /></div>)}
            {!pages.length && <div className="paper-empty"><Stack size={28} /><p>{layout.error ? 'Adjust your paper settings.' : 'Add copies to fill your sheet.'}</p><button onClick={() => { setTab('copies'); setMobileView('edit'); }}>Choose copies</button></div>}
          </div></div>
          <div className="page-controls"><button className="icon-button" aria-label="Previous sheet" disabled={currentPage === 0} onClick={() => setPageIndex(currentPage - 1)}><ArrowLeft size={16} /></button><span>Sheet {pages.length ? currentPage + 1 : 0} of {pages.length}</span><button className="icon-button" aria-label="Next sheet" disabled={currentPage >= pages.length - 1} onClick={() => setPageIndex(currentPage + 1)}><ArrowRight size={16} /></button></div>
          {layout.error && <p className="layout-error" role="alert">{layout.error}</p>}
          <p className="sheet-hint"><CheckCircle size={15} /> Actual photo sizes. Nothing stretched.</p>
          <button className="text-button edit-copies" onClick={() => { setTab('copies'); setMobileView('edit'); }}>Edit copies & paper <ArrowRight size={14} /></button>
        </section>
        <footer className="export-bar"><div><Printer size={21} /><span><strong>{total} pictures <span className="summary-divider">/</span> {pages.length} {pages.length === 1 ? 'sheet' : 'sheets'}</strong><small>Print at Actual size / 100%. Match your paper size.</small></span></div><button className="button primary" disabled={!total || !pages.length || !!busy || rendering} onClick={exportPdf}><DownloadSimple size={18} />{busy === 'export' ? 'Preparing PDF...' : isDemo ? 'Download sample PDF' : 'Download PDF'}</button></footer>
      </div>
      <div className="page-foot"><span>Made for your next opportunity.</span><button className="text-button" onClick={() => help.current?.showModal()}>Photo & printing tips <ArrowRight size={13} /></button></div>
      {busy === 'background' && <div className="processing"><div className="processing-shimmer" /><strong>Removing background on your device</strong><p role="status">{progress}</p><button className="button secondary" onClick={cancelBackground}>Cancel removal</button></div>}
      <div className={`toast ${notice ? 'visible' : ''}`} role="status" aria-live="polite">{notice && <><CheckCircle size={18} /><span>{notice}</span></>}</div>
    </main>
    <dialog ref={help} className="help-dialog"><div className="dialog-header"><h2>A better photo, a better print.</h2><button className="icon-button" aria-label="Close help" onClick={() => help.current?.close()}><X size={20} /></button></div><div className="help-body"><h3>Start with a clear portrait</h3><p>Face the camera straight on. Include your full head and shoulders, use even lighting, and avoid filters. Adjust the crop for each photo format using the preview buttons.</p><h3>Upload from your phone</h3><p>JPG/JPEG, PNG, WebP, HEIC/HEIF, AVIF, GIF, BMP, ICO and TIFF photos are supported up to 20 MB. The app checks the file contents and prepares a browser-friendly copy locally. GIF uses the first frame; TIFF uses the first page. Large photos are reduced to a 3072-pixel working copy for smoother editing. If a cloud photo cannot be read, download its original to your device first. RAW, PSD, SVG and documents need to be exported as JPG or PNG.</p><h3>Clean up photo edges</h3><p>Under Photo, open Retouch & erase. For hair lying over skin or clothing, choose Clone retouch: tap a clean matching area to sample, then brush over the hair with small strokes. Change source when moving to different skin or fabric. Clone copies existing texture with soft edges; it cannot reconstruct completely hidden detail. Erase edge removes the outer silhouette and reveals the background color, so it should not be used over skin or clothing. Restore photo paints pixels from your original image back into the photo. This can recover hair or ears removed by the background tool. Reset photo cleanup removes manual strokes only. Clothing uses its own separate brush under Attire.</p><h3>Work close up</h3><p>Use the view zoom buttons from 25% to 400%. Above 100%, select Pan view to look around without changing your crop. Turn Pan view off to adjust clothing or erase. Under Photo, Pan on unlocks photo movement and resizing; Pan off locks the photo so you can scroll safely. Fit returns to 100% on a shared relative print scale: 1 × 1 is half the width and height of 2 × 2. Selecting a format resets the view zoom so its relative size is visible. View zoom does not change your printed crop or image dimensions. To include more head and shoulders in the exported photo, reduce Photo → Framing → Zoom below 1×.</p><h3>Keep the outfit natural</h3><p>Clothing templates need a little fitting. Move the collar below the chin and adjust the width to your shoulders. Review long hair and the neckline before printing.</p><h3>Get the print size right</h3><p>Download the PDF. Choose the same paper size in your printer settings and select Actual size or 100%. Turn off Fit to page and browser headers or footers. In Copies, choose your quantities, paper size, margins and spacing, then download your PDF. The paper preview shows the copies that will be printed.</p><h3>Passport-style is a size preset</h3><p>The 35 × 45 mm preset is for general photo layouts. Official passport and visa rules vary, and may prohibit clothing edits or background changes. Check the issuing authority before using an edited image.</p><h3>Install Porma Studio</h3><p>In a supported browser, use Install app or your browser’s install menu. On iPhone or iPad, open in Safari and choose Share, then Add to Home Screen. Editing and PDF downloads work offline after the app has cached; first-time background removal needs an internet connection to download its model.</p><h3>Example image</h3><p>The default square portrait of Avril Lavigne is AI-generated for demonstration. It is not an authentic studio photo or an official ID. Your uploaded photo keeps its own identity and edits.</p><h3>Previous sample photo credit</h3><p>Avril Lavigne photo © Glenn Francis, www.PacificProDigital.com. <a href="https://commons.wikimedia.org/wiki/File:Avril_Lavigne_2013_(cropped).jpg" target="_blank" rel="noreferrer">Source on Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. Cropped by Tym2412; the editor can apply further crop, lighting and clothing changes. Edited sample images are shared under the same license. Sample download metadata includes this credit.</p><h3>Your photo stays here</h3><p>Portraits are processed in your browser. One draft, including your photo, edits and print settings, is saved in this browser on this device and restored when you return. Delete saved draft removes the stored copy; your next edit starts saving again. Browser storage can be cleared or unavailable, so download important work. No portrait is sent to a server. Theme preferences and app assets are also stored locally.</p></div><button className="button primary full" onClick={() => help.current?.close()}>Got it</button></dialog>
  </>;
}
