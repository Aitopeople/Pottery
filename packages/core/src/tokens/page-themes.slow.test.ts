// A page theme compiled by Tailwind and read back from a browser: what reaches an element is up to the cascade.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import { renderTokensCss } from "./css.js";
import { generateTokens } from "./generate.js";
import { PAGE_THEMES_CSS, planPageThemes } from "./page-themes.js";
import { readTokenSource } from "./source.js";

const repo = resolve(import.meta.dirname, "../../../..");
const system = resolve(repo, "design-system");
const require = createRequire(resolve(repo, "examples/order-table/package.json"));
const root = mkdtempSync(join(tmpdir(), "pottery-page-theme-"));
/** The classes every display Heading carries, from the component itself. */
const DISPLAY = /const DISPLAY = "([^"]+)"/.exec(readFileSync(join(system, "components/typography/typography.tsx"), "utf8"))![1];

const THEME = {
  version: 1,
  seeds: { color: { primary: "#7a1f5c" }, font: { sans: "Georgia, serif" } },
  overrides: { "color.surface.default": { light: "#f4d35e", dark: "#1d1706" }, "color.fg.default": { light: "#2b1a08", dark: "#fff3d1" }, "component.button.radius": "0px", "motion.offset-reveal": "64px", "font.display": "Garamond, serif", "tracking.display": "-0.05em" },
};

let browser: Browser;
let css: string;
beforeAll(async () => {
  mkdirSync(join(root, "pottery/themes"), { recursive: true });
  writeFileSync(join(root, "pottery/themes/sale.json"), JSON.stringify(THEME));
  writeFileSync(join(root, "pottery/themes/night.json"), JSON.stringify({ version: 1, scheme: "dark", overrides: {} }));
  const source = readTokenSource(system);
  const themes = planPageThemes(resolveConfig(root, { system: { source: system } }), source).files.find((f) => f.display === PAGE_THEMES_CSS)!.after;
  const tailwind = require("tailwindcss") as typeof import("tailwindcss");
  const compiler = await tailwind.compile(`@import "tailwindcss";\n${renderTokensCss(generateTokens(source))}\n${themes}\n@layer base { body { @apply bg-surface text-fg; } }`, {
    loadStylesheet: async () => ({ path: "", base: "", content: readFileSync(require.resolve("tailwindcss/index.css"), "utf8") }),
  });
  css = compiler.build(["text-7xl", "py-24", "font-black", "bg-amber-400", "rounded-3xl", "sm:underline", "tracking-tight", "shadow-md", "p-md", "max-w-md", "transition-colors", "bg-surface", "bg-primary", "text-fg", "rounded-(--button-radius)", "translate-y-(--motion-offset-reveal)", "text-display-lg", "font-mono", "tracking-[0.025em]", ...DISPLAY.split(" ")]);
  if (existsSync(chromium.executablePath())) browser = await chromium.launch();
}, 60_000);
afterAll(async () => {
  await browser?.close();
  rmSync(root, { recursive: true, force: true });
});

async function read(html: string, properties: string[], options: Parameters<Browser["newPage"]>[0] = { colorScheme: "light" }) {
  const page = await browser.newPage(options);
  try {
    await page.setContent(`<!doctype html><style>${css}</style>${html}`);
    return await page.locator("#it").evaluate((el, names) => names.map((name) => getComputedStyle(el).getPropertyValue(name)), properties);
  } finally {
    await page.close();
  }
}
const button = '<button id="it" data-slot="button" class="bg-primary rounded-(--button-radius)">Go</button>';

