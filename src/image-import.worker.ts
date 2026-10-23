/// <reference lib="webworker" />
import { checkDimensions, fitDimensions, inspectImage, preparePixels } from './image-file.mjs';

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = async (event: MessageEvent<{ buffer: ArrayBuffer }>) => {
  const buffer = event.data.buffer;
  let bitmap: ImageBitmap | undefined;
  try {
    const info = inspectImage(buffer);
    if (typeof createImageBitmap === 'function' && info.format !== 'tiff') {
      try {
        const swapped = info.orientation >= 5;
        const size = info.width && info.height && info.format !== 'avif' && info.format !== 'heif' ? fitDimensions(swapped ? info.height : info.width, swapped ? info.width : info.height) : undefined;
        bitmap = await createImageBitmap(new Blob([buffer], { type: info.mime }), { imageOrientation:'from-image', ...(size ? { resizeWidth:size.width, resizeHeight:size.height, resizeQuality:'high' as const } : {}) });
        checkDimensions(bitmap.width,bitmap.height);
        const target = fitDimensions(bitmap.width,bitmap.height);
        scope.postMessage({ kind:'bitmap', bitmap, ...target }, [bitmap]);
        bitmap = undefined;
        return;
      } catch { bitmap?.close(); bitmap = undefined; }
    }
    let decoded: { width: number; height: number; data: Uint8Array | Uint8ClampedArray }, orientation = info.orientation;
    if (info.format === 'avif') {
      const { default:decode, init } = await import('@jsquash/avif/decode');
      const { default:wasmUrl } = await import('@jsquash/avif/codec/dec/avif_dec.wasm?url');
      await init({ locateFile: () => wasmUrl });
      const result = await decode(buffer);
      if (!result) throw new Error('AVIF decoding failed');
      decoded = result; orientation = 1;
    } else if (info.format === 'heif') {
      const { default: makeHeif } = await import('libheif-js/libheif-wasm/libheif-bundle.mjs');
      const lib = await makeHeif();
      const decoder = new lib.HeifDecoder();
      let images: import('./image-import-types').HeifImage[] = [];
      try {
        images = decoder.decode(new Uint8Array(buffer));
        const image = images.find(image => image.is_primary()) || images[0];
        if (!image) throw new Error('No image found');
        const width = image.get_width(), height = image.get_height();
        checkDimensions(width,height);
        const data = new Uint8ClampedArray(width*height*4);
        await new Promise<void>((resolve,reject) => image.display({ data, width, height }, result => result ? resolve() : reject(new Error('HEIF decoding failed'))));
        decoded = { data, width, height }; orientation = 1; // libheif applies container transforms.
      } finally {
        images.forEach(image => image.free());
        if (decoder.decoder) lib.heif_context_free(decoder.decoder);
      }
    } else if (info.format === 'tiff') {
      const { default: UTIF } = await import('utif');
      const ifd = UTIF.decode(buffer)[0];
      if (!ifd) throw new Error('No TIFF page found');
      const tag = (name: string, fallback = 0) => { const value = ifd[name]; return typeof value === 'number' ? value : Number(value?.[0] ?? fallback); };
      if (tag('t262') === 32803 || ifd.t50706) throw new Error('RAW camera data needs to be exported as JPG or PNG first.');
      checkDimensions(tag('t256'),tag('t257'));
      UTIF.decodeImage(buffer,ifd);
      decoded = { width:ifd.width, height:ifd.height, data:UTIF.toRGBA8(ifd) };
      orientation = tag('t274',1);
    } else if (info.format === 'jpeg') {
      const { decode } = await import('jpeg-js');
      decoded = decode(new Uint8Array(buffer), { useTArray:true, formatAsRGBA:true, tolerantDecoding:true, maxResolutionInMP:100, maxMemoryUsageInMB:256 });
    } else {
      scope.postMessage({ kind:'native-fallback' }); return;
    }
    const result = preparePixels(decoded.data,decoded.width,decoded.height,orientation);
    scope.postMessage({ kind:'pixels', ...result }, [result.pixels.buffer]);
  } catch (error) {
    scope.postMessage({ kind:'error', message:error instanceof Error ? error.message : 'Photo decoding failed' });
  } finally { bitmap?.close(); }
};
