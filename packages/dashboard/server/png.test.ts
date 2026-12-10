import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { contrastRatio, decodePng, encodePng, type Image, isBlank, joinTiles, luminance, pixelsIn, scaleToWidth, textContrast } from "./png.js";

const solid = (width: number, height: number, rgba: number[]): Image => ({ width, height, data: Uint8Array.from({ length: width * height * 4 }, (_, i) => rgba[i % 4]) });

/** A PNG whose rows use each filter type in turn, as a browser's encoder may, built by hand. */
function filteredPng(image: Image, channels: 3 | 4): Buffer {
  const encoded = encodePng(image);
  const stride = image.width * channels;
  const rows: number[][] = [];
  for (let y = 0; y < image.height; y++) {
    const row: number[] = [];
    for (let x = 0; x < image.width; x++) for (let c = 0; c < channels; c++) row.push(image.data[(y * image.width + x) * 4 + c]);
    rows.push(row);
  }
  const raw: number[] = [];
  rows.forEach((row, y) => {
    const filter = y % 5;
    raw.push(filter);
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? row[i - channels] : 0;
      const b = y > 0 ? rows[y - 1][i] : 0;
      const c = i >= channels && y > 0 ? rows[y - 1][i - channels] : 0;
      const p = a + b - c;
      const paeth = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c;
      const predict = [0, a, b, (a + b) >> 1, paeth][filter];
      raw.push((row[i] - predict) & 255);
    }
  });
  // Same IHDR as encodePng's, with the color type changed; IDAT replaced.
  const ihdr = Buffer.from(encoded.subarray(8, 8 + 25));
  ihdr[8 + 9] = channels === 4 ? 6 : 2;
  const chunk = (type: string, body: Buffer) => {
    const out = Buffer.alloc(12 + body.length);
    out.writeUInt32BE(body.length, 0);
    out.write(type, 4, "latin1");
    body.copy(out, 8);
    return out; // the decoder does not check CRCs
  };
  return Buffer.concat([encoded.subarray(0, 8), chunk("IHDR", ihdr.subarray(8, 21)), chunk("IDAT", deflateSync(Buffer.from(raw))), chunk("IEND", Buffer.alloc(0))]);
}

describe("png", () => {
  const gradient: Image = { width: 7, height: 6, data: Uint8Array.from({ length: 7 * 6 * 4 }, (_, i) => (i % 4 === 3 ? 255 : (i * 37) % 256)) };

  it("decodes what it encodes", () => {
    expect(decodePng(encodePng(gradient))).toEqual(gradient);
  });

  it("decodes every row filter, in RGB and RGBA", () => {
    expect(decodePng(filteredPng(gradient, 4))).toEqual(gradient);
    expect(decodePng(filteredPng(gradient, 3))).toEqual(gradient);
  });

  it("scales down by averaging and joins tiles in rows", () => {
    const half = scaleToWidth({ width: 2, height: 2, data: Uint8Array.from([0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255]) }, 1);
    expect([...half.data]).toEqual([128, 128, 128, 255]);
    const joined = joinTiles([[solid(2, 2, [255, 0, 0, 255]), solid(3, 1, [0, 255, 0, 255])], [solid(1, 4, [0, 0, 255, 255])]], 1);
    expect([joined.width, joined.height]).toEqual([2 + 3 + 3, 1 + 2 + 1 + 4 + 1]);
    expect(pixelsIn(joined, { x: 1, y: 1, width: 1, height: 1 })).toEqual([[255, 0, 0]]);
    expect(pixelsIn(joined, { x: 4, y: 1, width: 1, height: 1 })).toEqual([[0, 255, 0]]);
    expect(pixelsIn(joined, { x: 1, y: 4, width: 1, height: 1 })).toEqual([[0, 0, 255]]);
  });

  it("tells a flat color from a drawing", () => {
    expect(isBlank(pixelsIn(solid(20, 20, [255, 255, 255, 255]), { x: 0, y: 0, width: 20, height: 20 }))).toBe(true);
    // The runtime's ±0.5/255 dither is not a drawing.
    expect(isBlank([[16, 24, 40], [17, 24, 40], [16, 25, 41], [16, 24, 40]])).toBe(true);
    expect(isBlank(pixelsIn(gradient, { x: 0, y: 0, width: 7, height: 6 }))).toBe(false);
  });

  it("measures text contrast against the background under it, at its worst", () => {
    expect(contrastRatio(luminance([0, 0, 0]), luminance([255, 255, 255]))).toBeCloseTo(21, 5);
    expect(textContrast([255, 255, 255, 1], [[0, 0, 0]])).toBeCloseTo(21, 5);
    // Half the background is as light as the text: the worst part decides.
    const bg: [number, number, number][] = [...Array(50).fill([20, 20, 40]), ...Array(50).fill([240, 240, 240])];
    expect(textContrast([255, 255, 255, 1], bg)).toBeLessThan(1.2);
    // Half-transparent text is mixed with what it is drawn on.
    expect(textContrast([255, 255, 255, 0.5], [[0, 0, 0]])).toBeCloseTo(contrastRatio(luminance([127.5, 127.5, 127.5]), 0), 5);
    expect(textContrast([0, 0, 0, 1], [])).toBeNull();
  });
});
