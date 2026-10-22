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

Layer fitting tools, 22 October 2026:

- Photo/Attire selection, independent dragging and proportional corner resizing, collar-anchored attire scale, and a -15° to 15° attire rotation slider.
- Bounded adjustment history with one undo step per direct gesture, redo, and keyboard shortcuts. Uploading a new source resets this history. Removal/restoration and copy quantities remain separate from adjustment history.
- Export and worker/live previews share rotated garment painting. Selection frames and handles are never exported.
- Unit coverage includes grouped history, redo branching, cancellation, transform limits, and collar anchoring. Browser coverage includes all four mouse resize handles, independent layers, rotation in exported pixels, responsive aspect ratios, 44px touch handles, cancellation, and offline editing/export. Touch checks use Chromium emulation, not a physical phone.

Additional tuxedo options, 22 October 2026:

- Men's black tuxedo with satin lapels/bow tie and women's ivory tuxedo with black lapels/ribbon bow. Both are separate transparent 1254px square generated assets using the original outfits as composition references. Prompts are in branding/tuxedo-prompts.md.
- Both use the existing independent-layer transform, rotation, history, and export pipeline. All four clothing styles remain available alongside Keep original.
- Production build and targeted browser checks passed: transparent upper/neck pixels with opaque shirt/jacket pixels, selection, resize/undo, distinct 600×600 exports, 320px no-overflow layout, and offline selection with both assets precached.

Advanced attire editing and dark theme, 22 October 2026:

- Eight resize targets, outline dragging, rotation dot, center snapping, and a nine-point clothing warp mesh. Erase/Restore brushes use nondestructive garment masks; the original photo remains underneath. All effects share preview, worker, PNG, and PDF painting.
- Desktop tools are under the tabs; phone tools sit below the layer selector. Neutral charcoal/slate dark surfaces replace the former green cast. The mobile export bar no longer obscures the fitting canvas; desktop panes expand to retain downloads.
- Production build, 14 unit tests, transform regression, upload/mixed-sheet regression, and dedicated mesh raster checks passed locally. Advanced browser checks cover garment-only pixel changes, mask restoration/history, 44px targets, 320/390/768/1366px light/dark layouts, touch interruption, and offline PNG/PDF export. Physical-phone testing remains outstanding.
- Design references from 21st.dev are recorded in THIRD_PARTY.md; no remote component scripts were added.

Scrolling/layout correction and natural lighting, 22 October 2026:

- Removed the oversized attire-height override and sticky sidebar tools. Desktop root/main/editor form a bounded viewport with one settings scroller; native wheel reaches the first and last control while portrait and export remain visible. At extremely short heights the shell falls back to normal page flow. Phone layout uses one document scroller.
- Outfit selection collapses to a selected summary with Change outfit. Common fit controls appear immediately, advanced numeric controls use a disclosure, and editing modes sit above the canvas. Task tabs now own layer selection. Labels distinguish position from scale.
- Added Skin tone & lighting: a reversible one-click preset, shadow lift, brightness, warmth and reset. Corrections run on portrait pixels locally and share the preview/worker/export pipeline. Texture, geometry, alpha and black/white points are preserved by the tonal operation. No skin detector or generated facial detail is used.
- Production build, 17 unit tests, wheel/layout tests at 1366×577, 1024×633 and 1366×900, 320/390px phone layouts, lighting export/undo/redo/reset, offline PNG/PDF, existing transform/warp/erase/touch regressions and upload/mixed-sheet regressions passed locally. Phone checks use Chromium emulation. Layout detector returned no findings.

Warp edge correction, 22 October 2026:

- Reproduced a lower-left outward drag of 20px producing 0px of handle movement and unchanged clothing pixels. The 22px hit-target inset was incorrectly reused as the movement boundary. Outer points now move to the photo boundary, with bounded horizontal room outside it; pointer and keyboard use the same limits. Warp-stage clearance keeps hit targets usable.
- Tessellation now aligns to the nine control coordinates instead of sampling only a uniform image grid. Synthetic fabric markers land within one preview pixel of their point in the tested unrotated/rotated and preview/export cases. Nearby grid lines are snapped rather than added to bound paint cost.
- Regression covers outward motion at all four corners, visible clothing changes, undo/redo, keyboard, 320px emulated touch, PNG output, seam coverage, and existing fitting/offline behavior. Physical-phone testing remains outstanding.

View magnification, local recovery and sample update, 23 October 2026:

