import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compositionGeometry } from '../src/composition.mjs';

const settings = { zoom: 1.23, x: 6, y: -11, outfitScale: 117, outfitX: -4, outfitY: 28 };
const image = { width: 1122, height: 1402 }, garment = { width: 1254, height: 1254 };
test('switching formats preserves face/garment alignment and scale', () => {
  const square = compositionGeometry(image, settings, 360, 360, garment);
  const passport = compositionGeometry(image, settings, 360, 463, garment);
  for (const layer of ['photo', 'garment']) {
    assert.equal(square[layer].width, passport[layer].width);
    assert.equal(square[layer].height, passport[layer].height);
    assert.equal(square[layer].x, passport[layer].x);
    assert.ok(Math.abs(passport[layer].y - square[layer].y - 51.5) < 1e-8);
  }
  assert.ok(Math.abs((passport.garment.y - passport.photo.y) - (square.garment.y - square.photo.y)) < 1e-8);
});
test('300 PPI export geometry matches the screen preview at any resolution', () => {
  const preview = compositionGeometry(image, settings, 360, 360, garment);
  const print = compositionGeometry(image, settings, 600, 600, garment);
  for (const layer of ['photo', 'garment']) for (const key of ['x', 'y', 'width', 'height']) {
    assert.ok(Math.abs(print[layer][key] / 600 - preview[layer][key] / 360) < 1e-8);
  }
});
test('original clothing and wide uploads use the same framing convention', () => {
  for (const source of [image, { width: 1600, height: 900 }]) {
    const square = compositionGeometry(source, settings, 360, 360);
    const passport = compositionGeometry(source, settings, 360, 463);
    assert.equal(square.garment, undefined);
    assert.equal(square.photo.width, passport.photo.width);
    assert.ok(Math.abs(passport.photo.y - square.photo.y - 51.5) < 1e-8);
  }
});
