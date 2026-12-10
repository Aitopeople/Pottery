import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { setLocale } from "@ptry/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runFlow, runVerify, SETTLE } from "./verify.js";

// Slow: starts the example's dev server and Chromium, and renders a story under every condition.
// `pnpm test:slow` and CI run it; `pnpm test` does not.
const example = join(resolve(import.meta.dirname, "../../.."), "examples/order-table");

/** Playwright and its Chromium are optional; CI runs without them, so this renders only where they are installed. */
function chromiumInstalled(): boolean {
  try {
    const { chromium } = createRequire(import.meta.url)("playwright") as { chromium: { executablePath(): string } };
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
}

describe.runIf(chromiumInstalled())("SETTLE", () => {
  it("waits for time-based animations but not for scroll-timeline ones", { timeout: 60_000 }, async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      // A 300 ms fade, and two reveals on view() timelines below the fold that stay "running" until scrolled.
      await page.setContent(`<style>
        @keyframes reveal { from { opacity: 0 } to { opacity: 1 } } @keyframes fade { from { opacity: 0 } to { opacity: 1 } }
        .r { animation: reveal linear both; animation-timeline: view(); animation-range: entry 0% entry 100%; height: 200px }
        h1 { animation: fade 300ms both }
      </style><h1>Hello</h1><div style="height:1200px"></div><div class="r">a</div><div class="r">b</div>`);
      const start = performance.now();
      await page.evaluate(SETTLE);
      const took = performance.now() - start;
      expect(await page.evaluate(() => getComputedStyle(document.querySelector("h1")!).opacity)).toBe("1");
      // Before the filter this ran out the 1.5 s deadline every time.
      expect(took).toBeLessThan(1_000);
    } finally {
      await browser.close();
    }
  });
});

describe.runIf(chromiumInstalled())("a flow's scroll step", () => {
  const PAGE = `<body style="margin:0"><div style="height:1500px"></div><h2 style="margin:0">Pricing</h2><div style="height:3000px"></div>
    <section role="region" aria-label="Plans" style="height:200px;overflow:auto"><div style="height:2000px"></div></section></body>`;
  const HIJACK = `<script>addEventListener("wheel", (e) => e.preventDefault(), { passive: false });</script>`;
  let browser: import("playwright").Browser;
  let page: import("playwright").Page;
  beforeAll(async () => {
    setLocale("en");
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  });
  afterAll(() => browser?.close());

  // setContent keeps the scroll position of the document before it.
  const load = async (html: string) => (await page.setContent(html), await page.evaluate(() => scrollTo(0, 0)));
  const scrollY = () => page.evaluate(() => Math.round(scrollY));
  const max = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);

  it("jumps to the bottom, a share of the range, a position and an element", { timeout: 30_000 }, async () => {
    await load(PAGE);
    expect(await runFlow(page, [{ scroll: { to: "bottom" } }], false)).toBeNull();
    expect(await scrollY()).toBe(await max());
    expect(await runFlow(page, [{ scroll: { to: { progress: 0.5 } } }], false)).toBeNull();
    expect(await scrollY()).toBe(Math.round((await max()) / 2));
    expect(await runFlow(page, [{ scroll: { to: { y: 700 } } }], false)).toBeNull();
    expect(await scrollY()).toBe(700);
    expect(await runFlow(page, [{ scroll: { to: { role: "heading", name: "Pricing" } } }], false)).toBeNull();
    expect(await scrollY()).toBe(1500);
    expect(await page.evaluate(() => document.querySelector("[data-pottery-scroll]"))).toBeNull();
  });

  it("scrolls with the wheel and the keyboard", { timeout: 30_000 }, async () => {
    await load(PAGE);
    expect(await runFlow(page, [{ scroll: { to: "bottom", by: "wheel" } }], false)).toBeNull();
    expect(await scrollY()).toBe(await max());
    expect(await runFlow(page, [{ scroll: { to: "top", by: "keyboard" } }], false)).toBeNull();
    expect(await scrollY()).toBe(0);
    expect(await runFlow(page, [{ scroll: { to: { role: "heading", name: "Pricing" }, by: "keyboard" } }], false)).toBeNull();
    expect(await scrollY()).toBeGreaterThanOrEqual(1500);
  });

  it("scrolls an element instead of the page", { timeout: 30_000 }, async () => {
    await load(PAGE);
    expect(await runFlow(page, [{ scroll: { to: { role: "region", name: "Plans" } } }, { scroll: { to: "bottom", by: "wheel", within: { role: "region", name: "Plans" } } }], false)).toBeNull();
    const before = await scrollY();
    expect(await page.evaluate(() => document.querySelector("section")!.scrollTop)).toBe(1800);
    expect(await runFlow(page, [{ scroll: { to: "top", by: "keyboard", within: { role: "region", name: "Plans" } } }], false)).toBeNull();
    expect(await page.evaluate(() => document.querySelector("section")!.scrollTop)).toBe(0);
    expect(await scrollY()).toBe(before);
  });

  it("reports a wheel that does not move the page", { timeout: 30_000 }, async () => {
    await load(PAGE + HIJACK);
    const finding = await runFlow(page, [{ scroll: { to: "bottom", by: "wheel" } }], false);
    expect(finding).toMatchObject({ kind: "flow", severity: "error" });
    expect(finding!.message).toMatch(/^step 1 \(scroll to bottom \(wheel\)\): the page did not move under the wheel at 0px of \d+px/);
    // A jump still gets there: the state can be checked even when the input is taken.
    expect(await runFlow(page, [{ scroll: { to: "bottom" } }], false)).toBeNull();
  });
});

