import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWarp, garmentPoint, garmentUV, moveWarpPoint, validWarp, warpActive, warpControl, warpUV } from '../src/warp.mjs';
import { moveLayer, stretchOutfit } from '../src/transform.mjs';
const g={x:-18,y:78,width:336,height:336},frame={left:22,top:150,width:256,height:128};
test('neutral mesh is identity and each control maps to the visible editor grid',()=>{
  const warp=createWarp(frame,g,11);
  assert.equal(warpActive(warp),false);
  for(let i=0;i<9;i++){
    const p=warpControl(warp,i,g,11);
    assert.ok(Math.abs(p.x-(frame.left+i%3*frame.width/2))<1e-7);
    assert.ok(Math.abs(p.y-(frame.top+Math.floor(i/3)*frame.height/2))<1e-7);
  }
  const p=warpUV(.42,.63,warp);assert.ok(Math.abs(p.u-.42)+Math.abs(p.v-.63)<1e-9);
});
test('warp dot follows its drag and inverse mapping keeps eraser attached after rotation',()=>{
  const original=createWarp(frame,g,-8), start=warpControl(original,1,g,-8);
  const warp=moveWarpPoint(original,1,14,9,g,-8),point=warpControl(warp,1,g,-8);
  assert.ok(Math.abs(point.x-start.x-14)<1e-5);assert.ok(Math.abs(point.y-start.y-9)<1e-5);
  assert.equal(warpActive(original),false);assert.equal(warpActive(warp),true);
  for(const [u,v] of [[.3,.4],[.5,.6],[.8,.8]]){
    const p=warpUV(u,v,warp),screen=garmentPoint(p.u,p.v,g,-8),inverse=garmentUV(screen.x,screen.y,g,-8,warp);
    assert.ok(Math.abs(inverse.u-u)+Math.abs(inverse.v-v)<.0001);
  }
});
test('extreme repeated point movement is bounded, immutable, and cannot fold the sampled mesh',()=>{
  let warp=createWarp(frame,g,0);const original=JSON.stringify(warp);
  for(let k=0;k<36;k++)warp=moveWarpPoint(warp,k%9,Math.sin(k)*1000,Math.cos(k)*1000,g,0);
  assert.equal(validWarp(warp.offsets),true);
  assert.ok(warp.offsets.every(p=>Math.abs(p.x)<=.220001&&Math.abs(p.y)<=.220001));
  assert.equal(JSON.stringify(createWarp(frame,g,0)),original);
});
test('edge stretching isolates width/height and pointer centering does not trap keyboard arrows',()=>{
  const s={outfitScale:112,outfitAspect:1,outfitY:26,outfitX:0,x:0,y:0};
  const horizontal=stretchOutfit(s,'horizontal',1.2);
  assert.ok(Math.abs(horizontal.outfitScale*horizontal.outfitAspect-112)<1e-8);
  const vertical=stretchOutfit(s,'vertical',1.2);
  assert.ok(Math.abs(vertical.outfitY+112*vertical.outfitAspect*.4-(26+112*.4))<1e-8);
  assert.equal(moveLayer('attire',s,1,0,true).outfitX,0);
  assert.equal(moveLayer('attire',s,1,0).outfitX,1);
});
