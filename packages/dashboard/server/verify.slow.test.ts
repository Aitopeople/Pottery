// The HTTP server serves the compiled SPA alongside its own module.
import { startDashboard, type DashboardServer } from "../dist/server/index.js";
import { cpSync, existsSync, readFileSync } from "node:fs";
import { testRun } from "../../../scripts/test-temp.mjs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { setLocale } from "@ptry/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDashboard, runVerify } from "../test/verify.js";
import { AXE_RUN, verifyInto, runFlow, SETTLE } from "./verify.js";
import { readTransitions, transitionContext, type TransitionRecord, WATCH_TRANSITIONS } from "./view-transition.js";

// Slow: starts the example's dev server and Chromium, and renders a story under every condition.
// `pnpm test:slow` and CI run it; `pnpm test` does not.
const example = join(resolve(import.meta.dirname, "../../.."), "tests/consumer");

/** Playwright and its Chromium are optional; CI explicitly installs Chromium on Linux with Node 26. */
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

describe.runIf(chromiumInstalled())("AXE_RUN", () => {
  it("skips Base UI's focus guards in aria-hidden-focus, and nothing else", { timeout: 60_000 }, async () => {
    const require = createRequire(import.meta.url);
    const { chromium } = require("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(`<!doctype html><html lang="en"><title>Guards</title>
        <span data-base-ui-focus-guard aria-hidden="true" tabindex="0"></span><span id="other" aria-hidden="true" tabindex="0"></span>`);
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const found = await page.evaluate<{ id: string; nodes: string[] }[]>(AXE_RUN);
      expect(found.map((v) => [v.id, v.nodes])).toEqual([["aria-hidden-focus", ["#other"]]]);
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

  it("rejects a keyboard flow targeting a visible but unfocused or unselected tab", async () => {
    await load('<button role="tab" aria-selected="true">Monday</button><button role="tab" aria-selected="false">Tuesday</button>');
    const expected = { role: "tab", name: "Tuesday", selected: true };
    const wrongFocus = await runFlow(page, [{ press: "Tab" }, { expectFocus: expected }], false);
    expect(wrongFocus?.message).toContain("unexpected focus");
    const wrongSelection = await runFlow(page, [{ press: "Tab" }, { expectFocus: expected }], false);
    expect(wrongSelection?.message).toContain("unexpected selection");
  });

  it("checks actual values, checkbox states and expansion at the focused control", async () => {
    await load('<input aria-label="Draft" value="kept"><input type="checkbox" aria-label="One"><button aria-expanded="false">More</button>');
    const draft = { role: "textbox", name: "Draft" };
    const box = { role: "checkbox", name: "One" };
    const more = { role: "button", name: "More" };
    expect(await runFlow(page, [{ press: "Tab" }, { expectFocus: { ...draft, value: "kept" } }], false)).toBeNull();
    expect((await runFlow(page, [{ expectFocus: { ...draft, value: "" } }], false))?.message).toContain("unexpected value");
    expect(await runFlow(page, [{ press: "Tab" }, { press: "Space" }, { expectFocus: { ...box, checked: true } }], false)).toBeNull();
    expect((await runFlow(page, [{ expectFocus: { ...box, checked: false } }], false))?.message).toContain("unexpected checked");
    expect(await runFlow(page, [{ press: "Tab" }, { expectFocus: { ...more, expanded: false } }], false)).toBeNull();
    expect((await runFlow(page, [{ expectFocus: { ...more, expanded: true } }], false))?.message).toContain("unexpected expansion");
  });

  it("distinguishes a pressed toggle, a mixed selection and a button with no toggle state", async () => {
    await load('<button aria-pressed="false" onclick="this.setAttribute(\'aria-pressed\',\'true\')">Bold</button><button aria-pressed="mixed">Group</button><button>Plain</button>');
    const bold = { role: "button", name: "Bold", pressed: true };
    expect((await runFlow(page, [{ press: "Tab" }, { expectFocus: bold }], false))?.message).toContain("unexpected pressed state");
    expect(await runFlow(page, [{ press: "Space" }, { expectFocus: bold }], false)).toBeNull();
    expect(await runFlow(page, [{ press: "Tab" }, { expectFocus: { role: "button", name: "Group", pressed: "mixed" } }], false)).toBeNull();
    const plain = { role: "button", name: "Plain", pressed: false };
    expect((await runFlow(page, [{ press: "Tab" }, { expectFocus: plain }], false))?.message).toContain("unexpected pressed state");
  });

  it("waits for the exiting dialog before resolving a same-name trigger and still rejects permanent duplicates", async () => {
    const trigger = { role: "button", name: "Discard" };
    await load(`
      <style>@keyframes leave {to {opacity:0}}</style>
      <button id="trigger">Discard</button>
      <div role="alertdialog" onanimationend="this.remove(); document.querySelector('#trigger').focus()">
        <button onkeydown="if(event.key==='Escape') this.parentNode.style.animation='leave 180ms'">Cancel</button>
        <button>Discard</button>
      </div>
    `);
    expect(await runFlow(page, [
      { press: "Tab" }, { press: "Tab" }, { expectFocus: { role: "button", name: "Cancel" } },
      { press: "Escape" }, { expectFocus: trigger },
    ], false)).toBeNull();
    await load("<button>Discard</button><button>Discard</button>");
    expect((await runFlow(page, [{ press: "Tab" }, { expectFocus: trigger }], false))?.message).toContain("strict mode");
  });

  it("cannot certify an unreachable scroll edge on a non-scrolling or stuck viewport", async () => {
    const viewport = { role: "region", name: "Panel", scrollEdge: "bottom" as const };
    await load('<section aria-label="Panel" tabindex="0">Short</section>');
    expect((await runFlow(page, [{ press: "Tab" }, { expectFocus: viewport }], false))?.message).toContain("no vertical scroll range");
    await load('<section aria-label="Panel" tabindex="0" style="overflow:auto;height:90px"><div style="height:600px"></div></section>');
    expect((await runFlow(page, [{ press: "Tab" }, { expectFocus: viewport }], false))?.message).toContain("scroll did not reach bottom");
    expect(await runFlow(page, [{ press: "End" }, { expectFocus: viewport }], false)).toBeNull();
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

describe.runIf(chromiumInstalled())("view transitions", () => {
  // Two "pages" swapped by a button, which goes with the old one. The new page fades in and rises; a named card stays put.
  const PAGE = (o: { rise?: string; focus?: boolean; clash?: boolean } = {}) => `<style>
      :root { --transition-duration-slow: 300ms; }
      @keyframes rise { from { opacity: 0; translate: 0 ${o.rise ?? "24px"}; } }
      ::view-transition-new(root) { animation: 200ms ease-out both rise; }
      .card { view-transition-name: card; position: absolute; left: 20px; top: 120px; width: 100px; height: 60px; background: teal; }
      ${o.clash ? ".twin { view-transition-name: card; }" : ""}
    </style><body><h1 tabindex="-1">Overview</h1><button>Orders</button><div class="card"></div><div class="twin"></div>
    <script>{
      document.querySelector("button").addEventListener("click", (e) => {
        const button = e.currentTarget;
        document.startViewTransition(() => { document.querySelector("h1").textContent = "Orders"; button.remove(); ${o.focus === false ? "" : 'document.querySelector("h1").focus();'} });
      });
    }</script></body>`;
  let browser: import("playwright").Browser;
  beforeAll(async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    browser = await chromium.launch();
  });
  afterAll(() => browser?.close());
  const open = async (html: string, options: { reducedMotion?: "reduce"; hold?: boolean } = {}) => {
    const context = await browser.newContext({ viewport: { width: 800, height: 600 }, reducedMotion: options.reducedMotion ?? "no-preference" });
    await context.addInitScript(WATCH_TRANSITIONS);
    if (options.hold) await context.addInitScript("window.__POTTERY_VT_HOLD__ = true;");
    const page = await context.newPage();
    // By navigation, as verify opens a page: init scripts run before the page's own.
    await page.route("http://fixture.test/", (route) => route.fulfill({ contentType: "text/html", body: html }));
    await page.goto("http://fixture.test/");
    return page;
  };
  const pseudos = (records: TransitionRecord[], pick: (a: TransitionRecord["animations"][number]) => boolean) => [...new Set(records.flatMap((r) => r.animations.filter(pick).map((a) => a.pseudo)))].sort();

  it("records each transition's animations, which of them move, how long they run, and where focus ends up", { timeout: 60_000 }, async () => {
    const page = await open(PAGE());
    expect(await readTransitions(page)).toEqual([]);
    await page.getByRole("button", { name: "Orders" }).click();
    const records = await readTransitions(page);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ ready: true, done: true, error: null });
    // The new page rises (translate), the groups stay where they are, the old page only fades.
    expect(pseudos(records, (a) => a.moves)).toEqual(["::view-transition-new(root)"]);
    expect(pseudos(records, () => true)).toEqual(expect.arrayContaining(["::view-transition-group(card)", "::view-transition-group(root)", "::view-transition-new(root)", "::view-transition-old(root)"]));
    expect(Math.max(...records[0].animations.map((a) => a.endMs))).toBe(250);
    expect(records[0].animations.find((a) => a.pseudo === "::view-transition-new(root)")!.endMs).toBe(200);
    expect(await transitionContext(page)).toEqual({ reduced: false, slowMs: 300, focus: null });
  });

  it("sees an offset of 0 as no movement, reduced motion from the system or the page, and focus left on the body", { timeout: 60_000 }, async () => {
    const still = await open(PAGE({ rise: "0px", focus: false }), { reducedMotion: "reduce" });
    await still.getByRole("button", { name: "Orders" }).click();
    expect(pseudos(await readTransitions(still), (a) => a.moves)).toEqual([]);
    expect(await transitionContext(still)).toEqual({ reduced: true, slowMs: 300, focus: "body" });
    const attr = await open(PAGE());
    await attr.evaluate(() => document.documentElement.setAttribute("data-motion", "reduce"));
    expect((await transitionContext(attr)).reduced).toBe(true);
  });

  it("records a transition the browser refuses for a name used twice", { timeout: 60_000 }, async () => {
    const page = await open(PAGE({ clash: true }));
    await page.getByRole("button", { name: "Orders" }).click();
    const [record] = await readTransitions(page);
    expect(record).toMatchObject({ ready: false, done: true });
    expect(record.error!.name).toBe("InvalidStateError");
  });

  it("holds a transition part-way for a still, and lets it go", { timeout: 60_000 }, async () => {
    const page = await open(PAGE(), { hold: true });
    await page.getByRole("button", { name: "Orders" }).click();
    await page.waitForFunction("!!window.__POTTERY_VT_HELD__");
    await page.evaluate("window.__POTTERY_VT_HELD__.seek(0.5)");
    const opacity = () => page.evaluate(() => Number(getComputedStyle(document.documentElement, "::view-transition-new(root)").opacity));
    const half = await opacity();
    expect(half).toBeGreaterThan(0.2);
    expect(half).toBeLessThan(1);
    // Held: a quarter of a second later it has not moved on.
    await page.waitForTimeout(250);
    expect(await opacity()).toBe(half);
    expect((await page.evaluate<TransitionRecord[]>("window.__POTTERY_VT__"))[0].done).toBe(false);
    await page.evaluate("window.__POTTERY_VT_HELD__.release()");
    expect((await readTransitions(page))[0].done).toBe(true);
  });
});

describe.runIf(chromiumInstalled())("runVerify in a browser", () => {
  it.each([["grid.review-tracks", 10], ["stack.wrapping", 6]] as const)(
    "runs the full %s story and condition matrix", { timeout: 120000 }, async (caseId, count) => {
      const copy = testRun("system");
      try {
        const report = await verifyInto({ root: example, caseId }, copy.dir);
        expect(report.runs).toHaveLength(count);
        const failures = report.runs.filter(run => !run.caseResults?.some(result =>
          result.checkId === caseId + ".auto" && result.status === "passed"));
        expect(failures.map(({ target, condition, caseResults }) => ({ target, condition, caseResults }))).toEqual([]);
      } finally { copy.close(); }
    });
  it("shares clean development conditions across scopes while running only the missing conditions", { timeout: 90000 }, async () => {
    const copy = testRun("system");
    const id = "src/components/ui/card.stories.tsx::Comparison";
    const options = { root: example, targets: [id], reuse: "development-v1" };
    try {
      const initial = await verifyInto({ ...options, conditions: ["baseline"] }, copy.dir);
      expect(initial.reuse).toEqual({ rendered: 1, reused: 0 });
      expect(initial.runs[0].caseResults).toMatchObject([{ checkId: "card.rows.auto", status: "passed" }]);
      const review = await verifyInto({ ...options, conditions: ["baseline", "viewport:360 input:touch"] }, copy.dir);
      expect(review.reuse).toEqual({ rendered: 1, reused: 1 });
      const repeated = await verifyInto({ ...options, conditions: ["baseline", "viewport:360 input:touch"] }, copy.dir);
      expect(repeated.reuse).toEqual({ rendered: 0, reused: 2 });
      expect(repeated.runs.map(r => r.caseResults?.[0].status)).toEqual(["passed", "passed"]);
    } finally {
      copy.close();
    }
  });
  it("resumes a cancelled checkpoint without rendering the same clean evidence again", { timeout: 90000 }, async () => {
    const copy = testRun("system");
    const id = "src/components/ui/button.stories.tsx::Primary";
    const options = { root: example, targets: [id], conditions: ["baseline"], resume: "fixed-button-v1" };
    try {
      await expect(verifyInto({ ...options, onRender() { throw new Error("cancel example"); } }, copy.dir))
        .rejects.toThrow("cancel example");
      const observed: string[] = [];
      const report = await verifyInto({ ...options, onRender(run) { observed.push(run.target); } }, copy.dir);
      expect(report.reuse).toEqual({ rendered: 0, reused: 1 });
      expect(observed).toEqual([]);
      expect(existsSync(join(copy.dir, report.runs[0].screenshot))).toBe(true);
      expect(report.coverage?.conditions[0]).toMatchObject({ executed: 0, reused: 1, missing: 0 });
      const changed = await verifyInto({ ...options, conditions: ["lang:ko"] }, copy.dir);
      expect(changed.reuse).toEqual({ rendered: 1, reused: 0 });
      expect(existsSync(join(copy.dir, report.runs[0].screenshot))).toBe(true);
    } finally { copy.close(); }
  });

  it("distinguishes an intermediate zoom failure from a root font observation", { timeout: 120_000 }, async () => {
    const root = resolve(import.meta.dirname, "../test/fixtures/immersive");
    const targets = ["Intermediate", "RootOnly", "Default"].map(name => "src/plain.stories.tsx::" + name);
    const report = await runVerify({ root, targets, stress: true, conditions: ["browserZoom:2", "textScale:2"] });
    expect(report.summary).toMatchObject({ errors: 1, observations: 1, runs: 6 });
    expect(report.runs.filter(r => r.findings.length)).toMatchObject([{
      target: targets[0], condition: "browserZoom:2", findings: [{ kind: "overflow", message: expect.stringContaining("175%") }],
    }]);
    expect(report.runs.filter(r => r.observations?.length)).toMatchObject([{
      target: targets[1], condition: "textScale:2", findings: [], observations: [{ kind: "overflow" }],
    }]);
  });

  it("renders a story under every condition, with a screenshot each, and reports what it found", { timeout: 180_000 }, async () => {
    const id = "src/components/ui/button.stories.tsx::Primary";
    const report = await runVerify({ root: example, targets: [id] });
    expect(report.targets).toEqual([id]);
    const zoomed = report.runs.find(r => r.condition === "browserZoom:2")!;
    expect(zoomed.zoom?.map(z => z.percent)).toEqual([100, 110, 125, 150, 175, 200]);
    expect(zoomed.zoom?.at(-1)).toMatchObject({ width: 640, height: 450, dpr: 2 });
    expect(readFileSync(join(report.root, zoomed.screenshot)).readUInt32BE(16)).toBe(1280);
    expect(report.runs.some(r => r.observations)).toBe(false);
    // Primary also opts into compact density, outside the untagged matrix.
    expect(report.runs.map(r => r.condition).sort()).toEqual([...report.conditions, "density:compact"].sort());
    for (const run of report.runs) {
      expect(run.findings.filter((f) => f.kind === "render" || f.kind === "exception"), run.condition).toEqual([]);
      expect(existsSync(join(report.root, run.screenshot))).toBe(true);
    }
    expect(existsSync(join(report.root, report.output, "report.json"))).toBe(true);
  });

  it("checks only matching stories when reflow is the sole condition", { timeout: 60_000 }, async () => {
    const condition = "viewport:360 input:touch textScale:2 lang:ko";
    const tagged = "src/components/ui/attachment.stories.tsx::Removable";
    const portal = "src/components/ui/command.stories.tsx::Dialog";
    const rendered: string[] = [];
    const report = await runVerify({ root: example, targets: [tagged, portal], conditions: [condition],
      onRender(snapshot) {
        rendered.push(snapshot.target);
        snapshot.findings.push({ kind: "flow", severity: "error", message: "only on the copy" });
      },
    });
    expect(rendered).toEqual([tagged]);
    expect(report.runs[0].observations).toEqual([]);
    expect(report.runs.map((r) => [r.target, r.condition])).toEqual([[tagged, condition]]);
    expect(report.coverage).toMatchObject({
      selected: 2, untested: [portal], conditions: [
        { label: condition, tag: "reflow", eligible: 1, executed: 1, withoutTag: 1, missing: 0, unavailable: false },
      ],
    });
    expect(report.runs[0].findings).toEqual([]);
  });

  it("rejects unmatched explicit targets and an empty tagged run", { timeout: 60_000 }, async () => {
    const portal = "src/components/ui/command.stories.tsx::Dialog";
    await expect(runVerify({ root: example, targets: [portal, "missing"] })).rejects.toMatchObject({ reason: "no-targets", detail: "missing" });
    await expect(runVerify({ root: example, targets: [portal], conditions: ["fake"] })).rejects.toMatchObject({ reason: "no-conditions" });
    await expect(runVerify({ root: example, targets: [portal], conditions: ["viewport:360 input:touch textScale:2 lang:ko"] }))
      .rejects.toMatchObject({ reason: "no-conditions" });
  });

  it("plays a story's flow in every condition and checks where it leads", { timeout: 180_000 }, async () => {
    // RowActions clicks (taps, under touch) a row's actions button by its name in the page's language,
    // then waits for a menu item: a flow that did not open the menu is reported as a flow error.
    const id = "src/pages/probe.stories.tsx::RowActions";
    const report = await runVerify({ root: example, targets: [id] });
    // A page story also runs with only the page's language set, which `conditions` leaves out like every tagged one.
    expect(report.runs.map((r) => r.condition).sort()).toEqual([...report.conditions, "lang:page"].sort());
    for (const run of report.runs) expect(run.findings.filter((f) => f.severity === "error"), run.condition).toEqual([]);
  });
});

// Exercise the live editor against a disposable copy. Never write into the example or the shared theme.
it.runIf(chromiumInstalled())("edits, resets and persists only validated dashboard changes", { timeout: 90_000 }, async () => {
  const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
  const copy = testRun("dashboard");
  const dir = copy.dir;
  const root = join(dir, "tests/consumer");
  const system = join(dir, "design-system");
  const overrides = join(system, "tokens/overrides.json");
  let browser: import("playwright").Browser | undefined;
  let server: DashboardServer | undefined;
  try {
    browser = await chromium.launch();
    for (const file of ["tokens", "registry", "dist/tokens.css", "package.json"]) {
      cpSync(resolve(example, "../../design-system", file), join(system, file), { recursive: true });
    }
    for (const file of ["package.json", "pottery.config.ts", "vite.config.ts", "tsconfig.json", ".pottery/preview.tsx",
      "src/styles/global.css", "src/lib/utils.ts", "src/lib/sample.ts", "src/lib/pottery-icons.tsx",
      "src/components/ui/button.tsx", "src/components/ui/button.stories.tsx"]) {
      cpSync(join(example, file), join(root, file), { recursive: true });
    }
    const original = readFileSync(overrides, "utf8");
    server = await startDashboard({ root, port: 13000 + 2 * Math.floor(Math.random() * 300) });
    const page = await browser.newPage({ locale: "en-US" });
    page.setDefaultTimeout(15_000);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(server.url + "#components/" + encodeURIComponent("src/components/ui/button.stories.tsx::Primary"));
    const token = await page.locator('meta[name="pottery-token"]').getAttribute("content");
    for (const route of ["preview", "apply"]) {
      for (const edits of [{ "spacing.control-md": "0px" }, { "font-weight.medium": "heavy" }]) {
        const result = await page.request.post(new URL("/api/tokens/" + route, server.url).href, {
          headers: { "x-pottery-token": token! }, data: { edits },
        });
        expect(result.status()).toBe(400);
        expect(readFileSync(overrides, "utf8")).toEqual(original);
      }
    }
    const button = page.frameLocator("iframe").first().getByRole("button").first();
    const second = page.frameLocator("iframe").nth(1).getByRole("button").first();
    const compare = page.getByRole("button", { name: "Compare light and dark modes" });
    const scheme = (target: typeof button) => target.evaluate(el => el.ownerDocument.documentElement.dataset.colorScheme);
    // Loading the preview document and rendering a story are separate from applying an edit.
    await button.waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect.poll(() => scheme(button)).toBe("dark");
    await compare.click();
    await expect.poll(() => scheme(button)).toBe("light");
    await second.waitFor({ state: "visible" });
    await expect.poll(() => scheme(second)).toBe("dark");
    const size = page.locator(".prop-row").filter({ has: page.getByText("size", { exact: true }) });
    const height = () => button.evaluate(el => getComputedStyle(el).height);
    await size.locator(".select-trigger").click();
    await page.getByRole("option", { name: "lg", exact: true }).click();
    await expect.poll(height).toBe("40px");
    await expect.poll(() => second.evaluate(el => getComputedStyle(el).height)).toBe("40px");
    await size.locator(".arg-original button").press("Enter");
    await expect.poll(height).toBe("36px");
    await page.getByRole("tab", { name: "Props" }).press("End");
    expect(await page.getByRole("tab", { name: "Tokens" }).evaluate(el => el === document.activeElement && el.getAttribute("aria-selected") === "true")).toBe(true);
    const radius = page.locator(".component-token").filter({ hasText: "component.button.radius" });
    await radius.locator(".select-trigger").click();
    await page.getByRole("option", { name: /lg .*8px/ }).click();
    const curve = () => button.evaluate(el => getComputedStyle(el).borderRadius);
    const curves = () => Promise.all([curve(), second.evaluate(el => getComputedStyle(el).borderRadius)]);
    await expect.poll(curves).toEqual(["8px", "8px"]);
    const originalSwitch = page.getByRole("switch", { name: "Show original values" });
    await originalSwitch.click();
    await expect.poll(curves).toEqual(["6px", "6px"]);
    await originalSwitch.click();
    await expect.poll(curves).toEqual(["8px", "8px"]);
    await compare.click();
    await expect.poll(() => scheme(button)).toBe("dark");
    await expect.poll(curve).toBe("8px");
    expect(readFileSync(overrides, "utf8")).toEqual(original);
    const saved = page.waitForResponse(r => r.url().endsWith("/api/tokens/apply"));
    await page.locator(".editor-foot .primary").click();
    expect((await saved).status()).toBe(200);
    await page.reload();
    await button.waitFor({ state: "visible" });
    await expect.poll(curve).toBe("8px");
    expect(JSON.parse(readFileSync(overrides, "utf8"))["component.button.radius"]).toBe("{radius.lg}");
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(server.url + "#changes");
    const detail = page.locator(".change-preview-card");
    await detail.getByRole("button", { name: "Compare light and dark modes" }).click();
    await detail.locator("iframe").nth(1).waitFor();
    const clearance = () => detail.evaluate(el => {
      const preview = el.querySelector(".frame-wrap")!.getBoundingClientRect();
      return el.nextElementSibling!.getBoundingClientRect().top - preview.bottom;
    });
    expect(await clearance()).toBeGreaterThanOrEqual(0);
    expect(errors).toEqual([]);
  } finally {
    await closeDashboard(copy, browser?.close(), server?.close());
  }
});
