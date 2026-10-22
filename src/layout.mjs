// All placement calculations use millimetres; export and preview share this result.
export const PAPERS = {
  a4: { name: 'A4', width: 210, height: 297, label: '210 × 297 mm' },
  letter: { name: 'Short bond', width: 215.9, height: 279.4, label: '8.5 × 11 in' },
  long: { name: 'Long bond', width: 215.9, height: 330.2, label: '8.5 × 13 in' },
  photo: { name: '4 × 6 photo', width: 101.6, height: 152.4, label: '4 × 6 in' },
};
export const PHOTO_SIZES = [
  { id: 'one', name: '1 × 1', width: 25.4, height: 25.4 },
  { id: 'two', name: '2 × 2', width: 50.8, height: 50.8 },
  { id: 'passport', name: 'Passport-style', width: 35, height: 45 },
];
export function clampCount(value) { return Math.min(99, Math.max(0, Math.floor(Number(value) || 0))); }

export function packPhotos(quantities, paper, margin = 5, gap = 0) {
  const usableW = paper.width - 2 * margin;
  const usableH = paper.height - 2 * margin;
  const items = PHOTO_SIZES.flatMap(size => Array.from({ length: clampCount(quantities[size.id]) }, () => ({ ...size })))
    .sort((a,b) => b.height - a.height || b.width - a.width);
  if (!items.length) return [];
  const pages = [];
  for (const item of items) {
    if (item.width > usableW + .001 || item.height > usableH + .001) throw new Error('This paper is too small for the selected photos and margin. Choose a larger paper or reduce the outer margin.');
    let placed = false;
    for (const page of pages) {
      // Shelf packing fills remaining row space without ever resizing an image.
      let row = page.rows.find(r => item.height <= r.height + .001 && r.used + gap + item.width <= usableW + .001);
      if (row) {
        const x = row.used + gap;
        page.photos.push({ ...item, x: margin + x, y: margin + row.y });
        row.used = x + item.width; placed = true; break;
      }
      const y = page.rows.reduce((sum, r) => sum + r.height + gap, 0);
      if (y + item.height <= usableH + .001) {
        row = { y, height: item.height, used: item.width };
        page.rows.push(row); page.photos.push({ ...item, x: margin, y: margin + y }); placed = true; break;
      }
    }
    if (!placed) pages.push({ rows: [{ y: 0, height: item.height, used: item.width }], photos: [{ ...item, x: margin, y: margin }] });
  }
  return pages.map(p => p.photos);
}
