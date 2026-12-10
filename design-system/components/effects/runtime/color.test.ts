import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fromOklch,
  isDark,
  linearToOklab,
  oklabToLinear,
  packRamp,
  parseColor,
  resolveColor,
  toOklch,
  unwrapHues,
  watchTheme,
  type Oklab,
  type Oklch,
} from "./color";

const RED: Oklab = { L: 0.627955, a: 0.224863, b: 0.125846, alpha: 1 };

function expectLab(got: Oklab | null, want: Partial<Oklab>, digits = 4) {
  expect(got).not.toBeNull();
  for (const [k, v] of Object.entries(want)) expect(got![k as keyof Oklab], k).toBeCloseTo(v, digits);
}

const deg = (d: number) => (d * Math.PI) / 180;

describe("parseColor", () => {
  it("reads hex in all four lengths", () => {
    expectLab(parseColor("#ff0000"), RED);
    expectLab(parseColor("#F00"), RED);
    expectLab(parseColor("#ffffff"), { L: 1, a: 0, b: 0, alpha: 1 });
    expectLab(parseColor("#00000080"), { L: 0, alpha: 128 / 255 });
    expectLab(parseColor("#0000"), { alpha: 0 });
    expect(parseColor("#ff00")).not.toBeNull();
    expect(parseColor("#ff000")).toBeNull();
  });

  it("reads rgb() and rgba() in comma and space syntax", () => {
    expectLab(parseColor("rgb(255, 0, 0)"), RED);
    expectLab(parseColor("rgb(255 0 0 / 50%)"), { ...RED, alpha: 0.5 });
    expectLab(parseColor("rgba(255, 0, 0, 0.25)"), { ...RED, alpha: 0.25 });
    expectLab(parseColor("rgb(100% 0% 0%)"), RED);
  });

  it("reads oklch() and oklab() as they are, in any unit", () => {
    const want = { L: 0.7, a: 0.1 * Math.cos(deg(200)), b: 0.1 * Math.sin(deg(200)), alpha: 1 };
    expectLab(parseColor("oklch(0.7 0.1 200)"), want, 6);
    expectLab(parseColor("oklch(70% 25% 200deg)"), want, 6);
    expectLab(parseColor(`oklch(0.7 0.1 ${deg(200)}rad)`), want, 6);
    expectLab(parseColor("oklch(0.7 0.1 0.5556turn / 0.5)"), { L: 0.7, alpha: 0.5 }, 6);
    expectLab(parseColor("oklch(0.6 0 none)"), { L: 0.6, a: 0, b: 0 }, 6);
    expectLab(parseColor("oklab(0.5 -0.1 0.05)"), { L: 0.5, a: -0.1, b: 0.05 }, 6);
  });

  it("reads color() spaces, lab() and lch()", () => {
    expectLab(parseColor("color(srgb 1 0 0)"), RED);
    expectLab(parseColor("color(srgb-linear 1 0 0)"), RED);
    // display-p3 red lies outside sRGB: linear sRGB (1.2249, −0.0421, −0.0196).
    const p3 = oklabToLinear(parseColor("color(display-p3 1 0 0)")!);
    expect(p3[0]).toBeCloseTo(1.2249, 3);
    expect(p3[1]).toBeCloseTo(-0.0421, 3);
    expect(p3[2]).toBeCloseTo(-0.0196, 3);
    // A neutral Lab grey stays neutral; L* 50 is linear Y 0.1842, OKLab L = cbrt(Y).
    expectLab(parseColor("lab(50 0 0)"), { L: Math.cbrt(0.18418651851244416), a: 0, b: 0 }, 3);
    expectLab(parseColor("lch(50% 0 0)"), { a: 0, b: 0 }, 3);
    expectLab(parseColor("lab(54.2905 80.8049 69.891)"), RED, 3); // CSS lab() is D50
  });

  it("returns null for what it does not read, so the canvas handles it", () => {
    for (const s of ["red", "hsl(0 100% 50%)", "rgb(from red r g b)", "color(rec2020 1 0 0)", "nonsense"]) expect(parseColor(s), s).toBeNull();
    expectLab(parseColor("transparent"), { alpha: 0 });
  });
});

describe("OKLab conversions", () => {
  it("round-trips linear sRGB and OKLCh", () => {
    for (const rgb of [
      [0.2, 0.5, 0.9],
      [1, 1, 1],
      [0, 0, 0],
      [0.9, 0.1, 0.05],
    ] as [number, number, number][]) {
      const lab = linearToOklab(rgb);
      oklabToLinear(lab).forEach((v, i) => expect(v).toBeCloseTo(rgb[i], 6));
      expectLab(fromOklch(toOklch(lab)), lab, 9);
    }
  });
});

