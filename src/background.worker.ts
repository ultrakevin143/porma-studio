/// <reference lib="webworker" />
import { removeBackground } from '@imgly/background-removal';

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = async (event: MessageEvent<{ source: string }>) => {
  let bitmap: ImageBitmap | undefined;
  try {
    let input = await fetch(event.data.source).then(response => {
      if (!response.ok) throw new Error('Could not open photo');
      return response.blob();
    });
    bitmap = await createImageBitmap(input);
    // Bound working memory for camera uploads; 2048 px still exceeds a 300 PPI ID print.
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    if (scale < 1) {
      const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      input = await canvas.convertToBlob({ type: 'image/png' });
    }
    bitmap.close(); bitmap = undefined;
    let lastProgress = 0;
    const result = await removeBackground(input, {
      model: 'isnet_quint8', device: 'cpu', proxyToWorker: false,
      progress: (key, current, total) => {
        if (performance.now() - lastProgress < 150 && current !== total) return;
        lastProgress = performance.now();
        scope.postMessage({ type: 'progress', message: key.startsWith('fetch')
          ? `Downloading model files: ${Math.round(current / Math.max(1, total) * 100)}%. Your photo stays here.`
          : 'Separating your portrait from the background… You can keep using the editor.' });
      },
    });
    scope.postMessage({ type: 'complete', result });
  } catch {
    scope.postMessage({ type: 'error' });
  } finally { bitmap?.close(); }
};
