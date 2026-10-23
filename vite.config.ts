import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'prompt',
    // globPatterns below already covers these assets. Adding /assets images
    // through includeAssets too creates conflicting Workbox revisions.
    includeAssets: [],
    manifest: {
      name: 'Porma Studio', short_name: 'Porma',
      description: 'Your photo. Ready for print.',
      theme_color: '#24684e', background_color: '#f6f7f8',
      display: 'standalone', start_url: '/', scope: '/',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,woff2,png,jpg,svg}', '**/avif_dec-*.wasm'],
      globIgnores: ['**/*background-removal*', '**/*onnx*'],
      maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
      cleanupOutdatedCaches: true,
      clientsClaim: true,
    },
  })],
  build: { chunkSizeWarningLimit: 800 },
});
