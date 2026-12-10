import { deflateSync, inflateSync } from "node:zlib";

/**
 * Just enough PNG for verify: decode a browser screenshot to RGBA pixels, scale and join them into a
 * filmstrip, encode the result, and measure regions of it (how many colors, how much contrast). No image
 * dependency: screenshots are 8-bit, non-interlaced, and that is all this reads.
 */

export interface Image {
  width: number;
  height: number;
  /** RGBA, 8 bits per channel, row by row. */
  data: Uint8Array;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const SIGNATURE = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };

export function decodePng(bytes: Uint8Array): Image {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (!SIGNATURE.every((b, i) => buf[i] === b)) throw new Error("not a PNG");
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat: Buffer[] = [];
  for (let at = 8; at < buf.length; ) {
    const length = buf.readUInt32BE(at);
    const type = buf.toString("latin1", at + 4, at + 8);
    const body = buf.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      colorType = body[9];
      if (body[8] !== 8 || !(colorType in CHANNELS) || body[12] !== 0) throw new Error(`unsupported PNG: depth ${body[8]}, color type ${colorType}, interlace ${body[12]}`);
    } else if (type === "IDAT") idat.push(body);
    else if (type === "IEND") break;
    at += 12 + length;
  }
  const channels = CHANNELS[colorType];
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const rows = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? rows[out + x - channels] : 0;
      const b = y > 0 ? rows[out - stride + x] : 0;
      const c = x >= channels && y > 0 ? rows[out - stride + x - channels] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      rows[out + x] = v & 255;
    }
  }
  const data = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < width * height; i++, j += channels) {
    const gray = channels < 3;
    data[i * 4] = rows[j];
    data[i * 4 + 1] = gray ? rows[j] : rows[j + 1];
    data[i * 4 + 2] = gray ? rows[j] : rows[j + 2];
    data[i * 4 + 3] = channels === 4 ? rows[j + 3] : channels === 2 ? rows[j + 1] : 255;
  }
  return { width, height, data };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, body: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, "latin1");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, crc]);
}

export function encodePng(image: Image): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(image.width, 0);
  header.writeUInt32BE(image.height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const stride = image.width * 4;
  const raw = Buffer.alloc((stride + 1) * image.height);
  for (let y = 0; y < image.height; y++) raw.set(image.data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  return Buffer.concat([Buffer.from(SIGNATURE), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", new Uint8Array())]);
}

/** Scaled down to `width` (never up) by averaging the source pixels under each target pixel. */
export function scaleToWidth(image: Image, width: number): Image {
  if (image.width <= width) return image;
  const ratio = image.width / width;
  const height = Math.max(1, Math.round(image.height / ratio));
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const y0 = Math.floor(y * ratio);
    const y1 = Math.min(image.height, Math.max(y0 + 1, Math.floor((y + 1) * ratio)));
    for (let x = 0; x < width; x++) {
      const x0 = Math.floor(x * ratio);
      const x1 = Math.min(image.width, Math.max(x0 + 1, Math.floor((x + 1) * ratio)));
      const sum = [0, 0, 0, 0];
      for (let sy = y0; sy < y1; sy++) for (let sx = x0; sx < x1; sx++) for (let c = 0; c < 4; c++) sum[c] += image.data[(sy * image.width + sx) * 4 + c];
      const n = (y1 - y0) * (x1 - x0);
      for (let c = 0; c < 4; c++) data[(y * width + x) * 4 + c] = Math.round(sum[c] / n);
    }
  }
  return { width, height, data };
}

/** Rows of tiles joined left to right, top to bottom, with a gap between them on a light grey ground. */
export function joinTiles(rows: Image[][], gap = 8): Image {
  const width = Math.max(1, ...rows.map((row) => row.reduce((w, tile) => w + tile.width + gap, gap)));
  const heights = rows.map((row) => Math.max(0, ...row.map((tile) => tile.height)));
  const height = Math.max(1, heights.reduce((h, rowHeight) => h + rowHeight + gap, gap));
  const data = new Uint8Array(width * height * 4).fill(229);
  let top = gap;
  rows.forEach((row, r) => {
    let left = gap;
    for (const tile of row) {
      for (let y = 0; y < tile.height; y++) data.set(tile.data.subarray(y * tile.width * 4, (y + 1) * tile.width * 4), ((top + y) * width + left) * 4);
      left += tile.width + gap;
    }
    top += heights[r] + gap;
  });
  return { width, height, data };
}

/** Pixels of a rectangle (clamped to the image), as [r, g, b] in 0–255. */
export function pixelsIn(image: Image, rect: Rect): [number, number, number][] {
  const x0 = Math.max(0, Math.floor(rect.x));
  const y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(image.width, Math.ceil(rect.x + rect.width));
  const y1 = Math.min(image.height, Math.ceil(rect.y + rect.height));
  const out: [number, number, number][] = [];
  // Large areas are sampled on a grid: a few tens of thousands of pixels describe them well enough.
  const step = Math.max(1, Math.floor(Math.sqrt(((x1 - x0) * (y1 - y0)) / 40_000)));
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = (y * image.width + x) * 4;
      out.push([image.data[i], image.data[i + 1], image.data[i + 2]]);
    }
  }
  return out;
}

/** WCAG 2 relative luminance of an sRGB color in 0–255. */
export function luminance([r, g, b]: readonly number[]): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export const contrastRatio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * Whether pixels show nothing: one flat color or near enough (the runtime's ±0.5/255 dither and JPEG-like
 * noise aside). Counted on colors quantized to 5 bits a channel and on the spread of luminance.
 */
export function isBlank(pixels: [number, number, number][]): boolean {
  if (!pixels.length) return true;
  const colors = new Set<number>();
  let sum = 0;
  let sumSq = 0;
  for (const p of pixels) {
    colors.add(((p[0] >> 3) << 10) | ((p[1] >> 3) << 5) | (p[2] >> 3));
    const l = 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
    sum += l;
    sumSq += l * l;
  }
  const mean = sum / pixels.length;
  const spread = Math.sqrt(Math.max(0, sumSq / pixels.length - mean * mean));
  return colors.size <= 3 && spread < 1.5;
}

/**
 * Contrast of text of color `fg` (sRGB 0–255, alpha 0–1) drawn over each background pixel, at the 5th
 * percentile: text over an effect has to read where the effect is worst for it, but a few stray pixels
 * (an edge, a dither grain) should not decide it.
 */
export function textContrast(fg: readonly [number, number, number, number], background: [number, number, number][]): number | null {
  if (!background.length) return null;
  const [r, g, b, a] = fg;
  const ratios = background
    .map((p) => contrastRatio(luminance([r * a + p[0] * (1 - a), g * a + p[1] * (1 - a), b * a + p[2] * (1 - a)]), luminance(p)))
    .sort((x, y) => x - y);
  return ratios[Math.floor((ratios.length - 1) * 0.05)];
}
