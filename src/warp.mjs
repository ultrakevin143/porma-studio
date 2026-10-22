const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);
export function garmentPoint(u, v, g, angle) {
  const a = angle * Math.PI / 180, x = (u - .5) * g.width, y = (v - .4) * g.height;
  return { x: g.x + g.width / 2 + x * Math.cos(a) - y * Math.sin(a),
    y: g.y + g.height * .4 + x * Math.sin(a) + y * Math.cos(a) };
}
function localVector(x, y, g, angle) {
  const a = angle * Math.PI / 180;
  return { x: (x * Math.cos(a) + y * Math.sin(a)) / g.width,
    y: (-x * Math.sin(a) + y * Math.cos(a)) / g.height };
}
function basisCoords(x, y, warp) {
  const [a, b] = warp.axisX, [c, d] = warp.axisY, det = a * d - b * c;
  return { x: (d * x - c * y) / det, y: (-b * x + a * y) / det };
}
export function createWarp(frame, g, angle) {
  const p = garmentPoint(.5, .4, g, angle);
  const o = localVector(frame.left - p.x, frame.top - p.y, g, angle);
  const x = localVector(frame.width, 0, g, angle), y = localVector(0, frame.height, g, angle);
  return { origin: [o.x + .5, o.y + .4], axisX: [x.x, x.y], axisY: [y.x, y.y],
    offsets: Array.from({ length: 9 }, () => ({ x: 0, y: 0 })) };
}
export function warpActive(warp) { return !!warp?.offsets.some(p => Math.abs(p.x) + Math.abs(p.y) > 1e-8); }
export function warpUV(u, v, warp) {
  const p = basisCoords(u - warp.origin[0], v - warp.origin[1], warp);
  const x = clamp(p.x, 0, 1) * 2, y = clamp(p.y, 0, 1) * 2;
  const col = Math.min(1, Math.floor(x)), row = Math.min(1, Math.floor(y));
  const tx = smooth(x - col), ty = smooth(y - row);
  const weights = [(1-tx)*(1-ty), tx*(1-ty), (1-tx)*ty, tx*ty];
  const indices = [row*3+col, row*3+col+1, (row+1)*3+col, (row+1)*3+col+1];
  let dx = 0, dy = 0;
  indices.forEach((index, i) => { dx += warp.offsets[index].x * weights[i]; dy += warp.offsets[index].y * weights[i]; });
  return { u: u + warp.axisX[0] * dx + warp.axisY[0] * dy,
    v: v + warp.axisX[1] * dx + warp.axisY[1] * dy };
}
export function garmentUV(x,y,g,angle,warp) {
  const pivot = garmentPoint(.5,.4,g,angle), local = localVector(x-pivot.x,y-pivot.y,g,angle);
  const target = { u: local.x+.5, v:local.y+.4 };
  if (!warpActive(warp)) return target;
  let u = target.u, v = target.v;
  for (let i = 0; i < 12; i++) {
    const p = warpUV(u,v,warp), ex = p.u-target.u, ey = p.v-target.v;
    if (Math.abs(ex)+Math.abs(ey)<1e-7) break;
    const e = .0001, px = warpUV(u+e,v,warp), py = warpUV(u,v+e,warp);
    const a = (px.u-p.u)/e, b = (px.v-p.v)/e, c = (py.u-p.u)/e, d = (py.v-p.v)/e, det = a*d-b*c;
    if (Math.abs(det)<1e-8) break;
    u -= clamp((d*ex-c*ey)/det,-.2,.2); v -= clamp((-b*ex+a*ey)/det,-.2,.2);
  }
  return { u, v };
}
export function warpControl(warp, index, g, angle) {
  const x = index % 3 / 2 + warp.offsets[index].x, y = Math.floor(index / 3) / 2 + warp.offsets[index].y;
  return garmentPoint(warp.origin[0] + warp.axisX[0]*x + warp.axisY[0]*y,
    warp.origin[1] + warp.axisX[1]*x + warp.axisY[1]*y, g, angle);
}
export function validWarp(offsets) {
  const p = offsets.map((v,i) => ({ x: i%3/2 + v.x, y: Math.floor(i/3)/2 + v.y }));
  const area = (a,b,c) => (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
    const a = row*3+col, b = a+1, c = a+3, d = a+4;
    if (area(p[a],p[b],p[d]) < .015 || area(p[a],p[d],p[c]) < .015) return false;
  }
  // The smooth interpolation must also stay upright between the control dots.
  const canonical = { origin:[0,0],axisX:[1,0],axisY:[0,1],offsets };
  const samples = [];
  for (let y=0;y<=12;y++) for(let x=0;x<=12;x++) { const p=warpUV(x/12,y/12,canonical);samples.push({x:p.u,y:p.v}); }
  for(let y=0;y<12;y++)for(let x=0;x<12;x++){
    const a=y*13+x,b=a+1,c=a+13,d=c+1;
    if(area(samples[a],samples[b],samples[d])<.0001||area(samples[a],samples[d],samples[c])<.0001)return false;
  }
  return true;
}
export function moveWarpPoint(warp, index, dx, dy, g, angle) {
  const local = localVector(dx, dy, g, angle), delta = basisCoords(local.x, local.y, warp);
  const old = warp.offsets[index];
  const target = { x: clamp(old.x + delta.x, -.22, .22), y: clamp(old.y + delta.y, -.22, .22) };
  const at = fraction => warp.offsets.map((v,i) => i === index ? { x: old.x + (target.x-old.x)*fraction, y: old.y + (target.y-old.y)*fraction } : { ...v });
  let offsets = at(1);
  if (!validWarp(offsets)) {
    let low = 0, high = 1;
    for (let i = 0; i < 12; i++) { const mid = (low+high)/2; if (validWarp(at(mid))) low = mid; else high = mid; }
    offsets = at(low);
  }
  return { ...warp, offsets };
}

