# Porma Studio

Your photo. Ready for print.

A browser-only React + Vite ID photo editor with light and dark themes, PWA installation, editable clothing templates, custom copy quantities, and true-size PDF print sheets.

## Open locally

Install Node.js, then double-click **Start Porma Studio.cmd** in this folder. It builds the app and opens a production preview with PWA support. Keep its terminal open while using the app.

For development with live code updates, run:

```sh
npm install
npm run dev
```

## Production and PWA preview

```sh
npm run build
npm run preview
```

Open the printed localhost URL. PWA installation and offline caching are active in this production preview and on HTTPS deployments, not in the Vite development server. The install button uses the browser install prompt when available and otherwise shows platform instructions.

## Vercel

Live site: https://porma-studio.vercel.app/

Source repository: https://github.com/ultrakevin143/porma-studio (private).

The `main` branch is connected to Vercel production. Push changes to `main` to deploy updates. Build command: `npm run build`. Output directory: `dist`. No environment variables or backend services are needed. `vercel.json` includes the matching settings.

## Features

- Content-based JPG/JPEG, PNG, WebP, HEIC/HEIF, AVIF, GIF, BMP, ICO and TIFF import up to 20 MB. Handles missing or incorrect MIME types, camera EXIF orientation and native decoder failure. GIF uses its first frame; TIFF uses its first page. A cancellable worker prepares a browser-friendly copy capped at 3072 pixels per side. RAW, PSD, SVG and documents need a JPG/PNG export first. Photo processing stays on-device.
- Crop/zoom and horizontal/vertical position controls. Separate editor-view magnification (25–400%), Pan and Fit support detailed collar/neck work without changing the crop or exported dimensions. View zoom steps below Fit are 75%, 50% and 25%; Fit returns to 100%. Editing handles remain 44px on screen; magnified previews render at 720px. The separate Photo → Framing → Zoom control changes the exported crop and can go below 1×.
- Skin tone & lighting: a one-click Enhance lighting preset, adjustable Natural light shadow lift, Brightness, Warmth, and Reset lighting. Tonal corrections preserve texture and geometry, affect the source portrait rather than the added garment, and appear in preview, PNG, and PDF. They run locally and work offline.
- Original clothing, navy suit and tie, charcoal blazer, men's black tuxedo with bow tie, or women's ivory tuxedo with ribbon bow. Select the Photo or Attire task tab to drag that layer independently, or pull a corner to resize proportionally. Attire adds four side dots for independent width/length stretching, a rotation dot (âˆ’15Â° to 15Â°), draggable outline edges, and horizontal center snapping.
- Transform / Warp / Erase / Restore tools sit directly above the portrait. Selecting an outfit collapses the catalogue to a selected-outfit summary and Change outfit; common fit sliders appear immediately, with extra numeric controls in Precise adjustments. Warp uses nine bounded mesh points to reshape the collar and shoulders. Erase removes only added clothing, revealing the original photo; Restore paints the fabric back. Brush size is adjustable, and masks follow outfit movement, resize, rotation, and warping. Switching outfits clears that outfitâ€™s warp and mask; Undo recovers them.
- Undo/redo for the last 50 photo adjustments. Each direct drag, resize, warp, or brush stroke is one undo step. Keyboard arrows move the selected layer (or resize a focused corner); Shift makes larger steps. Ctrl/Cmd Z and Ctrl/Cmd Shift Z undo and redo outside text fields.
- Photo edge cleanup under Photo → Retouch & erase: Clone retouch copies a manually sampled clean area of skin or fabric over stray hair with soft brush edges. It is a local clone stamp, not automatic reconstruction. Pick/change source above the preview, then brush in small strokes. Erase edge only removes outer-silhouette leftovers to the background; Restore photo recovers original pixels, including hair/ears removed by the automatic cutout. Brush size, per-stroke undo/redo, Reset photo cleanup, view zoom, crop/format attachment and local recovery are supported. It edits the portrait layer independently of added clothing and uses the same mask in live preview, worker previews, PNG and PDF.
- Optional on-device background removal in a dedicated worker, with cancellation and white, pale blue, and gray replacement backgrounds.
- Independent 0-99 piece counts for 1x1, 2x2, and 35x45 mm passport-style photos.
- Optional name strip inside the selected physical photo boundary.
- A4, short bond (Letter), long bond (8.5x13 inches), and 4x6-inch photo paper.
- Zero inter-photo spacing by default, adjustable outer margin and gap, optional cutting guides.
- Shared millimetre placement logic for preview and PDF. Overflow creates more pages without shrinking photos.
- Individual 300-PPI PNG download and multi-page PDF download.
- Offline app shell, local theme preference, responsive phone controls, keyboard support, reduced motion.
- Desktop workspace fits the available window; one visible settings scrollbar reaches the whole inspector while the portrait and download action stay visible. Phones use normal page scrolling. Extremely short desktop windows fall back to page scrolling.

