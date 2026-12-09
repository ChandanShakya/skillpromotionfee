import { deflateSync } from "node:zlib";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

export function iconPng(size: number) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const cx = size / 2, cy = size * 0.42, r = size * 0.27;
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    for (let x = 0; x < size; x++) {
      let [R, G, B] = [17, 17, 17]; // black bg
      const d = Math.hypot(x - cx, y - cy);
      if (d < r) [R, G, B] = [245, 179, 1]; // gold coin
      // checkmark: two thick segments
      const seg = (x1: number, y1: number, x2: number, y2: number) => {
        const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
        return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1)));
      };
      const w = size * 0.045;
      if (seg(cx - r * 0.45, cy, cx - r * 0.12, cy + r * 0.38) < w ||
          seg(cx - r * 0.12, cy + r * 0.38, cx + r * 0.5, cy - r * 0.42) < w) [R, G, B] = [17, 17, 17];
      if (y > size * 0.78 && y < size * 0.83 && x > size * 0.3 && x < size * 0.7) [R, G, B] = [255, 255, 255];
      if (y > size * 0.87 && y < size * 0.91 && x > size * 0.4 && x < size * 0.6) [R, G, B] = [245, 179, 1];
      const i = row + 1 + x * 4;
      raw[i] = R; raw[i + 1] = G; raw[i + 2] = B; raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
