import { describe, expect, it } from "vitest";
import { drawnVerdict, measureDrawnText, type DrawnTextInput } from "./drawn-text.js";
import { contrastRatio, type Image, luminance } from "./png.js";

type Color = [number, number, number];
const W = 120;
const H = 60;

/** An image painted pixel by pixel. */
function paint(color: (x: number, y: number) => Color): Image {
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const [r, g, b] = color(x, y);
      data.set([r, g, b, 255], (y * W + x) * 4);
    }
  }
  return { width: W, height: H, data };
}

/** A "letter": a bar `thick` px tall across the middle, standing in for a stroke. */
const bar = (thick: number) => (x: number, y: number) => x >= 20 && x < 100 && y >= 30 - thick / 2 && y < 30 + thick / 2;

/**
 * The four screenshots of one still: `text` and `ground` give the letter's and the background's color at a
 * pixel, and `drawn` is where the canvas draws the letter (by default where the DOM copy is).
 */
function still(o: { text: (x: number, y: number) => Color; ground: (x: number, y: number) => Color; thick?: number; drawn?: (x: number, y: number) => boolean; needs?: number; without?: boolean }): DrawnTextInput {
  const dom = bar(o.thick ?? 12);
  const drawn = o.drawn ?? dom;
  return {
    selector: "h1",
    kind: "text",
    large: (o.needs ?? 4.5) === 3,
    needs: o.needs ?? 4.5,
    rect: { x: 20, y: 20, width: 80, height: 20 },
    frame: paint((x, y) => (drawn(x, y) ? o.text(x, y) : o.ground(x, y))),
    without: o.without === false ? null : paint(o.ground),
    black: paint((x, y) => (dom(x, y) ? [0, 0, 0] : [240, 240, 240])),
    white: paint((x, y) => (dom(x, y) ? [255, 255, 255] : [240, 240, 240])),
  };
}

const flat = (c: Color) => () => c;
const ratio = (a: Color, b: Color) => contrastRatio(luminance(a), luminance(b));
const cut = (n: number) => Math.floor(n * 100) / 100;

