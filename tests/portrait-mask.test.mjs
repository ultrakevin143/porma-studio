import test from 'node:test';
import assert from 'node:assert/strict';
import { personAlpha } from '../src/portrait-mask.mjs';

test('person mask clears confident background and retains confident hair, skin and clothing',()=>{
  assert.deepEqual([1, .999, .95, .9].map(personAlpha),[0,0,0,0]);
  assert.deepEqual([0,.001,.05,.1].map(personAlpha),[255,255,255,255]);
  assert.equal(personAlpha(.5),128);
});
test('uncertain silhouette stays smoothly blended and out-of-range predictions cannot wrap',()=>{
  const alpha=Array.from({length:1201},(_,i)=>personAlpha(i/1000-.1));
  assert.ok(alpha.every((v,i)=>v>=0&&v<=255&&(i===0||v<=alpha[i-1])));
  assert.equal(personAlpha(-.05),255);assert.equal(personAlpha(1.05),0);
  assert.equal(personAlpha(NaN),0);
  assert.ok(personAlpha(.3)>personAlpha(.5)&&personAlpha(.5)>personAlpha(.7));
});
