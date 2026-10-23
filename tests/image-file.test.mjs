import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectImage, fitDimensions, preparePixels, checkDimensions } from '../src/image-file.mjs';

test('photo signatures override missing or incorrect file labels, including HEIF compatible brands', () => {
  const png = new Uint8Array(24); png.set([137,80,78,71]); new DataView(png.buffer).setUint32(16,1200); new DataView(png.buffer).setUint32(20,800);
  assert.equal(inspectImage(png.buffer).format,'png');
  for (const brand of ['heic','heix','mif1','avif']) {
    const b = new Uint8Array(24); new DataView(b.buffer).setUint32(0,24); b.set(Buffer.from('ftyp'),4); b.set(Buffer.from('mif1'),8); b.set(Buffer.from(brand),16);
    assert.equal(inspectImage(b.buffer).format,brand === 'avif' ? 'avif' : 'heif');
  }
  assert.throws(() => inspectImage(new TextEncoder().encode('<svg></svg>').buffer),/export a JPG or PNG/);
  assert.throws(() => inspectImage(new ArrayBuffer(0)),/incomplete/);
});

test('camera dimensions are bounded before canvas allocation without upscaling small photos', () => {
  assert.deepEqual(fitDimensions(8000,6000),{ width:3072,height:2304 });
  assert.deepEqual(fitDimensions(300,600),{ width:300,height:600 });
  assert.throws(() => checkDimensions(20000,20000),/too large/);
  assert.throws(() => checkDimensions(0,40),/invalid dimensions/);
});

test('real JPEG EXIF and AVIF property boxes expose dimensions before decoding', () => {
  const inspect = name => { const bytes = readFileSync(new URL(`./fixtures/uploads/${name}`,import.meta.url)); return inspectImage(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)); };
  const jpeg = inspect('rotated.jpg');
  assert.deepEqual([jpeg.width,jpeg.height,jpeg.orientation],[320,480,6]);
  const avif = inspect('portrait.avif');
  assert.deepEqual([avif.format,avif.width,avif.height],['avif',320,480]);
});

test('all eight EXIF transforms preserve actual pixel locations and alpha', () => {
  const data = new Uint8Array([1,0,0,255,2,0,0,128,3,0,0,255,4,0,0,255,5,0,0,255,6,0,0,0]);
  const expected = [[1,2,3,4,5,6],[2,1,4,3,6,5],[6,5,4,3,2,1],[5,6,3,4,1,2],[1,3,5,2,4,6],[5,3,1,6,4,2],[6,4,2,5,3,1],[2,4,6,1,3,5]];
  for (let o = 1; o <= 8; o++) {
    const result = preparePixels(data,2,3,o);
    assert.deepEqual([...result.pixels].filter((_,i)=>i%4===0),expected[o-1]);
    assert.equal(result.width,o >= 5 ? 3 : 2); assert.equal(result.height,o >= 5 ? 2 : 3);
    assert.equal(result.pixels[expected[o-1].indexOf(2)*4+3],128); assert.equal(result.pixels[expected[o-1].indexOf(6)*4+3],0);
  }
  assert.throws(() => preparePixels(new Uint8Array(2),2,3),/incomplete pixels/);
});
