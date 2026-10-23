---
name: "Porma Studio"
description: "A calm portrait editor and true-size contact-sheet workspace."
colors:
  page: "#f6f7f8"
  surface: "#fdfefe"
  stage: "#edf0ef"
  subtle: "#f2f4f3"
  ink: "#202725"
  muted: "#59645f"
  line: "#dce2de"
  strong-line: "#aebbb4"
  accent: "#24684e"
  accent-ink: "#f8fcfa"
  accent-soft: "#e7f1eb"
  danger: "#a33131"
  danger-bg: "#fff0ef"
  focus: "#24684e"
  page-dark: "#0e1116"
  surface-dark: "#171c24"
  stage-dark: "#111720"
  subtle-dark: "#222b37"
  ink-dark: "#f1f5f9"
  muted-dark: "#a6b2c2"
  line-dark: "#303d4e"
  strong-line-dark: "#60738b"
  accent-dark: "#8be0bb"
  accent-ink-dark: "#0b2118"
  accent-soft-dark: "#203e35"
  danger-dark: "#ffb4a6"
  danger-bg-dark: "#3d2529"
  focus-dark: "#8be0bb"
  print-white: "#ffffff"
typography:
  headline:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "29px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-1px"
  metadata:
    fontSize: "13px"
    lineHeight: 1.5
  data-label:
    fontSize: "15px"
    fontWeight: 750
  brand:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "22px"
    fontWeight: 800
    letterSpacing: "-0.8px"
  title:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "18px"
    fontWeight: 750
    lineHeight: 1.5
    letterSpacing: "-0.015em"
  body:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "16px"
    lineHeight: 1.65
  label:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.4
  hint:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "16px"
    lineHeight: 1.65
rounded:
  field: "6px"
  control: "8px"
  panel: "12px"
spacing:
  compact: "8px"
  control: "10px"
  small: "12px"
  standard: "16px"
  section: "20px"
  pane: "22px"
  large: "24px"
  gutter: "36px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 15px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 15px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 15px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0 10px"
    height: "39px"
  tool-navigation:
    textColor: "{colors.muted}"
    height: "60px"
    padding: "0 15px"
  count-badge:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "5px"
    padding: "5px 9px"
  studio-container:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
  outfit-choice:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px"
  copy-counter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
  print-paper:
    backgroundColor: "{colors.print-white}"
    width: "100%"
---

# Design System: Porma Studio

## Overview

**Creative North Star: "The Photo Studio Contact Sheet"**

The approved photo-studio / contact-sheet direction makes the portrait and physical print sheet the visual anchors. Quiet green controls, cool neutral surfaces and precise borders support an editing task without competing with the photograph. The geometric stacked-photo logo is the original Porma Studio identity used by this build.

This document extracts src/styles.css, src/App.tsx, src/main.tsx and public/logo.svg. The metaphor and code-first direction were user-approved; descriptive names, named rules and numerical implementation choices below document the resulting code, not additional user decisions. This is regular CSS with semantic custom properties, not an official branded design system.

**Key Characteristics:**

- A portrait-first workspace with a physical contact-sheet preview.
- Border-based grouping and restrained tonal layering.
- Forest accents in light mode and mint accents in dark mode.
- Readable Manrope typography, with tabular numerals for changing values.
- Responsive canvas tools, a bounded desktop settings scroller, and normal phone page flow.

## Colors

The palette pairs forest with cool paper-like neutrals; dark mode uses mint accents against neutral charcoal/slate surfaces. Frontmatter is the normative value table. Unsuffixed keys are light mode; corresponding -dark keys record the same semantic CSS property under data-theme=dark.

### Primary

- **Forest / Mint** (accent pair): primary download, selected navigation, outlines and active controls.
- **Pale forest / Deep green** (accent-soft pair): selected outfits, segmented choices and count badges.
- **Chalk / Deep forest ink** (accent-ink pair): text and icons on the solid accent.
- **Focus forest / Focus mint** (focus pair): keyboard focus, intentionally equal to the accent values.

### Neutral

- **Cool page** (page pair): outer application background.
- **Studio surface** (surface pair): header, controls, fields, sheet surround and dialogs.
- **Portrait stage** (stage pair): recessed surround behind the photograph.
- **Soft surface** (subtle pair): subdued controls, upload area and hover fills.
- **Primary ink** (ink pair): content; **muted ink** (muted pair): supporting instructions and inactive controls.
- **Divider** (line pair): panel boundaries; **control boundary** (strong-line pair): field strokes and stronger separators.
- **Print white** (print-white): constant portrait canvas and paper, independent of the theme.

Error feedback uses danger and danger-bg pairs for text and its supporting surface. These are status colors, not another brand accent. White, pale blue and light gray background-replacement swatches are photo-content choices, not general interface colors.