describe.runIf(existsSync(chromium.executablePath()))("a page theme in the browser", () => {
  it("colors its page, text and font included, and nothing beside it", async () => {
    const properties = ["background-color", "color", "font-family"];
    const [surface, text, font] = await read('<main data-page-theme="sale"><p id="it" class="bg-surface">x</p></main>', properties);
    expect([surface, text, font]).toEqual(["rgb(244, 211, 94)", "rgb(43, 26, 8)", "Georgia, serif"]);
    const [besideSurface, besideText, besideFont] = await read('<main data-page-theme="sale"></main><p id="it" class="bg-surface">x</p>', properties);
    expect(besideSurface).toBe("rgb(255, 255, 255)");
    expect(besideText).not.toBe(text);
    expect(besideFont).not.toBe(font);
  });

  it("sets titles apart on its page, and elsewhere leaves them with the text around them", async () => {
    const title = `<h1 id="it" class="${DISPLAY}" style="font-size: 100px">Sale</h1>`;
    expect(await read(`<main data-page-theme="sale">${title}</main>`, ["font-family", "letter-spacing"])).toEqual(["Garamond, serif", "-5px"]);
    // A product that styles its body directly, not through tokens, keeps what it had.
    const body = '<style>body { font-family: "House Font"; letter-spacing: -1px; }</style>';
    expect(await read(body + title, ["font-family", "letter-spacing"])).toEqual(['"House Font"', "-1px"]);
    // So does one with title styles of its own in the base layer, and a class on the title still decides.
    const base = '<style>@layer base { h1 { font-family: Georgia; letter-spacing: -2px; } }</style>';
    expect(await read(base + title, ["font-family", "letter-spacing"])).toEqual(["Georgia", "-2px"]);
    expect(await read(`<main data-page-theme="sale">${title.replace('class="', 'class="font-mono tracking-[0.025em] ')}</main>`, ["font-family", "letter-spacing"])).toEqual([expect.stringContaining("Mono"), "2.5px"]);
  });

  it("reaches components through a derived color and a component value", async () => {
    const [brand, corner] = await read(button, ["background-color", "border-top-left-radius"]);
    const [own, square] = await read(`<main data-page-theme="sale">${button}</main>`, ["background-color", "border-top-left-radius"]);
    expect(own).not.toBe(brand);
    expect(corner).not.toBe("0px");
    expect(square).toBe("0px");
  });

  it("brings back Tailwind's own scale, and leaves every name the tokens have as it was", async () => {
    const own = '<p id="it" class="text-7xl py-24 font-black bg-amber-400 rounded-3xl sm:underline">x</p>';
    expect(await read(own, ["font-size", "padding-top", "font-weight", "border-top-left-radius", "text-decoration-line"])).toEqual(["72px", "96px", "900", "24px", "underline"]);
    expect((await read(own, ["background-color"]))[0]).toMatch(/^oklch/);
    const kept = '<p id="it" class="p-md max-w-md shadow-md transition-colors">x</p>';
    const [padding, width, shadow, easing] = await read(kept, ["padding-top", "max-width", "box-shadow", "transition-timing-function"]);
    expect([padding, width, easing]).toEqual(["16px", "448px", "cubic-bezier(0.23, 1, 0.32, 1)"]);
    expect(shadow).toContain("0px 4px 12px");
  });

  it("reaches a popup outside the page that carries its name", async () => {
    const [popup] = await read('<main data-page-theme="sale"></main><div data-page-theme="sale"><div id="it" class="bg-surface">x</div></div>', ["background-color"]);
    expect(popup).toBe("rgb(244, 211, 94)");
  });

  it("follows the reader's scheme, a section's, and the one the page holds", async () => {
    const html = '<main data-page-theme="sale"><p id="it" class="bg-surface">x</p></main>';
    expect(await read(html, ["background-color"], { colorScheme: "dark" })).toEqual(["rgb(29, 23, 6)"]);
    expect(await read('<main data-page-theme="sale"><div data-color-scheme="dark"><p id="it" class="bg-surface">x</p></div></main>', ["background-color"])).toEqual(["rgb(29, 23, 6)"]);
    const night = await read('<main data-page-theme="night"><p id="it" class="bg-surface">x</p></main>', ["background-color"]);
    expect(night).toEqual(await read('<p id="it" class="bg-surface">x</p>', ["background-color"], { colorScheme: "dark" }));
  });

  it("leaves a popup in the scheme of the section it was opened in, on a page that holds the other", async () => {
    // RegionPortal copies both attributes onto the popup's own element.
    const popup = '<div data-color-scheme="light" data-page-theme="night"><p id="it" class="bg-surface">x</p></div>';
    expect(await read(popup, ["background-color", "color-scheme"])).toEqual(["rgb(255, 255, 255)", "light"]);
  });

  it("lets a value set on an ancestor inside the page through to the component", async () => {
    const [corner] = await read(`<main data-page-theme="sale"><div style="--button-radius: 20px">${button}</div></main>`, ["border-top-left-radius"]);
    expect(corner).toBe("20px");
  });

  it("stops moving things under reduced motion, set by the system or around the page", async () => {
    const moving = '<main data-page-theme="sale"><p id="it" class="translate-y-(--motion-offset-reveal)">x</p></main>';
    expect((await read(moving, ["translate"]))[0]).toContain("64px");
    const still = [
      await read(moving, ["translate"], { reducedMotion: "reduce" }),
      await read(`<div data-motion="reduce">${moving}</div>`, ["translate"]),
      await read(moving.replace("<main", '<main data-motion="reduce"'), ["translate"]),
    ];
    for (const [translate] of still) expect(translate).not.toContain("64px");
  });
});
