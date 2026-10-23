export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 100_000_000;
export const WORKING_EDGE = 3072;
export const PHOTO_ACCEPT = 'image/*,.heic,.heif,.heics,.heifs,.tif,.tiff,.jfif';
export const FORMAT_LABELS = { jpeg: 'JPG', png: 'PNG', webp: 'WebP', heif: 'HEIC / HEIF', avif: 'AVIF', gif: 'GIF', bmp: 'BMP', ico: 'ICO', tiff: 'TIFF' };
const MIME = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heif: 'image/heic', avif: 'image/avif', gif: 'image/gif', bmp: 'image/bmp', ico: 'image/x-icon', tiff: 'image/tiff' };

export function checkDimensions(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) throw new Error('This photo has invalid dimensions. Save a new copy in your Photos app and try again.');
  if (width * height > MAX_IMAGE_PIXELS || Math.max(width, height) > 32768) throw new Error('This photo is too large to open safely on a phone. Resize it below 100 megapixels and 32,768 pixels per side, then try again.');
}
export function fitDimensions(width, height) {
  checkDimensions(width, height);
  const scale = Math.min(1, WORKING_EDGE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// Check the actual bytes: Android providers may omit or mislabel the MIME type,
// and a file named .jpg can still contain HEIC, PNG or another image format.
export function inspectImage(buffer) {
  const b = new Uint8Array(buffer), v = new DataView(buffer);
  const text = (start, end) => String.fromCharCode(...b.subarray(start, end));
  /** @type {keyof typeof FORMAT_LABELS | undefined} */
  let format;
  let width = 0, height = 0, orientation = 1;
  if (b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255) {
    format = 'jpeg';
    let offset = 2;
    while (offset + 4 <= b.length) {
      if (b[offset++] !== 255) break;
      while (b[offset] === 255) offset++;
      const marker = b[offset++];
      if (marker === 218 || marker === 217) break;
      if (marker === 1 || (marker >= 208 && marker <= 215)) continue;
      if (offset + 2 > b.length) break;
      const length = v.getUint16(offset);
      if (length < 2 || offset + length > b.length) break;
      if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker) && length >= 7) {
        height = v.getUint16(offset + 3); width = v.getUint16(offset + 5);
      }
      if (marker === 225 && text(offset + 2, offset + 8) === 'Exif\0\0') {
        const base = offset + 8, end = offset + length;
        if (base + 8 <= end) {
          const little = text(base, base + 2) === 'II';
          const ifd = base + v.getUint32(base + 4, little);
          if (ifd >= base && ifd + 2 <= end) {
            const count = Math.min(v.getUint16(ifd, little), 512);
            for (let i = 0; i < count; i++) {
              const pos = ifd + 2 + i * 12;
              if (pos + 12 > end) break;
              if (v.getUint16(pos, little) === 274 && v.getUint16(pos + 2, little) === 3 && v.getUint32(pos + 4, little) === 1) orientation = v.getUint16(pos + 8, little);
            }
          }
        }
      }
      offset += length;
    }
  } else if (b.length >= 24 && text(1, 4) === 'PNG' && b[0] === 137) {
    format = 'png'; width = v.getUint32(16); height = v.getUint32(20);
  } else if (b.length >= 12 && text(0,4) === 'RIFF' && text(8,12) === 'WEBP') {
    format = 'webp';
  } else if (b.length >= 10 && ['GIF87a','GIF89a'].includes(text(0,6))) {
    format = 'gif'; width = v.getUint16(6,true); height = v.getUint16(8,true);
  } else if (b.length >= 26 && text(0,2) === 'BM') {
    format = 'bmp';
    const dib = v.getUint32(14,true);
    if (dib === 12) { width = v.getUint16(18,true); height = v.getUint16(20,true); }
    else if (dib >= 40) { width = v.getInt32(18,true); height = Math.abs(v.getInt32(22,true)); }
  } else if (b.length >= 6 && v.getUint32(0) === 256 && v.getUint16(4,true) > 0) {
    format = 'ico';
  } else if (b.length >= 8 && (text(0,4) === 'II*\0' || text(0,4) === 'MM\0*')) {
    format = 'tiff';
  } else if (b.length >= 16 && text(4,8) === 'ftyp') {
    const end = Math.min(v.getUint32(0), b.length, 4096), brands = [];
    for (let i = 8; i + 4 <= end; i += 4) if (i !== 12) brands.push(text(i,i+4));
    if (brands.some(x => ['avif','avis'].includes(x))) format = 'avif';
    else if (brands.some(x => ['heic','heix','hevc','hevx','heim','heis','hevm','hevs','mif1','msf1'].includes(x))) format = 'heif';
    if (format === 'avif') {
      const boxes = (start,end,depth = 0) => {
        if (depth > 8) return;
        for (let p = start; p + 8 <= end;) {
          const length = v.getUint32(p), type = text(p+4,p+8);
          if (length < 8 || p + length > end) break;
          if (type === 'ispe' && length >= 20) {
            const w = v.getUint32(p+12), h = v.getUint32(p+16);
            checkDimensions(w,h);
            if (w*h > width*height) { width = w; height = h; }
          } else if (type === 'meta') boxes(p+12,p+length,depth+1);
          else if (type === 'iprp' || type === 'ipco') boxes(p+8,p+length,depth+1);
          p += length;
        }
      };
      boxes(0,b.length);
    }
  }
  if (!format) throw new Error('This file is not a supported photo, or its contents are incomplete. Try JPG, PNG, WebP, HEIC/HEIF, AVIF, GIF, BMP, ICO or TIFF. For RAW, PSD, SVG or documents, export a JPG or PNG first.');
  if (width || height) checkDimensions(width,height);
  return { format, mime: MIME[format], label: FORMAT_LABELS[format], width, height, orientation: orientation >= 1 && orientation <= 8 ? orientation : 1 };
}

// Bound allocations before returning decoded pixels to a phone's UI thread.
// Rotation/mirroring is baked in, so downstream previews cannot rotate twice.
export function preparePixels(data, width, height, orientation = 1) {
  checkDimensions(width,height);
  if (data.length !== width * height * 4) throw new Error('The photo decoder returned incomplete pixels. Try saving a new copy of the photo.');
  const swapped = orientation >= 5 && orientation <= 8;
  const ow = swapped ? height : width, oh = swapped ? width : height;
  const size = fitDimensions(ow,oh);
  if (orientation === 1 && size.width === width && size.height === height) return { ...size, pixels: new Uint8ClampedArray(data) };
  const pixels = new Uint8ClampedArray(size.width * size.height * 4);
  for (let y = 0; y < size.height; y++) for (let x = 0; x < size.width; x++) {
    const dx = Math.min(ow-1,Math.floor((x+.5)*ow/size.width)), dy = Math.min(oh-1,Math.floor((y+.5)*oh/size.height));
    let sx = dx, sy = dy;
    if (orientation === 2) sx = width-1-dx;
    if (orientation === 3) { sx = width-1-dx; sy = height-1-dy; }
    if (orientation === 4) sy = height-1-dy;
    if (orientation === 5) { sx = dy; sy = dx; }
    if (orientation === 6) { sx = dy; sy = height-1-dx; }
    if (orientation === 7) { sx = width-1-dy; sy = height-1-dx; }
    if (orientation === 8) { sx = width-1-dy; sy = dx; }
    const from = (sy*width+sx)*4, to = (y*size.width+x)*4;
    pixels.set(data.subarray(from,from+4),to);
  }
  return { ...size, pixels };
}
