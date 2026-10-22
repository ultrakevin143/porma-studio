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

- JPG, PNG, and WebP upload with type, byte-size, and decoded-image limits.
- Crop/zoom, horizontal/vertical position, and brightness controls.
- Original clothing, navy suit and tie, or charcoal blazer. Width, position, and height are adjustable.
- Optional on-device background removal with white, pale blue, and gray replacement backgrounds.
- Independent 0-99 piece counts for 1x1, 2x2, and 35x45 mm passport-style photos.
- Optional name strip inside the selected physical photo boundary.
- A4, short bond (Letter), long bond (8.5x13 inches), and 4x6-inch photo paper.
- Zero inter-photo spacing by default, adjustable outer margin and gap, optional cutting guides.
- Shared millimetre placement logic for preview and PDF. Overflow creates more pages without shrinking photos.
- Individual 300-PPI PNG download and multi-page PDF download.
- Offline app shell, local theme preference, responsive phone controls, keyboard support, reduced motion.

## Practical limits

Clothes are transparent photographic overlays, not generative AI clothing replacement. They need manual collar/shoulder fitting and may overlap long hair or existing clothes. This version does not automatically detect faces or certify photo quality. Background removal is optional; its first use downloads a model and runs locally, with visible errors if unavailable. Offline editing and PDF export are cached; offline background removal is not guaranteed.

Photos and edits are held in memory and cleared on refresh. Download before refreshing, installing an update, or closing the page. No portraits are sent to a server. The app downloads its background-removal model and engine from the library's asset hosts. The generated sample is explicitly labeled synthetic.

Passport-style means a 35x45 mm layout preset, not official acceptance. Check the issuing authority for the required size and whether editing is permitted.

## Printing

Use the matching paper size and **Actual size / 100%**. Turn off Fit to page. Outer margins depend on your printer's printable area; borderless modes may enlarge or crop. Measure a test photo before printing a batch. Use the PDF rather than printing the browser UI.

## Verification

`npm test` checks mixed-size layout, exact dimensions, copy preservation, pagination, bounds, and non-overlap. `npm run build` runs TypeScript and the production/PWA build. Browser verification is documented under `.impeccable/review/` when present.

## Assets and attribution

The geometric logo is in `public/logo.svg`; PWA icons are derived from it with `scripts/make-icons.mjs`. The source logo and brand preview are also in `branding/`.

The demo portrait and clothing cutouts were generated specifically for this project. Their generation prompts are embedded in the PNG metadata. UI icons use Phosphor. Tabs use Radix. Manrope is self-hosted through Fontsource. PDF export uses jsPDF. Background removal uses IMG.LY's `@imgly/background-removal`; its terms and third-party notices are in that package's `LICENSE.md` and `ThirdPartyLicenses.json`. See `THIRD_PARTY.md` for design references and dependency information.