describe.runIf(chromiumInstalled())("a flow's pointer step", () => {
  // A card that counts the pointer's moves over it and remembers where the last one was, and a page that notes the pointer leaving.
  const PAGE = `<style>article:hover { color: rgb(255, 0, 0) }</style><body style="margin:0"><div style="height:1400px"></div>
    <article aria-label="Pro plan" style="width:400px;height:200px;margin-left:100px;background:#eee"></article><div style="height:1400px"></div>
    <script>{
      // In a block: setContent writes into the same window, where a second top-level const would not parse.
      window.seen = { moves: 0, last: null, left: 0, type: null };
      const card = document.querySelector("article");
      card.addEventListener("pointermove", (e) => { const r = card.getBoundingClientRect(); seen.moves++; seen.type = e.pointerType; seen.last = [Math.round(((e.clientX - r.left) / r.width) * 100), Math.round(((e.clientY - r.top) / r.height) * 100)]; });
      document.documentElement.addEventListener("pointerleave", () => seen.left++);
    }</script></body>`;
  let browser: import("playwright").Browser;
  let page: import("playwright").Page;
  beforeAll(async () => {
    setLocale("en");
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    browser = await chromium.launch();
  });
  afterAll(() => browser?.close());
  const seen = () => page.evaluate(() => (window as unknown as { seen: { moves: number; last: [number, number] | null; left: number; type: string | null } }).seen);
  // The style a hovered card gets (`matches(":hover")` does not answer from an evaluate).
  const hovered = () => page.evaluate(() => getComputedStyle(document.querySelector("article")!).color === "rgb(255, 0, 0)");
  // A page of its own for each test: a mouse moved before setContent replaces the document gets pointermove
  // afterwards but no pointerout or pointerleave (seen in Chromium; verify loads pages by navigation).
  const load = async () => {
    page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(PAGE);
  };

  it("brings an element into view and moves the real mouse across it, then off the page", { timeout: 30_000 }, async () => {
    await load();
    const across = { pointer: { to: { role: "article", name: "Pro plan", at: [0.9, 0.5] as [number, number] }, via: [{ role: "article", name: "Pro plan", at: [0.1, 0.5] as [number, number] }] } };
    expect(await runFlow(page, [across], false)).toBeNull();
    const after = await seen();
    // Below the fold at first: the step scrolled it into view. Eight moves across it, ending at 90% of its width.
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(500);
    expect(after.type).toBe("mouse");
    expect(after.moves).toBeGreaterThanOrEqual(8);
    expect(after.last).toEqual([90, 50]);
    expect(await hovered()).toBe(true);
    expect(await runFlow(page, [{ pointer: "leave" }], false)).toBeNull();
    expect((await seen()).left).toBe(1);
    expect(await hovered()).toBe(false);
    // A point of the viewport: the middle of an 800×600 window is over the card once it is centred.
    expect(await runFlow(page, [{ pointer: { to: { x: 0.5, y: 0.5 } } }], false)).toBeNull();
    expect(await hovered()).toBe(true);
  });

  it("does nothing under touch input", { timeout: 30_000 }, async () => {
    await load();
    expect(await runFlow(page, [{ pointer: { to: { role: "article", name: "Pro plan" } } }], true)).toBeNull();
    expect((await seen()).moves).toBe(0);
  });
});

describe.runIf(chromiumInstalled())("runVerify in a browser", () => {
  it("renders a story under every condition, with a screenshot each, and reports what it found", { timeout: 180_000 }, async () => {
    const id = "src/components/ui/button.stories.tsx::Primary";
    const report = await runVerify({ root: example, targets: [id] });
    expect(report.targets).toEqual([id]);
    expect(report.runs).toHaveLength(report.conditions.length);
    for (const run of report.runs) {
      expect(run.findings.filter((f) => f.kind === "render" || f.kind === "exception"), run.condition).toEqual([]);
      expect(existsSync(join(example, run.screenshot))).toBe(true);
    }
    expect(existsSync(join(example, report.output, "report.json"))).toBe(true);
  });

  it("plays a story's flow in every condition and checks where it leads", { timeout: 180_000 }, async () => {
    // RowActions clicks (taps, under touch) a row's actions button by its name in the page's language,
    // then waits for a menu item: a flow that did not open the menu is reported as a flow error.
    const id = "src/pages/order-table.stories.tsx::RowActions";
    const report = await runVerify({ root: example, targets: [id] });
    expect(report.runs).toHaveLength(report.conditions.length);
    for (const run of report.runs) expect(run.findings.filter((f) => f.severity === "error"), run.condition).toEqual([]);
  });
});
