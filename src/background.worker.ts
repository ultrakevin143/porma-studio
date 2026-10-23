/// <reference lib="webworker" />
import { ImageSegmenter } from '@mediapipe/tasks-vision';
import loaderUrl from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url';
import wasmUrl from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url';
import { personAlpha } from './portrait-mask.mjs';

const scope = self as unknown as DedicatedWorkerGlobalScope;
const modelUrl = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite';
async function modelBytes() {
  let cache: Cache | undefined;
  try { cache=await caches.open('porma-person-model-v1');const hit=await cache.match(modelUrl);if(hit)return new Uint8Array(await hit.arrayBuffer()); } catch { /* Storage is optional. */ }
  const response=await fetch(modelUrl);if(!response.ok)throw new Error('Model download failed');
  const total=Number(response.headers.get('content-length'));
  const reader=response.body?.getReader();let bytes:Uint8Array;
  if(reader){const chunks:Uint8Array[]=[];let size=0,last=0;while(true){const {value,done}=await reader.read();if(done)break;chunks.push(value);size+=value.length;if(performance.now()-last>150){last=performance.now();scope.postMessage({type:'progress',message:total ? `Downloading portrait model: ${Math.min(100,Math.round(size/total*100))}%. Your photo stays here.` : 'Downloading portrait model. Your photo stays here.'});}}bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}}
  else bytes=new Uint8Array(await response.arrayBuffer());
  try {await cache?.put(modelUrl,new Response(new Uint8Array(bytes).buffer));}catch{/* Model can run without persistent caching. */}
  return bytes;
}
scope.onmessage = async (event: MessageEvent<{ source: string }>) => {
  let bitmap:ImageBitmap|undefined,segmenter:ImageSegmenter|undefined;
  try {
    bitmap=await createImageBitmap(await fetch(event.data.source).then(r=>{if(!r.ok)throw new Error('Photo unavailable');return r.blob();}));
    const scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height));
    const width=Math.round(bitmap.width*scale),height=Math.round(bitmap.height*scale);
    const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d',{willReadFrequently:true})!;
    ctx.drawImage(bitmap,0,0,width,height);bitmap.close();bitmap=undefined;
    const model=await modelBytes();scope.postMessage({type:'progress',message:'Separating your portrait from the background… You can keep using the editor.'});
    segmenter=await ImageSegmenter.createFromOptions({wasmLoaderPath:loaderUrl,wasmBinaryPath:wasmUrl},{baseOptions:{modelAssetBuffer:model,delegate:'CPU'},canvas:new OffscreenCanvas(1,1),runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});
    const result=segmenter.segment(canvas);
    try {
      const background=result.confidenceMasks?.[0];if(!background)throw new Error('No person mask');
      const probabilities=background.getAsFloat32Array();
      const mask=new OffscreenCanvas(background.width,background.height),mx=mask.getContext('2d')!,data=mx.createImageData(background.width,background.height);
      for(let i=0;i<probabilities.length;i++){
        data.data[i*4]=data.data[i*4+1]=data.data[i*4+2]=255;data.data[i*4+3]=personAlpha(probabilities[i]);
      }
      mx.putImageData(data,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,width,height);ctx.globalCompositeOperation='source-over';
    } finally {result.close();}
    const blob=await canvas.convertToBlob({type:'image/png'});scope.postMessage({type:'complete',result:blob});
  } catch(error) {console.warn('Portrait separation failed',error);scope.postMessage({type:'error'});}
  finally {bitmap?.close();segmenter?.close();}
};