describe("unwrapHues", () => {
  const lch = (hDeg: number, C = 0.1): Oklch => ({ L: 0.7, C, h: deg(hDeg), alpha: 1 });
  const hues = (stops: Oklch[]) => unwrapHues(stops).map((s) => Math.round((s.h * 180) / Math.PI));

  it("takes the short way round the wheel", () => {
    expect(hues([lch(350), lch(10)])).toEqual([350, 370]);
    expect(hues([lch(10), lch(350)])).toEqual([10, -10]);
    expect(hues([lch(0), lch(120), lch(240), lch(359)])).toEqual([0, 120, 240, 359]);
    expect(hues([lch(-170), lch(170)])).toEqual([-170, -190]);
  });

  it("lets grey stops borrow a neighbour's hue", () => {
    expect(hues([lch(0, 0), lch(200), lch(90, 0), lch(220)])).toEqual([200, 200, 200, 220]);
    expect(hues([lch(40, 0), lch(80, 0)])).toEqual([0, 0]);
  });

  it("does not change the input", () => {
    const stops = [lch(350), lch(10)];
    unwrapHues(stops);
    expect(stops[1].h).toBeCloseTo(deg(10));
  });
});

describe("packRamp", () => {
  it("packs sorted stops as vec4 (color, position) and repeats the last one", () => {
    const a = { L: 0.2, a: 0.01, b: 0.02, alpha: 1 };
    const b = { L: 0.8, a: -0.03, b: 0.04, alpha: 1 };
    const packed = Array.from(packRamp([{ color: b, at: 1 }, { color: a, at: 0 }]));
    expect(packed.slice(0, 8).map((v) => +v.toFixed(4))).toEqual([0.2, 0.01, 0.02, 0, 0.8, -0.03, 0.04, 1]);
    expect(packed.slice(28).map((v) => +v.toFixed(4))).toEqual([0.8, -0.03, 0.04, 1]);
    const lch = packRamp([{ color: fromOklch({ L: 0.6, C: 0.1, h: deg(350), alpha: 1 }), at: 0 }, { color: fromOklch({ L: 0.6, C: 0.1, h: deg(10), alpha: 1 }), at: 1 }], "oklch");
    expect(((lch[6] - lch[2]) * 180) / Math.PI).toBeCloseTo(20, 3); // −10° → 10°, not back round to 350°
  });
});

describe("resolveColor", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  function host(style: string) {
    const el = document.createElement("div");
    el.setAttribute("style", style);
    document.body.appendChild(el);
    return el;
  }

  it("resolves hex, rgb and oklch tokens where the element is", () => {
    const el = host("--hex: #ff0000; --rgb: rgb(10 20 30 / 0.5); --ok: oklch(0.7 0.1 200); --alias: var(--hex)");
    expectLab(resolveColor("--hex", el), RED);
    expectLab(resolveColor("var(--rgb)", el), { ...linearToOklab([10, 20, 30].map((v) => ((v / 255 + 0.055) / 1.055) ** 2.4) as [number, number, number]), alpha: 0.5 });
    expectLab(resolveColor("--ok", el), { L: 0.7, a: 0.1 * Math.cos(deg(200)), b: 0.1 * Math.sin(deg(200)) }, 5);
    expectLab(resolveColor("--alias", el), RED);
    expectLab(resolveColor("#00ff00", el), parseColor("#00ff00")!);
    expect(el.children).toHaveLength(0);
  });

  it("follows the element's own scope, not the document's", () => {
    const outer = host("--brand: #ff0000");
    const inner = document.createElement("div");
    inner.style.setProperty("--brand", "#ffffff");
    outer.appendChild(inner);
    expectLab(resolveColor("--brand", outer), RED);
    expectLab(resolveColor("--brand", inner), { L: 1 });
  });

  it("resolves light-dark() tokens instead of returning their text", () => {
    const el = host("--surface: light-dark(#ffffff, #000000)");
    expectLab(resolveColor("--surface", el), { L: 1 });
    expect(isDark(el)).toBe(false);
  });

  it("is transparent for a variable that does not exist", () => {
    expectLab(resolveColor("--missing", host("")), { alpha: 0 });
  });

  it("falls back to a 1×1 canvas for formats it does not parse", () => {
    const ctx = { fillStyle: "#000000" as string, clearRect() {}, fillRect() {}, getImageData: () => ({ data: [0, 0, 0, 0] }) };
    let assigned = "";
    Object.defineProperty(ctx, "fillStyle", {
      get: () => (assigned.startsWith("hsl") ? "#ff0000" : assigned),
      set: (v: string) => void (assigned = v),
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    // Detached, so the value is not normalized by a computed style first.
    expectLab(resolveColor("hsl(0 100% 50%)", document.createElement("div")), RED);
  });
});

describe("watchTheme", () => {
  it("reports a theme change on an ancestor once per task, and stops when asked", async () => {
    const root = document.createElement("div");
    const el = document.createElement("div");
    root.appendChild(el);
    document.body.appendChild(root);
    const onChange = vi.fn();
    const stop = watchTheme(el, onChange);

    root.className = "dark";
    root.setAttribute("data-theme", "dark");
    await new Promise((r) => setTimeout(r, 0));
    expect(onChange).toHaveBeenCalledTimes(1);

    root.className = "dark"; // the same value: nothing changed
    root.setAttribute("aria-label", "x"); // not a theme attribute
    await new Promise((r) => setTimeout(r, 0));
    expect(onChange).toHaveBeenCalledTimes(1);

    el.setAttribute("data-color-scheme", "light");
    await new Promise((r) => setTimeout(r, 0));
    expect(onChange).toHaveBeenCalledTimes(2);

    stop();
    root.className = "";
    await new Promise((r) => setTimeout(r, 0));
    expect(onChange).toHaveBeenCalledTimes(2);
    root.remove();
  });
});
