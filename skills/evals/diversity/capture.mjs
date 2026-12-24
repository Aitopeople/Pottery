import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = resolve(fileURLToPath(new URL("../../..", import.meta.url)));

/** The same windows for every run. The first is the one the numbers come from. */
export const WINDOWS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844, hasTouch: true, isMobile: true },
  { name: "desktop-dark", width: 1440, height: 900, colorScheme: "dark" },
];

/** Reads the page as it stands: runs in the browser, so it uses nothing from this file. */
/* v8 ignore start */
export function readLayout() {
  const clear = (color) => color === "transparent" || /[,/]\s*0(?:\.0+)?%?\s*\)$/.test(color);
  const CONTROL = "button, a[href], input, select, textarea, [role=button], [role=tab], [role=slider], [role=switch]";
  const MEDIA = new Set(["IMG", "SVG", "CANVAS", "VIDEO", "IFRAME", "PICTURE"]);
  // Any CSS color as numbers, so a page's strongest button can be told from a quiet one.
  const brush = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgb = (color) => {
    brush.clearRect(0, 0, 1, 1);
    brush.fillStyle = color;
    brush.fillRect(0, 0, 1, 1);
    return [...brush.getImageData(0, 0, 1, 1).data];
  };
  const behind = (element) => {
    for (let at = element.parentElement; at; at = at.parentElement) if (!clear(getComputedStyle(at).backgroundColor)) return getComputedStyle(at).backgroundColor;
    return "white";
  };
  const stands = (element, color) => (clear(color) ? 0 : Math.hypot(...rgb(color).slice(0, 3).map((v, i) => v - rgb(behind(element))[i])) / 442);
  const read = (element, depth) => {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden" || element.getAttribute("aria-hidden") === "true" && !MEDIA.has(element.tagName.toUpperCase()) && !element.querySelector("svg, canvas, img, video")) return null;
    const box = element.getBoundingClientRect();
    const tag = element.tagName.toLowerCase();
    const media = MEDIA.has(element.tagName.toUpperCase());
    const control = element.matches(CONTROL);
    const parent = element.parentElement ? getComputedStyle(element.parentElement) : style;
    const edge = ["Top", "Right", "Bottom", "Left"].filter((side) => parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none" && !clear(style[`border${side}Color`])).length;
    const filled = !clear(style.backgroundColor) && style.backgroundColor !== parent.backgroundColor;
    const wide = box.width >= innerWidth * 0.98;
    const node = {
      tag,
      slot: element.dataset.slot,
      x: box.x + scrollX,
      y: box.y + scrollY,
      w: box.width,
      h: box.height,
      // A band across the whole window is a section, not a box.
      boxed: !wide && !media && (edge === 4 || filled || style.boxShadow !== "none"),
      kind: "group",
      size: 0,
      children: [],
    };
    const heading = /^h[1-6]$/.test(tag);
    const text = heading || [...element.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    if (control) Object.assign(node, { kind: "control", action: element.matches("button:not([role=combobox], [role=tab], [aria-haspopup]), a[href], [role=button]") && Boolean(element.textContent.trim()), filled: stands(element, style.backgroundColor) });
    else if (media) node.kind = box.width >= 40 && box.height >= 40 ? "media" : "icon";
    else if (style.backgroundImage.includes("url(")) node.kind = "media";
    if (text && node.kind === "group") node.kind = "text";
    if (text) {
      node.size = parseFloat(style.fontSize);
      // Where the words are, not the width of the block they are in.
      const range = document.createRange();
      range.selectNodeContents(element);
      const words = range.getBoundingClientRect();
      if (!node.boxed && !control && words.width) Object.assign(node, { x: words.x + scrollX, y: words.y + scrollY, w: words.width, h: words.height });
    }
    if (!control && !media && !text && depth < 40) node.children = [...element.children].map((child) => read(child, depth + 1)).filter(Boolean);
    return node;
  };
  const root = document.querySelector("#root") ?? document.body;
  const tree = read(root, 0);
  // A page that keeps its height and scrolls inside is as tall as its window.
  return { ...tree, x: 0, y: 0, w: innerWidth, h: Math.max(document.documentElement.scrollHeight, innerHeight) };
}
/* v8 ignore stop */

const freePort = () => new Promise((done, fail) => {
  const server = createServer().once("error", fail).listen(0, "127.0.0.1", () => {
    const { port } = server.address();
    server.close(() => done(port));
  });
});

export async function chromium() {
  const { chromium: browser, default: rest } = await import(pathToFileURL(createRequire(join(repo, "packages/dashboard/package.json")).resolve("playwright")).href);
  return browser ?? rest.chromium;
}

/** Opens a URL in every window: a picture of the first screen and of the whole page, the layout, and errors on the way. */
export async function captureUrl(browser, url, dest) {
  mkdirSync(dest, { recursive: true });
  const windows = {};
  for (const { name, width, height, ...options } of WINDOWS) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", locale: "ko-KR", timezoneId: "Asia/Seoul", ...options });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message.slice(0, 300)));
      await page.goto(url, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      // Walk down once, so what appears on scroll has appeared.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight && y < 20_000; y += innerHeight) {
          scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 80));
        }
        scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 400));
      });
      await page.screenshot({ path: join(dest, `${name}.png`) });
      await page.screenshot({ path: join(dest, `${name}-full.png`), fullPage: true });
      windows[name] = { viewport: { width, height }, errors, tree: await page.evaluate(readLayout) };
    } finally {
      await context.close();
    }
  }
  writeFileSync(join(dest, "layout.json"), JSON.stringify(windows));
  return windows;
}

/** Serves a built project and captures it. */
export async function captureProject(browser, project, dest) {
  const port = await freePort();
  const vite = createRequire(join(project, "package.json")).resolve("vite/package.json");
  const server = spawn(process.execPath, [join(vite, "../bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: project, stdio: "ignore" });
  try {
    const url = `http://127.0.0.1:${port}/`;
    for (let tries = 0; ; tries++) {
      if (await fetch(url).then((r) => r.ok, () => false)) break;
      if (tries > 100 || server.exitCode !== null) throw new Error("the built page did not start");
      await new Promise((r) => setTimeout(r, 100));
    }
    return await captureUrl(browser, url, dest);
  } finally {
    server.kill();
  }
}
