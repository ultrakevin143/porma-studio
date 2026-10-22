import {test} from 'node:test';
import assert from 'node:assert/strict';
import {enhancePixels} from '../src/lighting.mjs';

test('neutral lighting is byte-identical and transparent pixels are untouched',()=>{
  const source=new Uint8ClampedArray([50,35,20,255,180,140,100,180,255,255,255,255,25,15,5,0]);
  assert.deepEqual(enhancePixels(source.slice(),0,0),source);
  assert.deepEqual(Array.from(enhancePixels(source.slice(),100,20).slice(-4)),[25,15,5,0]);
});
test('natural light lifts several complexion/shadow values while protecting black and white',()=>{
  for(const rgb of [[30,20,15],[70,45,30],[120,80,55],[180,130,95],[230,195,165]]){
    const data=enhancePixels(new Uint8ClampedArray([...rgb,213]),65,0);
    assert.ok(data[0]>rgb[0]&&data[1]>rgb[1]&&data[2]>rgb[2]);
    assert.ok(data[0]>data[1]&&data[1]>data[2]);assert.equal(data[3],213);
  }
  assert.deepEqual(Array.from(enhancePixels(new Uint8ClampedArray([0,0,0,255,255,255,255,255]),100,20)),[0,0,0,255,255,255,255,255]);
});
test('warmth shifts temperature reversibly without spatial smoothing or out-of-range values',()=>{
  const warm=enhancePixels(new Uint8ClampedArray([120,100,80,255]),0,20);
  const cool=enhancePixels(new Uint8ClampedArray([120,100,80,255]),0,-20);
  assert.ok(warm[0]>120&&warm[2]<80);assert.ok(cool[0]<120&&cool[2]>80);
  assert.deepEqual(enhancePixels(new Uint8ClampedArray([120,100,80,255]),1000,1000),enhancePixels(new Uint8ClampedArray([120,100,80,255]),100,20));
});