**The Printed White Rule.** Keep the portrait canvas and printed paper white in both themes; theme the surrounding editor surfaces instead.

**The Selected State Rule.** Use the accent with its soft surface for selection, and the solid accent treatment for the primary action.

## Typography

**Display and Body Font:** self-hosted Manrope Variable, with sans-serif fallback, imported through @fontsource-variable/manrope. There is no separate display or mono family. The wordmark's second word uses weight (450).

**Character:** practical and readable, with stable roles across phones and desktops. Manrope and the existing palette remain authoritative. Instructions and help use 16px (1rem), ordinary controls 14px, metadata 13px, data labels 15px, and section headings 18px. Relative CSS tokens preserve browser font scaling. Narrow inspector text wraps naturally; longer help paragraphs stay within 65ch.

### Hierarchy

- **Headline:** 29px base, 26px on phones and compact desktop layouts, with short-window reductions retained.
- **Brand:** 22px base; 19px on phones and 18px below 360px.
- **Title:** 18px inspector headings with 750 weight. Dialog titles retain 20–21px.
- **Body and hint:** 16px / 1.65 for readable instructions, the quick guide, and help text.
- **Label:** 14px for controls, tool tabs, range labels and action buttons; data labels use 15px.
- **Metadata:** 13px / 1.5 for dimensions, draft status, source labels and secondary print notes. Essential instructions never use the old 8–12px scale.

**The Count Alignment Rule.** Use tabular numerals for copy inputs, totals, range readouts, count badges and pagination.

## Layout

The canvas is centered at maximum width (1520px) with outer gutters from the gutter token. The actual header is (76px). The desktop panes use a 320px inspector, flexible portrait area, and 300px sheet pane. At 901–1150px, the inspector is 300px and the sheet is 240px; attire tools use two columns. Above 1500px, the outer panes are 340px and 350px. The wider inspector gives larger labels space to wrap.

Above (900px), the root occupies 100dvh in a flex column. The header and heading consume their natural rows; the editor fills the remaining height with minmax(0,1fr) and an automatically sized export row with a 78px minimum. The settings region has min-height:0, a visible scrollbar and stable gutter. Its tabs and compact privacy footer remain outside that region. The portrait scales proportionally within its available stage; paper remains secondary. At heights at or below (680px), header/heading chrome condenses. At extreme heights at or below (480px), the shell falls back to one ordinary page scroller.

At (1150px) and below, gutters become (22px) and panes tighten. From (761px) through (900px), the inspector occupies the left column and portrait and sheet stack in the right. At (760px) and below, gutters become (16px), the header becomes (66px), and Edit photo / Print sheet is the top-level view switch. In Edit photo, Photo / Attire / Copies tabs sit above the portrait and active controls follow the preview. Print sheet hides the portrait and tool tabs, retaining copy controls below the paper.

Phones use normal document scrolling without an internal settings scroller or floating export bar. Outfit choices precede the portrait while choosing; after selection, the portrait and compact tool row lead, followed by the selected-outfit inspector. Export follows the controls. The minimum page width is (320px). Screen dimensions never establish printable photo size.

## Elevation & Depth

Borders and tones organize panes; soft shadows suggest physical portrait and paper. The shell and outfit choices have no permanent drop shadow. A progress overlay has its own ambient shadow, and help uses a dark translucent backdrop.

### Shadow Vocabulary

- **Portrait:** 0 8px 28px rgba(35,58,43,.1), under the image.
- **Paper:** 0 3px 15px rgba(47,65,55,.14), under the contact sheet.
- **Progress:** 0 10px 40px rgba(20,40,30,.2), under the processing overlay.
- **Dialog backdrop:** rgba(15,25,20,.6), behind help.

**The Paper Depth Rule.** Use diffuse shadows to distinguish physical portrait and paper previews; keep the main editor grouped by borders and surface tones.

## Shapes

Controls use the control radius, fields and counters use field, and shell and dialog use panel. Inset selections and count badges use (5px); phone shell and toast use (10px). Circles belong to background swatches and outfit selection indicators. Portrait and paper have square corners. One-pixel borders organize the editor; the upload zone is dashed and cutting guides are optional thin strokes.

The original logo combines a rounded green square, stacked paper outlines and a mint photo block. Use the shipped SVG asset rather than reconstructing it with interface text or font glyphs.

## Components

### Buttons

Primary actions are accent with accent ink; secondary actions are surface with a divider stroke; ghost actions are muted text on transparent. They share control corners and label typography. Normal actions have minimum height (40px); desktop PDF export is at least (43px). Primary hover uses brightness (.94); secondary and ghost hover use tonal fills. Focus is a (2px) focus-color outline offset by (4px). Disabled controls use opacity (.45), and active buttons scale to (.98).