// Piecewise affine texture rendering is shared by the live canvas, worker and
// exports. The original face is drawn separately and never enters this mesh.
export function drawWarpedGarment(ctx, image, g, warp) {
  const steps = g.width > 500 ? 16 : 8, vertices = [];
  // Tessellate in the same coordinates as the nine controls. A uniform image
  // grid misses their positions and can under-move the fabric beneath a dot.
  const bounds = [[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>basisCoords(u-warp.origin[0],v-warp.origin[1],warp));
  const samples = axis => {
    const min=Math.min(...bounds.map(p=>p[axis])),max=Math.max(...bounds.map(p=>p[axis]));
    const values=Array.from({length:steps+1},(_,i)=>min+(max-min)*i/steps),used=new Set();
    // Snap nearby tessellation lines to controls instead of adding more lines
    // on every axis. This keeps interactive paint cost at its previous bound.
    for(const value of [0,.5,1].filter(value=>value>min&&value<max)){
      let nearest=-1;
      for(let i=1;i<steps;i++)if(!used.has(i)&&(nearest<0||Math.abs(values[i]-value)<Math.abs(values[nearest]-value)))nearest=i;
      if(nearest>=0){values[nearest]=value;used.add(nearest);}
    }
    return values.sort((a,b)=>a-b).filter((value,i,list)=>!i||value-list[i-1]>1e-9);
  };
  const columns=samples('x'),rows=samples('y');
  for (const y of rows) for (const x of columns) {
    const u=warp.origin[0]+warp.axisX[0]*x+warp.axisY[0]*y;
    const v=warp.origin[1]+warp.axisX[1]*x+warp.axisY[1]*y, p=warpUV(u,v,warp);
    vertices.push({ sx: u * image.width, sy: v * image.height, x: (p.u-.5)*g.width, y: (p.v-.4)*g.height });
  }
  const triangle = (p,q,r) => {
    const det = p.sx*(q.sy-r.sy) + q.sx*(r.sy-p.sy) + r.sx*(p.sy-q.sy);
    const a = (p.x*(q.sy-r.sy) + q.x*(r.sy-p.sy) + r.x*(p.sy-q.sy))/det;
    const c = (p.x*(r.sx-q.sx) + q.x*(p.sx-r.sx) + r.x*(q.sx-p.sx))/det;
    const e = p.x - a*p.sx - c*p.sy;
    const b = (p.y*(q.sy-r.sy) + q.y*(r.sy-p.sy) + r.y*(p.sy-q.sy))/det;
    const d = (p.y*(r.sx-q.sx) + q.y*(p.sx-r.sx) + r.y*(q.sx-p.sx))/det;
    const f = p.y - b*p.sx - d*p.sy;
    ctx.save(); ctx.beginPath();
    // Offset the edges, rather than just pushing vertices from the centroid.
    // Subpixel gaps otherwise expose the original shirt along mesh diagonals.
    const points = [p,q,r], normals = points.map((v,i) => {
      const next = points[(i+1)%3], dx = next.x-v.x, dy = next.y-v.y, length = Math.hypot(dx,dy)||1;
      return {x:dy/length,y:-dx/length};
    });
    points.forEach((v,i) => {
      const a = normals[(i+2)%3], b = normals[i], distance = .9/Math.max(.1,1+a.x*b.x+a.y*b.y);
      const x = v.x+(a.x+b.x)*distance, y = v.y+(a.y+b.y)*distance;
      if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y); });
    ctx.closePath(); ctx.clip(); ctx.transform(a,b,c,d,e,f);
    const pad = Math.max(4,image.width/g.width*4,image.height/g.height*4);
    const sx = Math.max(0,Math.min(p.sx,q.sx,r.sx)-pad), sy = Math.max(0,Math.min(p.sy,q.sy,r.sy)-pad);
    const sw = Math.min(image.width,Math.max(p.sx,q.sx,r.sx)+pad)-sx, sh = Math.min(image.height,Math.max(p.sy,q.sy,r.sy)+pad)-sy;
    if (sw>0&&sh>0) ctx.drawImage(image,sx,sy,sw,sh,sx,sy,sw,sh);
    ctx.restore();
  };
  for (let y = 0; y < rows.length-1; y++) for (let x = 0; x < columns.length-1; x++) {
    const a = y*columns.length+x, b = a+1, c = a+columns.length, d = c+1;
    triangle(vertices[a],vertices[b],vertices[d]); triangle(vertices[a],vertices[d],vertices[c]);
  }
}
