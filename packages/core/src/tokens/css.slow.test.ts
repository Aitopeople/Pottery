// tokens.css compiled by Tailwind and read back from a browser. Selector text cannot show who wins the cascade.
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { previewCss, renderProjectCss, renderTokensCss } from "./css.js";
import { generateTokens } from "./generate.js";
import { readTokenSource } from "./source.js";

const repo = resolve(import.meta.dirname, "../../../..");
const require = createRequire(resolve(repo, "examples/order-table/package.json"));

const classes = "opacity-50 dark:opacity-90 order-1 not-dark:order-2 z-0 motion-safe:z-10 motion-reduce:z-20 grow-0 not-motion-reduce:grow-1 not-motion-safe:grow-2";

const source = () => readTokenSource(resolve(repo, "design-system"));
const base = generateTokens(source());

/** What init writes: Tailwind, the tokens, then the product's own CSS. */
async function build(candidates: string, product = "") {
  const tailwind = require("tailwindcss") as typeof import("tailwindcss");
  const body = "@layer base { body { @apply bg-surface text-fg; } }";
  const compiler = await tailwind.compile(`@import "tailwindcss";\n${renderTokensCss(base)}\n${product}\n${body}`, {
    loadStylesheet: async () => ({ path: "", base: "", content: readFileSync(require.resolve("tailwindcss/index.css"), "utf8") }),
  });
  return compiler.build(candidates.split(" "));
}

let browser: Browser;
beforeAll(async () => {
  if (existsSync(chromium.executablePath())) browser = await chromium.launch();
}, 60_000);
afterAll(() => browser?.close());

async function styleOf(css: string, html: string, property: string, options: Parameters<Browser["newPage"]>[0] = { colorScheme: "light" }) {
  const page = await browser.newPage(options);
  try {
    await page.setContent(`<!doctype html><style>${css}</style>${html}`);
    return await page.locator("#it").evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);
  } finally {
    await page.close();
  }
}

describe.runIf(existsSync(chromium.executablePath()))("a data-color-scheme region", () => {
  const LIGHT_TEXT = /^rgb\(2[0-4]\d, /;
  it("sets the text colour too, below the product's own classes and body rule", async () => {
    const css = await build("text-danger-fg text-fg");
    const page = await styleOf(css, '<p id="it">x</p>', "color");
    expect(page).not.toMatch(LIGHT_TEXT);
    expect(await styleOf(css, '<div data-color-scheme="dark"><p id="it">x</p></div>', "color")).toMatch(LIGHT_TEXT);
    expect(await styleOf(css, '<div data-color-scheme="dark"><div data-color-scheme="light"><p id="it">x</p></div></div>', "color")).toBe(page);
    const own = await styleOf(css, '<div data-color-scheme="dark"><p id="it" class="text-danger-fg">x</p></div>', "color");
    expect(await styleOf(css, '<p id="it" data-color-scheme="dark" class="text-danger-fg">x</p>', "color")).toBe(own);
    const branded = `${css}\n@layer base { body { color: rgb(1 2 3); } }`;
    expect(await styleOf(branded, '<body data-color-scheme="dark"><p id="it">x</p>', "color")).toBe("rgb(1, 2, 3)");
  });
});

describe.runIf(existsSync(chromium.executablePath()))("a component token set on a region", () => {
  const button = '<button id="it" data-slot="button" class="rounded-(--button-radius)">x</button>';
  const radius = (css: string, html: string) => styleOf(css, html, "border-top-left-radius");

  it("reaches the component, and the default still resolves where the component sits", async () => {
    const css = await build("rounded-(--button-radius)");
    const initial = await radius(css, button);
    expect(initial).not.toBe("0px");
    expect(await radius(css, `<div style="--button-radius: 3px">${button}</div>`)).toBe("3px");
    expect(await radius(css, `<div style="--button-radius: 3px"><section><div style="--button-gap: 1px">${button}</div></section></div>`)).toBe("3px");
    expect(await radius(css, `<div style="--button-gap: 1px">${button}</div>`)).toBe(initial);
    expect(await radius(css, `<div style="--radius-md: 5px">${button}</div>`)).toBe("5px");
  });

  it("keeps the project theme, the preview and the product's own rule working", async () => {
    const edited = source();
    edited.overrides["component.button.radius"] = "9px";
    const set = generateTokens(edited);
    const region = `<div style="--button-radius: 3px">${button}</div>`;
    const theme = await build("rounded-(--button-radius)", renderProjectCss(base, set));
    expect(await radius(theme, button)).toBe("9px");
    expect(await radius(theme, region)).toBe("3px");
    const preview = `${await build("rounded-(--button-radius)")}\n${previewCss(set)}`;
    expect(await radius(preview, button)).toBe("9px");
    expect(await radius(preview, region)).toBe("3px");
    const own = await build("rounded-(--button-radius)", '[data-slot="button"] { --button-radius: 7px; }');
    expect(await radius(own, region)).toBe("7px");
  });
});

describe.runIf(existsSync(chromium.executablePath()))("dark, motion-reduce and motion-safe variants", () => {
  let css: string;
  beforeAll(async () => {
    css = await build(classes);
  });

  const target = `<i class="${classes}"></i>`;
  async function read(options: { colorScheme: "light" | "dark"; reducedMotion: "reduce" | "no-preference" }, open = "", close = "") {
    const page = await browser.newPage(options);
    try {
      await page.setContent(`<style>${css}</style>${open}${target}${close}`);
      return await page.locator("i").evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          dark: style.opacity === "0.9", notDark: style.order === "2",
          reduced: style.zIndex === "20" && style.flexGrow === "2", safe: style.zIndex === "10" && style.flexGrow === "1",
        };
      });
    } finally {
      await page.close();
    }
  }

  it.each([
    ["light", "", "", false],
    ["dark", "", "", true],
    ["dark", '<div data-color-scheme="light">', "</div>", false],
    ["light", '<div data-color-scheme="dark">', "</div>", true],
    ["light", '<div data-color-scheme="dark"><div data-color-scheme="light">', "</div></div>", false],
    ["dark", '<div data-color-scheme="light"><div data-color-scheme="dark">', "</div></div>", true],
  ] as const)("system %s, %s", async (colorScheme, open, close, dark) => {
    expect(await read({ colorScheme, reducedMotion: "no-preference" }, open, close)).toMatchObject({ dark, notDark: !dark });
  });

  it.each([
    ["no-preference", "", "", false],
    ["reduce", "", "", true],
    ["no-preference", '<div data-motion="reduce">', "</div>", true],
    ["reduce", '<div data-motion="reduce">', "</div>", true],
  ] as const)("motion %s, %s", async (reducedMotion, open, close, reduced) => {
    expect(await read({ colorScheme: "light", reducedMotion }, open, close)).toMatchObject({ reduced, safe: !reduced });
  });
});
