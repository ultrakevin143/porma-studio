export const SAMPLE_CREDIT = 'Avril Lavigne (2013), photo (c) Glenn Francis, www.PacificProDigital.com. Crop: Tym2412. Source: https://commons.wikimedia.org/wiki/File:Avril_Lavigne_2013_(cropped).jpg . License: https://creativecommons.org/licenses/by-sa/4.0/ . This edited sample (crop, lighting and/or clothing changes) is shared under CC BY-SA 4.0.';
// Keep attribution with standalone sample PNGs without marking uploaded portraits.
export async function creditSamplePng(blob: Blob, credit = SAMPLE_CREDIT) {
  const input = new Uint8Array(await blob.arrayBuffer());
  const text = new TextEncoder().encode('Description\0' + credit);
  const chunk = new Uint8Array(text.length + 12), view = new DataView(chunk.buffer);
  view.setUint32(0, text.length); chunk.set([116, 69, 88, 116], 4); chunk.set(text, 8);
  let crc = 0xffffffff;
  for (const byte of chunk.subarray(4, -4)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  view.setUint32(chunk.length - 4, (crc ^ 0xffffffff) >>> 0);
  return new Blob([input.subarray(0, -12), chunk, input.subarray(-12)], { type: 'image/png' });
}
