# Photo-import fixtures

These are synthetic color-block images generated for import regression tests. They contain no user's portrait. Formats cover RGB/CMYK JPEG, EXIF rotation, TIFF orientation, PNG, WebP, AVIF, GIF, BMP and ICO. The 8000x6000 JPEG represents a 48MP camera upload without a large repository file; damaged.jpg intentionally contains incomplete JPEG data.

The browser test downloads the upstream libheif example HEIC into the ignored review cache on first use, rather than redistributing it as an application asset:

https://raw.githubusercontent.com/strukturag/libheif/master/examples/example.heic

Expected SHA-256: `7f8b363e4936c0666a25f64f3a92fda10bd8e5453be4592530b65a55dd98f3f2`

Run `node scripts/verify-phone-upload.mjs` against a production preview. Playwright Chromium and WebKit must be installed. Use `PORMA_CHROMIUM_ONLY=1` or `PORMA_WEBKIT_ONLY=1` to check one engine. The first HEIC-fixture download needs internet; the app's import itself stays local.