## Practical limits

Clothes are transparent photographic overlays, not generative AI clothing replacement. They need manual collar/shoulder fitting. Use Warp for shape adjustments and Erase for clothing that overlaps the neck or hair. Erasing an overlay reveals whatever was in the original photo; it cannot reconstruct skin hidden in the uploaded image. Square and passport-style formats share portrait/outfit alignment; the taller format reveals more above and below the square crop. Zoom can go below 1Ã— to leave more headroom. This version does not automatically detect faces or certify photo quality. Lighting correction operates across the portrait rather than detecting skin; it does not smooth skin, generate detail, or reconstruct missing image information.

Background removal is optional; its first use downloads a model and runs locally in a dedicated worker so inference cannot block the editor. Cancel terminates that worker and keeps the original photo. Processing stops with recovery instructions after three minutes or on failure. Large source photos are proportionally reduced to a maximum 2048-pixel edge for removal to bound memory; the original remains available. Browsers without worker image processing retain editing/export and show an explanation instead of running inference on the main thread. Offline editing and PDF export are cached; offline background removal is not guaranteed.

One local draft is saved in IndexedDB, including the original portrait, processed cutout, photo/clothing settings, warp and erase strokes, copy quantities, selected format and paper settings. Completed edits also write a synchronous metadata journal matched to the saved photo, then start an image-database save immediately; active gestures are debounced. A status in the inspector reports saved/saving/failure. Delete saved draft removes the persisted copy; editing again starts saving again. Draft recovery does not restore undo history or the view zoom/pan. Browser storage may be unavailable, cleared, or evicted, so download important work. No portraits are sent to a server. The app downloads its background-removal model and engine from the library's asset hosts. The default square Avril Lavigne portrait is an AI-generated demonstration, labeled in the preview and sample download metadata. The previous Commons photograph is retained for older local drafts, with its original source and CC BY-SA credit in Help and download metadata. A 600×600 PNG example is available in branding/avril-2x2-example.png (2×2 inches at 300 PPI).

Undo covers photo settings such as framing, outfit fit, brightness, background color, and name-strip edits. Uploading a new photo clears this adjustment history. Background removal/restoration and piece counts use their own controls and are not included in adjustment undo.

Passport-style means a 35x45 mm layout preset, not official acceptance. Check the issuing authority for the required size and whether editing is permitted.

## Printing

Use the matching paper size and **Actual size / 100%**. Turn off Fit to page. Outer margins depend on your printer's printable area; borderless modes may enlarge or crop. Measure a test photo before printing a batch. Use the PDF rather than printing the browser UI.

## Verification

`npm test` checks mixed-size layout, exact dimensions, copy preservation, pagination, bounds, non-overlap, format alignment, and preview/export geometry. `npm run build` runs TypeScript and the production/PWA build. Against `npm run preview -- --port 4176`, run `node scripts/verify-background.mjs` for real inference with a page heartbeat, cancellation, retry, and restoration; `node scripts/verify-background-recovery.mjs` checks worker failure, unsupported browsers, and cancelling actual inference on an emulated phone viewport. Set `PORMA_TEST_URL` to target another server. Browser verification is documented under `.impeccable/review/` when present.

`node scripts/verify-attire-drag.mjs` verifies live mouse dragging, keyboard movement, format changes, outside release, Escape, a synthesized blur event, export dimensions, Chromium touch emulation, second-finger interruption, and touch cancellation. These checks do not replace testing on a physical phone.

`node scripts/verify-transform-editor.mjs` checks all four resize handles, independent layer editing, collar anchoring, grouped undo/redo, rotation in exported pixels, exact print dimensions, undistorted responsive previews, 44px touch targets, and interrupted touch resizing. Captures cover light/dark at 1366px, 390px, and 320px. Unit tests cover history branching, cancellation, limits, and proportional resize geometry.

## Assets and attribution

The geometric logo is in `public/logo.svg`; PWA icons are derived from it with `scripts/make-icons.mjs`. The source logo and brand preview are also in `branding/`.

The clothing cutouts and original test portrait were generated specifically for this project. The active Avril Lavigne ID-style sample is AI-generated; the previous Commons photograph is retained for draft compatibility. UI icons use Phosphor. Tabs use Radix. Manrope is self-hosted through Fontsource. PDF export uses jsPDF. Background removal uses Google's MediaPipe Tasks Vision and its Selfie Multiclass segmentation model (Apache-2.0). See `THIRD_PARTY.md` for design references and dependency information.

The two additional tuxedo overlays were created with built-in image generation using the original clothing templates as composition references. Final prompts and asset paths are recorded in `branding/tuxedo-prompts.md`. `node scripts/verify-tuxedos.mjs` checks their real alpha channels, independent selection, resizing/undo, distinct 600Ã—600 exports, 320px layout, and cached offline selection.

