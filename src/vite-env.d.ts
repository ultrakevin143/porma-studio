/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
declare module 'libheif-js/libheif-wasm/libheif-bundle.mjs' {
  export default function makeHeif(): Promise<{
    HeifDecoder: new () => { decoder: number; decode(buffer: Uint8Array): import('./image-import-types').HeifImage[] };
    heif_context_free(context: number): void;
  }>;
}
