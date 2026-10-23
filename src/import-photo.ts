import { fitDimensions, inspectImage, MAX_UPLOAD_BYTES } from './image-file.mjs';

type Decoded = { kind:'bitmap'; bitmap:ImageBitmap; width:number; height:number } | { kind:'pixels'; pixels:Uint8ClampedArray<ArrayBuffer>; width:number; height:number };
type Reply = Decoded | { kind:'native-fallback' } | { kind:'error'; message:string };
const aborted = () => new DOMException('Photo opening cancelled','AbortError');

function readFile(file: Blob, signal: AbortSignal): Promise<ArrayBuffer> {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    const abort = () => { reader.abort(); reject(aborted()); };
    const done = () => signal.removeEventListener('abort',abort);
    reader.onload = () => { done(); resolve(reader.result as ArrayBuffer); };
    reader.onerror = () => { done(); reject(new Error('Your phone could not read this file. Download the original photo to your device, then choose it again.')); };
    reader.onabort = () => { done(); reject(aborted()); };
    if (signal.aborted) { reject(aborted()); return; }
    signal.addEventListener('abort',abort,{ once:true });
    reader.readAsArrayBuffer(file);
  });
}

function workerDecode(buffer: ArrayBuffer, signal: AbortSignal): Promise<Reply> {
  return new Promise((resolve,reject) => {
    const worker = new Worker(new URL('./image-import.worker.ts',import.meta.url),{ type:'module' });
    const timer = setTimeout(() => finish(new Error('Opening this photo took too long. Try a smaller copy or save it as JPG in your Photos app.')),90000);
    const abort = () => finish(aborted());
    function finish(error?: Error, result?: Reply) {
      clearTimeout(timer); signal.removeEventListener('abort',abort); worker.terminate();
      if (error) reject(error); else resolve(result!);
    }
    worker.onmessage = event => finish(undefined,event.data);
    worker.onerror = event => { event.preventDefault(); finish(undefined,{ kind:'native-fallback' }); };
    signal.addEventListener('abort',abort,{ once:true });
    if (signal.aborted) { abort(); return; }
    worker.postMessage({ buffer },[buffer]);
  });
}

async function nativeImage(blob: Blob, signal: AbortSignal, asDataUrl = false): Promise<HTMLImageElement> {
  let url = '';
  try {
    if (asDataUrl) {
      url = await new Promise<string>((resolve,reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(reader.result as string); reader.onerror = () => reject(new Error('Photo read failed')); reader.readAsDataURL(blob);
      });
    } else url = URL.createObjectURL(blob);
    return await new Promise((resolve,reject) => {
      const image = new Image(); image.decoding = 'async';
      const timer = setTimeout(() => finish(new Error('Photo decoding timed out')),20000);
      const abort = () => finish(aborted());
      function finish(error?: Error) { clearTimeout(timer); signal.removeEventListener('abort',abort); image.onload = image.onerror = null; if (error) { image.src = ''; reject(error); } else resolve(image); }
      image.onload = () => finish(); image.onerror = () => finish(new Error('Photo decoding failed'));
      signal.addEventListener('abort',abort,{ once:true });
      if (signal.aborted) { abort(); return; }
      image.src = url;
    });
  } catch (error) {
    if (!asDataUrl && !signal.aborted) return nativeImage(blob,signal,true);
    throw error;
  } finally { if (url.startsWith('blob:')) URL.revokeObjectURL(url); }
}

export async function importPhoto(file: File, signal: AbortSignal, onProgress: (text:string) => void) {
  if (file.size === 0) throw new Error('This photo is empty or has not downloaded yet. Download the original from your Photos app, then choose it again.');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('This photo is over 20 MB. Save a smaller copy in your Photos app and try again.');
  onProgress('Reading photo from your device…');
  const buffer = await readFile(file,signal);
  const info = inspectImage(buffer);
  const blob = new Blob([buffer],{ type:info.mime });
  onProgress(info.format === 'heif' || info.format === 'tiff' ? `Converting ${info.label} on your device…` : `Preparing ${info.label} photo…`);
  let decoded: Reply | undefined;
  if (typeof Worker !== 'undefined') {
    try { decoded = await workerDecode(buffer,signal); }
    catch (error) { if (signal.aborted) throw aborted(); decoded = { kind:'native-fallback' }; }
  }
  if (signal.aborted) { if (decoded?.kind === 'bitmap') decoded.bitmap.close(); throw aborted(); }
  if (decoded?.kind === 'error' && /too large|invalid dimensions|memory limit|maxMemoryUsage|Resolution exceeds/i.test(decoded.message)) throw new Error('This photo needs too much memory to open on this device. Save a smaller copy and try again.');
  const canvas = document.createElement('canvas');
  let image: HTMLImageElement | undefined;
  try {
    let size: { width:number; height:number };
    if (decoded?.kind === 'bitmap' || decoded?.kind === 'pixels') size = fitDimensions(decoded.width,decoded.height);
    else {
      try { image = await nativeImage(blob,signal); }
      catch (error) {
        if (signal.aborted) throw aborted();
        throw new Error(`This ${info.label} photo could not be decoded. Open it in your Photos app, save or export a new JPG copy, then upload that copy. If it is stored in the cloud, download the original first.`);
      }
      size = fitDimensions(image.naturalWidth,image.naturalHeight);
    }
    canvas.width = size.width; canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser could not prepare this photo. Close other tabs or try a smaller image.');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (decoded?.kind === 'bitmap') ctx.drawImage(decoded.bitmap,0,0,canvas.width,canvas.height);
    else if (decoded?.kind === 'pixels') ctx.putImageData(new ImageData(decoded.pixels,decoded.width,decoded.height),0,0);
    else ctx.drawImage(image!,0,0,canvas.width,canvas.height);
    const output = await new Promise<Blob>((resolve,reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Your browser ran out of memory preparing this photo. Try a smaller copy.')),info.format === 'jpeg' ? 'image/jpeg' : 'image/png',.96));
    if (signal.aborted) throw aborted();
    return { blob:output, ...size, format:info.format, label:info.label };
  } finally {
    if (decoded?.kind === 'bitmap') decoded.bitmap.close();
    if (image) image.src = '';
    canvas.width = canvas.height = 1;
  }
}
