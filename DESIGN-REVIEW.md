# Design review

## Critique of the initial recommendations

The feature list was useful but not yet an interface. A long sequence of upload, outfit, crop, package, paper, and export screens would force users to remember earlier choices and obscure their print result. Porma instead keeps the portrait and sheet together on desktop, with Photo, Attire, and Copies controls in one inspector.

The user clarified that quantity is the main decision. The copy controls therefore emphasize pieces and the overall photo count; physical dimensions are secondary helper text. Preset packages are unnecessary for this first version because independent counts directly express the user's request.

A marketing hero, animated feature cards, decorative gradients, and a dashboard of metrics would compete with the photo. The photo-studio direction uses real portrait/clothing assets, a recognizable print sheet, a restrained geometric brand, and one semantic accent. Paper remains white in the dark theme because it represents physical output.

## 21st.dev references

Reviewed Image Uploader by LaviKatiyar, Theme Tabs by Ali Imam, and ReUI File Upload. Useful patterns: drag/drop with validation, immediate preview, inline recovery, and compact theme controls. Source code was not copied. Links are in THIRD_PARTY.md.

## Independent Impeccable review

The finish reviewer found two material gaps: the phone download bar concealed the editing tabs in the first viewport, and the direction contract omitted its seed provenance. Both were corrected in one batch. Photo / Attire / Copies now appear above the portrait at 320px and 390px in both themes. The FORM entry records f71056b0 and the user's choice. The reviewer scored both fixes resolved and returned disposition ship, scoped to those fixes.

## Runtime checks

Browser checks cover upload errors, local upload, mixed quantities, pagination, zero-copy state, download, comparison without changing the sheet, 600x600 PNG output, and overflow at 320, 360, 390, 430, 768, 1024, and 1366px. On-device background removal was tested successfully. Offline reload and PDF export were verified after correcting duplicate service-worker cache entries.

Preview processing uses a browser worker where supported, with a canvas fallback; final export separately renders at 300 pixels per inch. Machine-readable browser, background, PWA, and Lighthouse reports are retained in .impeccable/review locally. These checks do not replace testing on physical printers or every phone/browser combination.

The final throttled mobile Lighthouse run scored performance 69, accessibility 100, and best practices 100. LCP was 2.8 seconds and total blocking time 1.27 seconds. These performance results are below the aspirational targets; slower phones may need further optimization. Functional and layout checks passed. The numbers are lab results on this machine, not guarantees for all devices.
