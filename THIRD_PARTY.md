# Design references and dependencies

## Local photo-import decoders

- libheif-js 1.23.5 (LGPL-3.0 and bundled codec notices): https://github.com/catdad-experiments/libheif-js . Its embedded WebAssembly build decodes the primary HEIC/HEIF image in a local worker.
- jpeg-js (decoder Apache-2.0; encoder Adobe BSD-style notices): https://github.com/jpeg-js/jpeg-js . Bounded JPEG software fallback when native decoding fails.
- UTIF.js (MIT): https://github.com/photopea/UTIF.js . First-page TIFF decoding and orientation metadata.
- @jsquash/avif (Apache-2.0 and bundled codec notices): https://github.com/jamsinclair/jSquash . AVIF fallback with a locally shipped, precached decoder binary.

Full notices remain in the installed packages. Test-fixture provenance is recorded beside the upload fixtures.

The interface is an original implementation. The following 21st.dev components were researched as interaction/design references; their source code was not copied:

- Image Uploader by LaviKatiyar: https://21st.dev/@lavikatiyar/components/image-uploader
- Segmented Button Group by Ruixen UI: https://21st.dev/@ruixen.ui/components/segmented-button-group
- Persistent Menubar by shadcn/ui: https://21st.dev/@shadcn/components/menubar/fixed
- Theme Tabs by Ali Imam: https://21st.dev/@designali-in/components/theme-tabs
- File Upload by ReUI / Sean Hello: https://docs.21st.dev/@sean0205/components/file-upload/card-upload

Patterns adapted: one-photo drop area, accepted-file and size hints, immediate image preview, inline recovery, compact theme selection, a persistent editing-tool group, and clear selected segments on neutral dark surfaces. No remote 21st.dev scripts or components are loaded by the application.

Libraries retain their own licenses. Manrope is provided under the SIL Open Font License. Review installed package license files for a full dependency inventory.

## Avril Lavigne sample photograph

`public/assets/avril-lavigne-sample.jpg` is **Avril Lavigne 2013 (cropped).jpg**, photograph © Glenn Francis, www.PacificProDigital.com, cropped by Wikimedia contributor Tym2412. Source: https://commons.wikimedia.org/wiki/File:Avril_Lavigne_2013_(cropped).jpg . Retrieved October 23, 2026. Used under CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/ . The supplied JPG is unchanged from that source; the editor can further crop, adjust lighting, or composite clothing. Edited sample images are distributed under CC BY-SA 4.0. This license applies to the sample image and adaptations, not the application code or users' uploaded portraits. App Help links the source and license; sample PNG description metadata and PDF subject metadata retain the credit. The photograph is a demonstration asset; no endorsement is implied.


## Generated ID-style sample

`public/assets/avril-id-generated.png` was generated with the built-in image-generation tool on October 23, 2026 as a fictional studio portrait of Avril Lavigne. It uses no input photograph. The prompt requests a front-facing, square head-and-shoulders portrait, white background, charcoal blazer/ivory blouse and natural studio light, without any card, document, text or watermark. It is labeled AI-generated in the application and sample downloads. `branding/avril-2x2-example.png` is the application's 600×600 export. The previous Commons photograph above remains available only for compatible older local drafts.

## Portrait background segmentation

MediaPipe Tasks Vision 1.1.1 and the Selfie Multiclass 256 model are provided by Google under Apache-2.0. The app uses the pinned version-1 model at https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite . Official model documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter#multi-class_selfie_segmentation_model . Model card: https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Multiclass%20Segmentation.pdf . Wasm loader and runtime are bundled from @mediapipe/tasks-vision; installed package notices apply. The model downloads locally; portraits are never sent to Google. This replaces the previous general-purpose IMG.LY cutout model.