Button transitions take (160ms). Notices fade and translate over (180ms). Photo placement fades from opacity (.5) to (1) over (180ms) without reduced motion. Processing uses a (1.4s) ease-in-out loop. Reduced-motion mode disables animation and transition. These treatments acknowledge state changes.

### Chips

The passive count badge uses soft accent, accent text and tabular numerals. It is not a filter or action.

### Cards / Containers

The editor is one bordered shell with adjacent panes. Outfit choices are bordered rows with a small image, two text levels and a selection indicator. Selection uses an accent stroke and soft fill. The upload target is subdued with a dashed boundary; dragging uses the selected palette.

### Inputs / Fields

Text fields and selects use surface, ink, stronger boundary and field corners. Height grows from (39px) to (44px) on phones. Native sliders and checkboxes use the accent. Sliders pair a label with right-aligned tabular values. Counters group decrement, numeric entry and increment inside one boundary, followed by pcs; phone counter buttons grow to (39px × 42px). Status-colored banners announce errors. Numeric limits disable the corresponding increment or decrement action.

### Navigation

Radix Tabs provides Photo / Attire / Copies behavior. Active tabs use accent text and a (2px) underline; the strip is (48px) on desktop and (54px) on phones. The selected task determines the edited layer; there is no duplicate Photo/Attire switch. Phone view and portrait-size switches use softly filled selected segments. Theme controls expose pressed states. Phosphor SVG icons accompany text or accessible action labels.

### Portrait and Contact Sheet

The portrait is a real composited image with optional dashed framing guides. Paper retains its selected physical aspect ratio and places photos proportionally from layout measurements. Mixed quantities repack the sheet and add pages as needed. The primary visual endpoint is PDF download. The synthetic sample is identified in the interface and sample downloads.

The preview header groups undo/redo and framing guides. Four corner targets resize the photo; attire adds side stretch dots, a rotation dot and a nine-point warp grid. Every fitting point has a 44px hit area. A single contextual tool row sits above the portrait, and the task tab selects its layer. The size selector and compare/save actions share a compact preview footer on desktop. Guides never appear in downloads.

## Do's and Don'ts

### Do:

- **Do** preserve the semantic light and dark token pairings when extending a component.
- **Do** keep the printed paper and portrait canvas white in either theme.
- **Do** retain visible tool tabs and a compact tool row above the portrait on phones, with normal page scrolling and unobstructed export.
- **Do** use real image assets for the portrait and attire, and SVG icons for interface actions.
- **Do** show quantities in pcs and retain tabular numerals where values change.
- **Do** honor reduced motion and keep keyboard focus visible.

### Don't:

- **Don't** turn the working editor into a decorative card stack or a marketing composition.
- **Don't** replace the approved studio direction with glow or decorative gradients.
- **Don't** derive physical photo size from screen pixels or shrink printed photos to fit a page.
- **Don't** present clothing overlays as face or body generation, or imply official passport acceptance.

## Attire fitting tools

The selected-outfit inspector shows a thumbnail/name, Change outfit and common position/width controls. The full catalogue opens only on request. Precise adjustments discloses horizontal position, rotation and length. Erase/Restore display brush settings, while Warp exposes its reset action. Tools occupy a four-button contextual row above the canvas in both device classes, without a sticky palette covering settings. Dark selected segments remain brighter slate with explicit boundaries.

Eight resize targets, a separate rotation dot, and nine warp points use 44px hit areas. Editing guides use dark forest against the white photo in either theme. The print preview stays paper-white. Each gesture is one undo step. Mask and mesh painting is shared by preview, worker and exports.

## Skin tone and lighting

Photo settings include Enhance lighting, Natural light, Brightness, Warmth and Reset lighting. The preset uses brightness104, naturalLight35 and warmth3. Natural light lifts shadows with highlight protection; warmth shifts midtone temperature while retaining black/white points. The correction applies to portrait pixels before compositing the added garment, background replacement and name strip. It changes no geometry or spatial texture and does not classify skin. Neutral settings use the original rendering path. A bounded three-layer cache keeps repeated canvas painting inexpensive.

Warp control bounds distinguish the 22px hit-target inset from fitting limits. Outer points may move to the vertical photo boundary and slightly into surrounding horizontal workspace. The Warp stage reserves vertical clearance for touch targets. Pointer and keyboard share those bounds. Rendering tessellation passes through the control coordinates so fabric underneath a point follows it in both preview and export.


## Close-up editing and local recovery

