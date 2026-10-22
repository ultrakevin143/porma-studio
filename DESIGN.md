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
  brand:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "22px"
    fontWeight: 800
    letterSpacing: "-0.8px"
  title:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "13px"
    fontWeight: 750
    lineHeight: 1.5
    letterSpacing: "-0.15px"
  body:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "12px"
    lineHeight: 1.85
  label:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.4
  hint:
    fontFamily: "'Manrope Variable', sans-serif"
    fontSize: "11px"
    lineHeight: 1.7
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
- Compact Manrope typography, with tabular numerals for changing values.
- Responsive tool navigation and a persistent phone export action.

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

**Character:** compact, measured and suited to a working editor. The implemented scale is denser than the provisional direction's suggested sizes; values here describe the code rather than promote earlier estimates into tokens.

### Hierarchy

- **Headline:** the headline role serves the page title; it becomes (26px) below (1150px), (24px) in the intermediate two-column layout, and (23px) on phones.
- **Brand:** the brand role serves the wordmark; phones use (19px).
- **Title:** the title role serves inspector headings; phones use (14px). Dialog titles are (21px), then (20px) on phones.
- **Body:** the body role records help-dialog prose, which becomes (13px) on phones. General UI text is sized by component; this build establishes no universal paragraph role.
- **Label:** the label role records ordinary action buttons. Tool navigation uses weight (650).
- **Hint:** the hint role records instructions; phones use (12px).

Metadata is usually (10–11px); mobile copy labels grow to (14px). These are observed component treatments, not a new universal scale for future screens.

**The Count Alignment Rule.** Use tabular numerals for copy inputs, totals, range readouts, count badges and pagination.

## Layout

The canvas is centered at maximum width (1520px) with outer gutters from the gutter token. The actual header is (76px). Three adjacent panes use a (290px) inspector, flexible portrait area with minimum width (300px), and sheet pane spanning (275–330px). Above (1500px) they become (310px), a flexible minimum (350px), and (350px). These are implemented dimensions; the direction contract's earlier header and inspector dimensions were provisional.

Above (900px), editor height is calc(100dvh - 220px), bounded by (530px) and (760px), with a bottom export row (76px). The inspector body scrolls internally while its tabs and privacy footer stay outside that region. Portrait and paper previews adapt to the available height. Paper preview width is bounded between (160px) and (280px), retaining a useful size in short desktop windows. Frontmatter spacing records recurring CSS measurements, not an enforced arithmetic grid.

At (1150px) and below, gutters become (22px) and panes tighten. From (761px) through (900px), the inspector occupies the left column and portrait and sheet stack in the right. At (760px) and below, gutters become (16px), the header becomes (66px), and Edit photo / Print sheet is the top-level view switch. In Edit photo, Photo / Attire / Copies tabs sit above the portrait and active controls follow the preview. Print sheet hides the portrait and tool tabs, retaining copy controls below the paper.

On phones export is fixed (16px) from either side and max(10px, env(safe-area-inset-bottom)) from the bottom. Main content reserves (90px) below it; notices and progress sit above export. The minimum page width is (320px). Screen dimensions never establish printable photo size.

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

Radix Tabs provides Photo / Attire / Copies behavior. Active tabs use accent text and a (2px) underline; the strip is (60px) high, then (54px) on phones. Phone view and portrait-size switches use softly filled selected segments. Theme controls expose pressed states. Phosphor SVG icons accompany text or accessible action labels.

### Portrait and Contact Sheet

The portrait is a real composited image with optional dashed framing guides. Paper retains its selected physical aspect ratio and places photos proportionally from layout measurements. Mixed quantities repack the sheet and add pages as needed. The primary visual endpoint is PDF download. The synthetic sample is identified in the interface and sample downloads.

The compact toolbar above the portrait selects Photo or Attire and exposes adjustment undo/redo. The selection uses the existing soft accent segment treatment. Four (44px × 44px) transparent hit targets carry (11px) square resize markers with an accent outline. A one-pixel accent frame follows the visible selected layer; it is an editing aid and never appears in downloads. Handles stay inside the photo so cropped clothing remains adjustable. Dragging a layer and resizing it are separate gestures, each grouped into one undo step. Attire rotation uses a labeled slider in Fine-tune the fit. On desktop, the portrait fits its stage's available height and width without changing its aspect ratio; small phones reduce its size while retaining touch targets.

## Do's and Don'ts

### Do:

- **Do** preserve the semantic light and dark token pairings when extending a component.
- **Do** keep the printed paper and portrait canvas white in either theme.
- **Do** retain visible tool tabs above the portrait on phones and the fixed export action with safe-area clearance.
- **Do** use real image assets for the portrait and attire, and SVG icons for interface actions.
- **Do** show quantities in pcs and retain tabular numerals where values change.
- **Do** honor reduced motion and keep keyboard focus visible.

### Don't:

- **Don't** turn the working editor into a decorative card stack or a marketing composition.
- **Don't** replace the approved studio direction with glow or decorative gradients.
- **Don't** derive physical photo size from screen pixels or shrink printed photos to fit a page.
- **Don't** present clothing overlays as face or body generation, or imply official passport acceptance.

## Attire fitting tools

The desktop sidebar keeps a two-column Transform / Warp / Erase / Restore group under the tabs. Phones place the same tools in a four-button row below Photo / Attire, with brush size and recovery nearby. Selected segments use an explicit border and raised surface; in dark mode, active controls are brighter slate while secondary text remains legible. References: 21st.dev’s Ruixen UI Segmented Button Group and shadcn/ui persistent Menubar; code remains original.

Attire fitting uses a larger, uncropped preview. Eight resize targets, a separate rotation dot, and nine warp points use 44px hit areas. Editing guides use dark forest against the white photo in either theme. The print preview stays paper-white. Desktop panes expand vertically to retain the export bar; on phones, the fitting workspace places export after the controls so it cannot obscure the neck or handles.

Erase and Restore are reversible clothing-mask brushes with adjustable size, cursor feedback, keyboard stamping, and one history step per stroke. They preserve the underlying photo. Warp deforms a bounded, nonfolding clothing mesh; output uses the same mesh and mask as the preview. Guide lines, points, and the cursor are never exported.
