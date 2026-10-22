import test from 'node:test';
import assert from 'node:assert/strict';
import { PAPERS, PHOTO_SIZES, packPhotos, clampCount } from '../src/layout.mjs';

test('mixed quantities retain exact physical sizes and all copies without overlap', () => {
  const counts = { one: 31, two: 19, passport: 13 };
  for (const paper of Object.values(PAPERS)) for (const gap of [0, 2]) {
    const pages = packPhotos(counts, paper, 5, gap);
    assert.equal(pages.flat().length, 63);
    for (const size of PHOTO_SIZES) assert.equal(pages.flat().filter(p => p.id === size.id).length, counts[size.id]);
    for (const page of pages) for (let i = 0; i < page.length; i++) {
      const a = page[i];
      assert.ok(a.x >= 5 && a.y >= 5);
      assert.ok(a.x + a.width <= paper.width - 5 + .001);
      assert.ok(a.y + a.height <= paper.height - 5 + .001);
      const original = PHOTO_SIZES.find(s => s.id === a.id);
      assert.equal(a.width, original.width); assert.equal(a.height, original.height);
      for (const b of page.slice(i + 1)) assert.ok(a.x + a.width <= b.x + .001 || b.x + b.width <= a.x + .001 || a.y + a.height <= b.y + .001 || b.y + b.height <= a.y + .001);
    }
  }
});
test('empty counts, limits, and paper too small produce explicit outcomes', () => {
  assert.deepEqual(packPhotos({ one: 0, two: 0, passport: 0 }, PAPERS.a4), []);
  assert.equal(clampCount(-4), 0); assert.equal(clampCount(1000), 99); assert.equal(clampCount('oops'), 0); assert.equal(clampCount(3.8), 3);
  assert.throws(() => packPhotos({ two: 1 }, { width: 40, height: 40 }), /too small/);
});
