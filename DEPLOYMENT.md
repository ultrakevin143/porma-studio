# Porma Studio deployment

- Production: https://porma-studio.vercel.app/
- GitHub source: https://github.com/ultrakevin143/porma-studio (private)
- Vercel project: https://vercel.com/kevinmercado987-gmailcoms-projects/porma-studio
- Production branch: main
- Framework: Vite
- Build: npm run build
- Output: dist
- Environment variables: none

Created through the existing Vercel GitHub integration. The first production deployment was verified Ready and used commit ca76d617a9fcfd2b3981c522e54d82677372ebc6. Future pushes to main trigger production updates.

Live checks completed on 22 October 2026:

- Public HTTPS page, manifest, service worker, portrait, and both clothing assets return HTTP 200.
- Portrait preview and formal-attire selection work.
- A mixed 12-piece PDF downloaded successfully and was verified as a PDF file.
- A local synthetic portrait uploaded into the editor successfully.
- On-device background removal completed successfully on the hosted site.
- 390px phone layout has no horizontal overflow and editing tabs remain above the export bar.
- The cached hosted app reloads with the tab offline and downloads a PDF offline.

Browser test captures and sample PDFs are stored locally under .impeccable/review and are excluded from Git and deployment uploads.

Background-removal regression fix, 22 October 2026:

- Inference now runs in its own worker, with a Cancel action, a three-minute watchdog, bounded input resolution, and worker cleanup on failure/unmount. Unsupported browsers retain editing and downloads without a main-thread inference fallback.
- Portrait and clothing geometry is shared between previews/exports. Switching square/passport-style formats preserves their alignment; zoom now allows 0.5× for extra headroom.
- Local production-build inference completed in 58.7 seconds with a maximum page-heartbeat gap of 82.6 ms. Cancel/retry, replacement color, and original-background restoration passed.
- Cancelling actual inference in an emulated 390px Chromium viewport restored controls in 104 ms; the worker closed after 2093 ms and could not apply stale output. Worker-load failure and unsupported OffscreenCanvas recovery passed.
- TypeScript/production build, five unit tests, browser export/layout checks from 320–1366px, and offline reload/PDF checks passed. Phone checks use emulation; a physical phone was not tested.

Direct attire positioning:

- In Attire, choose an outfit and drag it on the portrait with a mouse or finger. A small canvas shares export painting logic and updates while the pointer is held; the face stays fixed. Sliders stay in sync, and keyboard arrows move the outfit with larger steps on Shift.
- Pointer capture supports releasing outside the photo. Escape, window blur, a second finger, and pointer cancellation end the gesture safely. The fit persists across photo formats and is included in downloads.
- Regression coverage: desktop mouse/keyboard, outside release and limits, Escape and synthesized window blur, exact passport PNG dimensions, Chromium-emulated touch at 390px, two-finger interruption, cancellation, and a successful subsequent drag. Physical-phone gestures remain untested.