- Added separate 100–400% editor view zoom, bounded Pan and Fit. View-only geometry leaves exported crop/size unchanged and maintains 44px editing targets; enlarged live rendering is capped at 720px. Normal phone scrolling and the desktop settings scroller remain available.
- One local IndexedDB draft stores original/processed photo blobs, clothing/warp/mask/lighting settings, quantities, format and paper settings. Completed edits synchronously journal metadata against the matching photo and start saving immediately; active editing gestures are debounced. Recovery reconstructs local object URLs. Delete saved draft removes the stored copy, with subsequent edits saving again. Storage failures keep editing/downloads available. Undo history and view zoom/pan are not restored.
- Replaced the default sample with a credited Avril Lavigne photograph from Wikimedia Commons under CC BY-SA 4.0. Help links the source/license and sample PNG/PDF metadata retains attribution. JPG is included in offline precaching. Uploaded portraits receive no sample credit metadata.
- Verification: production/PWA build and 17 unit tests; existing transform and scrolling/lighting regressions; view-only PNG equivalence, zoomed warp, uploaded blob/mask/mesh recovery, quantities/paper/PDF, immediate refresh, draft deletion and unavailable-storage handling. Responsive checks cover 1366×577, 1024×633, 390×844 and 320×740; emulated touch pan and offline draft restoration. Physical-phone testing remains outstanding.

Generated example and photo edge cleanup, 23 October 2026:

- Generated a square, front-facing Avril Lavigne portrait in formal attire on white, labeled as an AI-generated demonstration. The generated original is public/assets/avril-id-generated.png; branding/avril-2x2-example.png is the 600×600 sample export. Existing photographic sample drafts keep their old source/credit and have an explicit Try generated ID sample action.
- Added Photo → Background → Clean up photo edges with Move photo, Erase edge and Restore photo. Normalized portrait strokes follow crop/format changes, remain independent of clothing masks and share the live/worker/PNG/PDF pipeline. Restore paints from the original upload, including pixels lost in an automatic cutout. Reset photo cleanup clears manual strokes only; history and local drafts include them.
- Production/PWA build and 17 unit tests passed. Controlled-cutout browser checks cover pixel restoration from original, background erase, per-stroke undo/redo, framing/format attachment, worker/export parity, local recovery, legacy source credit, desktop/phone bounds, touch brush and offline recovery. Automatic model inference is unchanged; the regression uses deterministic worker output. Physical-phone testing remains outstanding.


Print size check, 23 October 2026:

- Added Copies → Check print size → Download test sheet. It generates a standalone PDF using the selected Letter/A4/long-bond/4×6 paper, horizontal and vertical 50 mm rulers and exact 1×1 / 2×2 outlines. The PDF requests PrintScaling None and explains Actual size / 100% printing. It does not alter portrait exports or store any printer compensation factor.
- Test-sheet downloads remain available with zero photo quantities. The lazy module is precached with the PWA, and the chosen paper survives local draft recovery. Busy/error states use the existing app patterns.
- Production build and 17 unit tests passed. Browser checks cover all paper downloads, zero-copy state, desktop visibility/scroller, 320/390px normal page flow, 44px action, offline download and paper recovery. Independent PDF parsing confirms MediaBoxes, ruler/square lengths and unclipped text; rendered 4×6 and Letter proofs were visually inspected. Physical printer output has not been measured.


Zoom-out range correction, 23 October 2026:

- Removed the editing-view lower limit of 100%. Zoom-out now reaches 75%, 50% and 25%, then disables at 25%; zoom-in returns through the same steps before continuing to 400%. Fit returns to the 100% fitted view. Pan clears and disables at or below Fit.
- Adapted fitting-frame insets at tiny view sizes to avoid negative rectangle/mesh bounds. Help distinguishes view magnification from the separate exported-photo crop control.
- Production/PWA build and 17 unit tests passed. Browser regression verifies the zoom sequence and limits, Fit, unchanged 600px PNG bytes/history, finite transform/warp frames and 320/390px layouts.


Warp console correction, 23 October 2026:

- Reproduced six SVG polyline attribute errors in production when Warp mounts before asynchronous outfit loading completes. No points exist during that first render. The grid and handles now render only when all nine points are present and finite, with no undefined coordinate serialization.
- Added stable names to upload, range, copy count, name strip, paper and cutting-guide fields to resolve the browser's missing form-field identity warning.
- Production build and 17 unit tests passed. Dedicated regression captures console errors and page exceptions, delays outfit images, repeats cached tool mounts and checks keyboard/undo, zoom/format switching and named fields at desktop and 320px widths. Existing zoom-out regression now captures console errors too.
