// Tonal correction only: no skin classification, spatial blur or face geometry.
// Neutral settings are an exact identity; fully transparent pixels stay intact.
export function enhancePixels(data, naturalLight = 0, warmth = 0) {
  const strength = Math.max(0,Math.min(100,naturalLight))/100;
  const temperature = Math.max(-20,Math.min(20,warmth))/20;
  if (!strength && !temperature) return data;
  for (let i=0;i<data.length;i+=4) {
    if (!data[i+3]) continue;
    let r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255;
    const l=.2126*r+.7152*g+.0722*b;
    const lift=strength*.36*Math.pow(l,.6)*(1-l)*(1-l);
    const mix=l<.999 ? lift/(1-l) : 0;
    r+=(1-r)*mix;g+=(1-g)*mix;b+=(1-b)*mix;
    // Protect whites and black points while shifting midtone temperature.
    const tint=temperature*.035*4*l*(1-l);
    r+=tint;g+=tint*.12;b-=tint;
    data[i]=Math.round(Math.max(0,Math.min(1,r))*255);
    data[i+1]=Math.round(Math.max(0,Math.min(1,g))*255);
    data[i+2]=Math.round(Math.max(0,Math.min(1,b))*255);
  }
  return data;
}