`node scripts/verify-fitting-tools.mjs` checks side/rotation/outline controls, nine-point warping, clothing-only erase/restore, gesture undo/redo, changed export pixels, mobile touch interruption, responsive themes, and cached offline PNG/PDF export. Pixel comparisons disable accelerated 2D canvas to keep Chromium from changing rasterizers after repeated readbacks. Phone tests use emulation.

`node scripts/verify-workspace-lighting.mjs` tests real mouse-wheel reachability at 1366Ã—577, 1024Ã—633 and 1366Ã—900, visible portrait/export bounds, collapsed outfit selection, phone page flow, lighting preset/export pixels, grouped undo/redo/reset, and offline PNG/PDF output. `tests/lighting.test.mjs` checks neutral identity, alpha preservation, varied shadow/complexion values, temperature direction and protected black/white points.

`node scripts/verify-warp-edges.mjs` reproduces the formerly blocked outward warp drag and checks all four outer points, keyboard motion, undo/redo, export dimensions, and 320px emulated touch. Warp handles can move to the photo edge and into the surrounding horizontal workspace. `node scripts/verify-warp-raster.mjs` also verifies that rendered fabric markers follow control points at preview/export scales and after rotation, without exposing triangle seams.

`node scripts/verify-zoom-draft.mjs` checks view-only zoom/pan, 44px zoomed controls, exact PNG preservation, uploaded image/warp/mask restoration, quantities/paper, immediate refresh, draft deletion, storage failure, desktop/phone flow, emulated touch pan, offline restoration, and sample download attribution.

`node scripts/verify-photo-cleanup.mjs` uses a controlled worker cutout to verify restoring original pixels missing from the processed image, erasing leftovers, undo/redo, crop/format attachment, preview/export parity, reset, draft recovery, legacy sample credit, offline behavior and narrow touch layouts. It does not rerun ML inference.

The previous calibration-only PDF action has been removed. The interface downloads the actual photo PNG or print-sheet PDF.

## Phone photo workflow

The whole 180px upload box opens the picker and accepts drag-and-drop. Upload, Framing and Skin tone & lighting are collapsible; phones open one section at a time. While Framing or Lighting is open, a compact live preview stays sticky above the controls, including Compare original. Photo movement and resize handles start locked. Pan on (green) unlocks the photo; Pan off (red) restores normal touch scrolling. Above 100%, Pan view moves only the view. Clothing tools remain intentional direct manipulation. The readout distinguishes 1x1 (300x300px), 2x2 (600x600px) and 35x45mm (413x531px) at 300 PPI.

Local drafts encode photo bytes as ArrayBuffers for IndexedDB compatibility with WebKit; older Blob-based drafts still restore. Writes serialize conversions and transactions so stale saves cannot overwrite newer photos or deletion.

`node scripts/verify-phone-upload.mjs` checks Chromium and WebKit imports, EXIF/TIFF orientation, 48MP downsampling, cancellation, retry, PNG exports, local restore and the full upload hit area. Synthetic fixtures live in `tests/fixtures/uploads/`; the upstream HEIC sample is downloaded once and checked against a fixed SHA-256. `node scripts/verify-mobile-photo-controls.mjs` checks real emulated touch scrolling, Pan lock, independent view panning and sticky lighting previews. Phone tests are browser emulation, not physical-device certification.

`node scripts/verify-zoom-out.mjs` verifies 75/50/25% view reduction, the lower bound, zooming back in, Fit, unchanged PNG bytes/history, finite small-scale transform/warp geometry and 320/390px layout.

`node scripts/verify-warp-loading.mjs` holds outfit images pending, verifies that the warp grid waits for nine finite coordinates, and checks repeated cached tool mounts, keyboard/undo, zoom/format switching and stable form-field names on desktop/phone layouts. It captures browser console errors as well as page exceptions; SVG attribute errors are console messages, not page exceptions.

At 100% view zoom, photo formats use a common relative print scale: 1x1 is half the displayed width and height of 2x2, and passport-style uses 35x45mm proportions. Format selection resets view zoom. This does not change crop settings, quantities, or true-size exports. Background and Retouch & erase use the same disclosure styling as Upload, Framing and Lighting.

Short desktop windows (up to 700px tall) use page scrolling with a 640px editor workspace so opening brush tools cannot collapse the photo canvas. The inspector retains its own bounded settings scroller.

Background removal uses MediaPipe's Selfie Multiclass 256 model, explicitly keeping hair, body skin, face skin, clothing and accessories while removing category zero (background). Confidence is clamped and smoothly mapped to alpha rather than classifying dark clothing as generic background. The model is fetched from Google's pinned version-1 URL and cached locally when storage permits; the WebAssembly loader/binary ship with the app. All inference runs in a cancellable worker, with no photo uploads. Remove background again regenerates an older saved cutout from the untouched original without resetting crop or manual adjustments. Fine strands, transparency and difficult boundaries can still require Erase edge/Restore photo.
