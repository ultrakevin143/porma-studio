const STEPS = [
  {
    title: 'Start with your photo',
    description: 'Upload a clear photo with your head and shoulders visible. Open Framing to adjust the crop, or turn Pan on to drag the photo. Open Skin tone & lighting to adjust brightness.',
    tip: 'Just exploring? You can try the tools on the sample first.',
    next: 'Next: Attire',
  },
  {
    title: 'Fit an outfit, if you need one',
    description: 'Choose a template, then use Transform to move or resize it. Warp lets you drag dots to adjust the collar and shoulders. Erase cleans up overlaps; Restore brings clothing back.',
    tip: 'Your own clothing works too. Leave Keep original selected to skip this step.',
    next: 'Next: Copies',
  },
  {
    title: 'Choose how many pcs',
    description: 'Set the quantity for each size in Copies. You can mix sizes, like 6 pcs of 1 × 1 and 4 pcs of 2 × 2. Set a size to 0 if you don’t need it.',
    tip: 'Want a name below the photo? Turn on Include a name on each photo.',
    next: 'Next: Paper',
  },
  {
    title: 'Choose paper, then download',
    description: 'In Paper & spacing, choose your paper, margin and photo spacing. Check the print sheet, then download the PDF. Print at Actual size / 100% to keep the sizes correct.',
    tip: 'Choose the same paper size in your printer settings and turn off Fit to page.',
    next: 'Done',
  },
] as const;

export function QuickGuide({ step, onStep, onDismiss }: {
  step: number;
  onStep: (step: number) => void;
  onDismiss: () => void;
}) {
  const current = STEPS[step];
  return <section className="quick-guide" aria-label="Quick guide">
    <div className="guide-progress"><span>Step {step + 1} of {STEPS.length}</span><button className="text-button" onClick={onDismiss}>Skip guide</button></div>
    <h2 tabIndex={-1}>{current.title}</h2>
    <p>{current.description}</p>
    <p className="guide-tip">{current.tip}</p>
    <div className="guide-actions">
      {step > 0 && <button className="button secondary" onClick={() => onStep(step - 1)}>Back</button>}
      <button className="button primary" onClick={() => step === STEPS.length - 1 ? onDismiss() : onStep(step + 1)}>{current.next}</button>
    </div>
  </section>;
}