describe("measureDrawnText", () => {
  it("measures a known contrast on a flat ground, and never rounds it up", () => {
    // #767676 on white is the classic 4.54:1.
    const grey = measureDrawnText(still({ text: flat([118, 118, 118]), ground: flat([255, 255, 255]) }));
    expect(grey).toMatchObject({ selector: "h1", kind: "text", large: false, needs: 4.5, reason: "ok", below: 0 });
    expect(grey.contrast).toEqual({ min: 4.54, p5: 4.54, median: 4.54, max: 4.54 });
    // #777777 is 4.478…: printed as 4.47, not 4.48, and below 4.5.
    const lighter = measureDrawnText(still({ text: flat([119, 119, 119]), ground: flat([255, 255, 255]) }));
    expect(ratio([119, 119, 119], [255, 255, 255])).toBeGreaterThan(4.475);
    expect(lighter.contrast).toEqual({ min: 4.47, p5: 4.47, median: 4.47, max: 4.47 });
    expect(lighter).toMatchObject({ reason: "below-everywhere", below: 1 });
    expect(lighter.worst).toMatchObject({ text: "#777777", background: "#ffffff" });
    // The same pair passes as large text.
    expect(measureDrawnText(still({ text: flat([119, 119, 119]), ground: flat([255, 255, 255]), needs: 3 }))).toMatchObject({ large: true, reason: "ok" });
  });

  it("calls a letter that is below the minimum over part of a gradient a case to look at, and says where it is worst", () => {
    // White letters over a ground running from near black (left) to light grey (right).
    const ground = (x: number): Color => {
      const v = Math.round(20 + (x / (W - 1)) * 200);
      return [v, v, v];
    };
    const part = measureDrawnText(still({ text: flat([255, 255, 255]), ground }));
    expect(part.reason).toBe("below-in-part");
    expect(part.contrast!.max).toBeGreaterThan(10);
    expect(part.contrast!.min).toBeLessThan(2);
    expect(part.below).toBeGreaterThan(0.2);
    expect(part.below).toBeLessThan(0.8);
    // The worst pair is at the light end, against the ground there.
    expect(part.worst!.x).toBeGreaterThan(90);
    expect(part.worst!.text).toBe("#ffffff");
    // Each pixel is paired with the ground beside it, not the page's darkest and lightest: over the same
    // gradient, letters that follow it at a fixed step never meet 4.5 and never fall to 1.
    const follow = measureDrawnText(still({ text: (x) => ground(x).map((v) => Math.min(255, v + 30)) as Color, ground }));
    expect(follow.reason).toBe("below-everywhere");
    expect(follow.contrast!.max).toBeLessThan(4.5);
    expect(follow.contrast!.min).toBeGreaterThan(1.1);
  });

  it("fails a letter that is below the minimum everywhere", () => {
    const m = measureDrawnText(still({ text: flat([150, 150, 160]), ground: flat([200, 200, 210]) }));
    expect(m).toMatchObject({ reason: "below-everywhere", below: 1 });
    expect(m.contrast!.max).toBeLessThan(4.5);
    // A letter the canvas does not draw at all is the ground's own color: 1:1.
    const missing = measureDrawnText(still({ text: flat([0, 0, 0]), ground: flat([200, 200, 210]), drawn: () => false }));
    expect(missing.contrast).toEqual({ min: 1, p5: 1, median: 1, max: 1 });
    expect(missing.reason).toBe("below-everywhere");
  });

  it("takes a halo beside the letter for its background, and what is under the letter too", () => {
    // White letters with a pale glow 5 px wide on a dark page: under the letters is dark, beside them is pale.
    const glow = (x: number, y: number) => x >= 15 && x < 105 && y >= 19 && y < 41;
    const input = still({ text: flat([255, 255, 255]), ground: flat([20, 20, 40]) });
    input.frame = paint((x, y) => (bar(12)(x, y) ? [255, 255, 255] : glow(x, y) ? [250, 200, 220] : [20, 20, 40]));
    const m = measureDrawnText(input);
    expect(m.reason).toBe("below-everywhere");
    expect(m.worst).toMatchObject({ text: "#ffffff", background: "#fac8dc" });
    // Without the frame that has the letters taken out, the ring alone is the background.
    expect(measureDrawnText({ ...input, without: null }).contrast).toEqual(m.contrast);
    // Dark under the letters and a ring of the letters' own color (letters on a plate of their color): the ring decides.
    const plate = still({ text: flat([255, 255, 255]), ground: flat([20, 20, 40]) });
    plate.frame = paint(() => [255, 255, 255]);
    expect(measureDrawnText(plate).contrast!.max).toBe(1);
  });

  it("follows letters the canvas draws bolder than the DOM copy, and reads the ring outside them", () => {
    // The DOM copy is 12 px thick; the canvas draws it 18 px thick (text-mask's grow).
    const m = measureDrawnText(still({ text: flat([0, 0, 0]), ground: flat([255, 255, 255]), drawn: bar(18) }));
    expect(m.reason).toBe("ok");
    expect(m.contrast!.min).toBe(21);
  });

  it("knows letters drawn as a line along their outline, and measures the line instead of their inside", () => {
    // Neon: a bright line 2 px wide on the outline of the bar, the same glow inside it and outside it.
    const outline = (x: number, y: number) => bar(14)(x, y) && !(x >= 21 && x < 99 && y >= 25 && y < 35);
    const input = still({ text: flat([70, 120, 240]), ground: flat([70, 120, 240]), needs: 3 });
    input.frame = paint((x, y) => (outline(x, y) ? [235, 240, 255] : [70, 120, 240]));
    const m = measureDrawnText(input);
    expect(m.reason).toBe("outline");
    // The band is the edge and a pixel either side of it: a few of its pixels are the glow, not the line.
    expect(m.below).toBeLessThan(0.1);
    // As body text the same line is below 4.5:1 all along, and the measurement says so; the verdict stays "look at it".
    expect(measureDrawnText({ ...input, large: false, needs: 4.5 })).toMatchObject({ reason: "outline", below: 1 });
    expect(m.contrast!.median).toBe(cut(ratio([235, 240, 255], [70, 120, 240])));
    // The line against the glow beside it.
    expect(m.contrast!.max).toBe(cut(ratio([235, 240, 255], [70, 120, 240])));
    expect(m.worst!.background).toBe("#4678f0");
    // The same letters with no line are just invisible.
    input.frame = paint(() => [70, 120, 240]);
    expect(measureDrawnText(input).reason).toBe("below-everywhere");
  });

  it("does not measure strokes too thin to have an inside", () => {
    const thin = measureDrawnText(still({ text: flat([0, 0, 0]), ground: flat([255, 255, 255]), thick: 2 }));
    expect(thin).toEqual({ selector: "h1", kind: "text", large: false, needs: 4.5, contrast: null, below: null, worst: null, reason: "thin-strokes" });
  });
});

describe("drawnVerdict", () => {
  it("passes when every still is ok, fails when any is below everywhere, and asks for a look in between", () => {
    expect(drawnVerdict(["ok", "ok"])).toBe("pass");
    expect(drawnVerdict(["ok", "below-in-part"])).toBe("review");
    expect(drawnVerdict(["thin-strokes"])).toBe("review");
    expect(drawnVerdict(["no-background", "ok"])).toBe("review");
    expect(drawnVerdict(["outline", "ok"])).toBe("review");
    expect(drawnVerdict(["ok", "below-in-part", "below-everywhere"])).toBe("fail");
  });
});