A compact view-control row sits below the attire modes: zoom out, tabular percentage, zoom in, Fit and Pan. Magnification is view-only (25–400%) and independent of printed framing. The image grows in actual layout coordinates, keeping handle targets at 44px instead of scaling their hit areas. The viewport clips the enlarged composition; Pan moves within its image bounds. Below Fit, zoom steps are 75%, 50% and 25%. Fit resets view zoom/pan to 100%. Pan view appears above Fit. Photo movement has an independent Pan on/off toggle at every scale. Small-scale fitting frames adapt their insets to keep nonnegative geometry while retaining 44px handle targets. View state resets on photo/format changes, remains across tool changes and is not part of history or saved drafts. Enlarged live painting is capped at 720px.

The inspector footer reports local draft status and exposes Delete saved draft. One IndexedDB record stores portrait blobs and edit/print settings; source URLs are reconstructed on recovery. Completed edits synchronously journal metadata against a photo identity before beginning database transactions, with active pointer gestures debounced. Page hiding attempts a final flush. Undo history and transient view state are session-local. Storage failures use direct recovery copy; editing/export remain available. The Avril Lavigne demo is explicitly identified and credited in Help; exports carry its CC BY-SA attribution in metadata.


## Photo edge cleanup and generated sample

Photo → Retouch & erase directly exposes the brush for flyaway hair and stray edges, with a contextual three-button row (Clone retouch, Erase edge, Restore photo). Brush size and Reset photo cleanup sit inside that disclosure. The normal editor view controls support precise close-up work. Photo strokes use normalized source-image coordinates and follow crop/format changes. Clone retouch is the default: choose a matching clean source, then brush the hair. A visible crosshair and a persistent Change source control explain the two-step interaction. Each stroke samples a frozen pre-stroke portrait to avoid feedback, with soft brush edges; it copies existing texture rather than inventing hidden detail. Edge erasure affects only portrait alpha and explicitly reveals the background. Both operations share chronological history and the export pipeline. Restore recovers original photo pixels, including pixels absent from a model cutout. Added clothing has its own mask. Reset clears manual photo strokes without undoing automatic separation.

The default square portrait of Avril Lavigne is AI-generated for demonstration and explicitly labeled in the preview, Help and sample export metadata. Existing sample-avril-v1 drafts retain their former Commons source and attribution. New sample identity is sample-avril-generated-v2.


## Phone photo workflow

The full upload region is a native button with a 180px minimum height, visible hover/focus states and shared picker/drop behavior. The format hint names common formats and the 20 MB limit. Reading/conversion progress uses a nonmodal status row with Cancel opening. Failure preserves the current photo and clears the picker so the same file can be retried.

Five matching native details/summary disclosures group Upload photo, Framing, Skin tone & lighting, Background, and Retouch & erase. Phones keep one open at a time. While Framing, Lighting or Retouch & erase is open, a compact live preview stays sticky above the controls, including Compare original and a 300-PPI size readout. The photo starts locked with no resize handles or pointer capture, so swiping scrolls the page. Pan on is green, Pan off is red, and both have text labels. Above 100%, Pan view moves the view independently of the print crop. Clothing manipulation still follows explicit attire-tool selection.

The output readout distinguishes square framing from physical 1x1/2x2 dimensions. Only the actual PNG and print-sheet PDF actions are exposed; the test-sheet action has been removed.

## Quick guide

First-time visitors see a nonmodal four-step guide inside the settings scroller: Photo, Attire, Copies, and Paper/Download. Editing remains available throughout. Skip guide or Done stores `porma-guide-v1` locally; the visible Quick guide button reopens it. Navigation switches the relevant tab, opens Paper & spacing for the last step, and focuses its heading. Counts, photo edits and print settings remain intact. Storage failures never block dismissal. On phones the guide follows normal document flow, and the export action wraps into a full-width row.

## Relative photo-size preview

The view stage uses a square reference corresponding to 2x2. At 100%, the selected image width is scaled by its physical width divided by 50.8mm; its aspect ratio supplies height. Thus 1x1 is half the displayed width and height of 2x2, and passport-style is proportionally 35x45mm. The stage remains independent of selected aspect ratio on phones. Switching format resets view zoom and pan while preserving photo edits and copy quantities. PNG exports remain 300x300, 600x600 and 413x531 pixels at 300 PPI. Pan view appears only when the magnified image actually exceeds the available viewport.

At desktop widths above 900px and window heights up to 700px, the page scrolls around a 640px studio. This reserves a usable portrait stage when extra tool rows are visible instead of allowing the stage to collapse to zero height. Taller desktops retain the viewport-filling shell.

Background removal remains local in a cancellable worker. The cutout state exposes Remove background again beside Restore original background so a previously saved cutout can be regenerated from the untouched original, without forcing an upload or resetting the crop. The MediaPipe Selfie Multiclass model keeps all person categories: hair, body skin, face skin, clothing and accessories. Background confidence is smoothly mapped to alpha. No color-based skin detection or blanket erosion is applied to the portrait.
