import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHistory, historyReducer } from '../src/history.mjs';
import { moveLayer, resizeLayer } from '../src/transform.mjs';

const initial = { zoom: 1, x: 0, y: 0, outfitX: 0, outfitY: 26, outfitScale: 112, outfitRotation: 0 };
test('a continuous gesture is a single undo step, with redo and immutable snapshots', () => {
  let state = historyReducer(createHistory(initial), { type: 'begin' });
  for (let i = 1; i <= 100; i++) state = historyReducer(state, { type: 'set', value: { ...state.present, outfitX: i / 10 }, time: i * 20 });
  state = historyReducer(state, { type: 'end' });
  assert.equal(state.past.length, 1);
  const finished = state.present;
  state = historyReducer(state, { type: 'undo' });
  assert.deepEqual(state.present, initial);
  state = historyReducer(state, { type: 'redo' });
  assert.deepEqual(state.present, finished);
  assert.equal(initial.outfitX, 0);
});
test('cancel restores all resize values and retains existing redo; new edits discard redo', () => {
  let state = historyReducer(createHistory(initial), { type: 'set', value: { ...initial, x: 5 }, time: 1 });
  state = historyReducer(state, { type: 'undo' });
  state = historyReducer(state, { type: 'begin' });
  state = historyReducer(state, { type: 'set', value: { ...initial, outfitY: 10, outfitScale: 152 }, time: 2 });
  state = historyReducer(state, { type: 'cancel' });
  assert.deepEqual(state.present, initial);
  assert.equal(state.future.length, 1);
  state = historyReducer(state, { type: 'set', value: { ...initial, zoom: .8 }, time: 3 });
  assert.equal(state.future.length, 0);
  state = historyReducer(state, { type: 'reset', value: initial });
  assert.equal(state.past.length, 0);
  assert.equal(state.future.length, 0);
});
test('rapid slider changes merge; distinct adjustments remain undoable and history is bounded', () => {
  let state = createHistory(initial);
  for (let i = 1; i < 10; i++) state = historyReducer(state, { type: 'set', value: { ...state.present, outfitRotation: i }, time: i * 50 });
  assert.equal(state.past.length, 1);
  state = historyReducer(state, { type: 'set', value: { ...state.present, x: 10 }, time: 500 });
  assert.equal(state.past.length, 2);
  for (let i = 0; i < 80; i++) state = historyReducer(state, { type: 'set', value: { ...state.present, x: i }, time: 2000 + i * 1000 });
  assert.equal(state.past.length, 50);
});
test('photo and attire movement are independent and constrained', () => {
  assert.deepEqual(moveLayer('photo', initial, 200, -200), { x: 40, y: -40 });
  assert.deepEqual(moveLayer('attire', initial, -200, 200), { outfitX: -30, outfitY: 70 });
  assert.deepEqual(Object.keys(resizeLayer('photo', initial, .2)), ['zoom']);
  assert.equal(resizeLayer('photo', initial, .2).zoom, .5);
  assert.equal(resizeLayer('attire', initial, 10).outfitScale, 170);
});
test('uniform attire resizing preserves the collar anchor when within bounds', () => {
  const resized = resizeLayer('attire', initial, 1.15);
  assert.ok(Math.abs(initial.outfitY + initial.outfitScale * .4 - resized.outfitY - resized.outfitScale * .4) < 1e-8);
});
