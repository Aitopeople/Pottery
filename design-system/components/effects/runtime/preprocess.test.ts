import { afterEach, describe, expect, it } from "vitest";
import { anchorPreprocess, cached, clearPreprocessCache, edgeGradient, fieldLayout, fieldTexture, fieldTextureAsync, findAnchor, signedDistance, svgSourceProblem } from "./preprocess";

/** A disc of radius r texels centred in a w×w grid, with a one-texel antialiased edge. */
function disc(w: number, r: number): Float32Array {
  const out = new Float32Array(w * w);
  const c = (w - 1) / 2;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) out[y * w + x] = Math.min(1, Math.max(0, r - Math.hypot(x - c, y - c) + 0.5));
  return out;
}

afterEach(() => {
  clearPreprocessCache();
  document.body.innerHTML = "";
});

describe("signedDistance", () => {
  it("is the Euclidean distance to the outline, negative inside, within a texel", () => {
    const w = 64;
    const d = signedDistance(disc(w, 20), w, w);
    const c = (w - 1) / 2;
    for (const [x, y] of [[c, c], [c + 10, c], [c, c + 30], [2, 2], [c + 14, c + 14]].map(([x, y]) => [Math.round(x), Math.round(y)])) {
      const expected = Math.hypot(x - c, y - c) - 20;
      expect(Math.abs(d[y * w + x] - expected)).toBeLessThan(1);
    }
  });
});

describe("edgeGradient", () => {
  it("is 0 outside, rises inward, and peaks at 1 deep inside", () => {
    const w = 64;
    const e = edgeGradient(disc(w, 20), w, w);
    const at = (x: number, y: number) => e[y * w + x];
    expect(at(2, 2)).toBe(0);
    expect(Math.max(...e)).toBeCloseTo(1, 5);
    // Monotone along a radius: the rim is low, the middle high.
    expect(at(32, 50)).toBeLessThan(at(32, 42));
    expect(at(32, 42)).toBeLessThan(at(32, 34));
  });
});

describe("fieldTexture", () => {
  it("packs distance (0.5 on the edge), edge gradient and coverage, bottom row first", () => {
    const w = 32;
    const cov = new Float32Array(w * w);
    // The top half is covered (top row first, as Canvas2D gives it).
    cov.fill(1, 0, (w * w) / 2);
    const t = fieldTexture(cov, w, w, 1, 8);
    expect(t).toMatchObject({ width: w, height: w });
    // Row 0 of the texture is the bottom of the image: uncovered, far outside.
    expect(t.data.slice(0, 4)).toEqual(new Uint8Array([255, 0, 0, 255]));
    // The last row is the top: covered, far inside.
    const top = (w - 1) * w * 4;
    expect(t.data[top]).toBe(0);
    expect(t.data[top + 2]).toBe(255);
  });

  it("makes the same texture in slices as at once", async () => {
    const cov = disc(48, 16);
    expect(await fieldTextureAsync(cov, 48, 48, 1, 8)).toEqual(fieldTexture(cov, 48, 48, 1, 8));
  });
});

describe("fieldLayout", () => {
  it("grows the box by pad, keeps the longest side within maxSide and at most maxScale texels per px", () => {
    expect(fieldLayout([10, 20, 100, 50], 10, 1024)).toEqual({ frame: [0, 10, 120, 70], width: 240, height: 140, texel: 0.5 });
    const big = fieldLayout([0, 0, 2000, 500], 0, 512, Infinity);
    expect(Math.max(big.width, big.height)).toBe(512);
    expect(big.texel).toBeCloseTo(2000 / 512, 5);
  });
});

describe("cached", () => {
  it("makes a key once and shares the result", async () => {
    let made = 0;
    const make = async () => (made++, { field: { width: 1, height: 1, data: new Uint8Array(4) } });
    const [a, b] = await Promise.all([cached("k", make), cached("k", make)]);
    expect(made).toBe(1);
    expect(a).toBe(b);
  });

  it("does not keep a failure, so the next measure tries again", async () => {
    await expect(cached("bad", () => Promise.reject(new Error("no")))).rejects.toThrow("no");
    await Promise.resolve();
    const ok = await cached("bad", async () => ({}));
    expect(ok).toEqual({});
  });
});

describe("sources", () => {
  it("finds the anchor nearest the canvas first", () => {
    document.body.innerHTML = `<div id="outer"><h1 data-effect-anchor="t">far</h1><section id="s"><div id="canvas"></div><h2 data-effect-anchor="t">near</h2></section></div>`;
    expect(findAnchor(document.getElementById("canvas")!, "t")?.textContent).toBe("near");
    expect(findAnchor(document.getElementById("canvas")!, "missing")).toBeNull();
  });

  it("reads an inline svg or a same-origin image, never another origin", () => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    expect(svgSourceProblem(svg, "https://a.test")).toBeNull();
    const img = document.createElement("img");
    img.src = "https://a.test/logo.svg";
    expect(svgSourceProblem(img, "https://a.test")).toBeNull();
    img.src = "https://cdn.example/logo.svg";
    expect(svgSourceProblem(img, "https://a.test")).toContain("only same-origin images are read");
    expect(svgSourceProblem(document.createElement("div"), "https://a.test")).toContain("neither an inline <svg> nor an <img>");
  });

  it("anchors a shape only in anchor units, and to nothing when the element is missing", () => {
    const container = document.createElement("div");
    document.body.append(container);
    expect(anchorPreprocess.measure({ layer: "x", props: { units: "uv" }, container })).toEqual({ extra: { frame: [0, 0, 0, 0] } });
    expect(anchorPreprocess.measure({ layer: "x", props: { units: "anchor" }, container })).toEqual({ extra: { frame: [0, 0, 0, 0] } });
  });
});
