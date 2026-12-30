import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Browser, Page } from "playwright";
import type { VerifyFinding } from "./verify.js";
import { runFlow } from "./verify.js";

const source = readFileSync(new URL("../runtime/layout.js", import.meta.url), "utf8");
// Await module evaluation in the browser. Inserting an inline module tag
// can return before its exports are available on a newly written document.
const browserModule = (code: string) => `import("data:text/javascript;base64,${Buffer.from(code).toString("base64")}")`;
const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");

describe.runIf(existsSync(chromium.executablePath()))("rendered layout contracts", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 360, height: 280 } });
  });
  afterAll(() => browser?.close());

  it("counts button styles and row borders only on request without reporting labels or affecting findings", async () => {
    await page.setContent(`<main id="root"><ul><li>
      <button data-slot="button" data-variant="secondary" style="border:none">Private name</button>
      <button data-slot="button" data-unstyled style="border:1px solid red" aria-pressed="true">Another</button>
      </li></ul><button data-slot="button" data-variant="custom" style="border:0" data-icon-only>One</button>
      <header style="display:flex;gap:4px 12px"><button style="width:44px;height:36px;padding:0"><svg width="16" height="16" aria-hidden="true"></svg>Local</button>
      <button hidden><svg width="55" height="55"></svg></button></header><div hidden><button data-slot="button">Hidden</button></div></main>`);
    await page.addScriptTag({ type: "module", content: source + `
      window.samples = [];
      window.ask = setupLayoutLab(r => window.samples.push(r), () => "active");
      window.ask({type:"pottery:lab", id:"active", revision:"base"});
    ` });
    await page.waitForFunction("window.samples?.length");
    const base = await page.evaluate("window.samples[0]") as { count: number };
    expect(base).not.toHaveProperty("buttons");
    expect(base).not.toHaveProperty("composition");
    await page.evaluate("window.ask({type:'pottery:lab', id:'active', revision:'on', buttons:true})");
    await page.waitForFunction("window.samples.at(-1).buttons");
    const report = await page.evaluate("window.samples.at(-1)");
    expect(report).toMatchObject({ count: base.count, buttons: {
      groups: [{ variant: "secondary", total: 1, rows: 1 }, { variant: "unstyled", total: 1, rows: 1 },
        { variant: "custom", total: 1, rows: 0 }], bordered: 1, rowBorders: 1, pressed: 1, icons: 1,
    } });
    expect(JSON.stringify(report)).not.toContain("Private name");
    await page.locator("[aria-pressed]").evaluate(el => el.setAttribute("aria-pressed", "false"));
    await page.waitForFunction("window.samples.at(-1).buttons.pressed === 0");
    await page.evaluate("window.ask({type:'pottery:lab',id:'active',revision:'regions',composition:true})");
    await page.waitForFunction("window.samples.at(-1).composition");
    const observed = await page.evaluate("window.samples.at(-1)");
    expect(observed).toMatchObject({ count: base.count, composition: {
      partial: false, regions: [{ area: "header", row: 4, column: 12 }],
      icons: [{ area: "header", size: 16, target: 36, count: 1 }],
    } });
    expect(JSON.stringify(observed)).not.toContain("Private name");
    await page.locator("header svg").first().evaluate(el => el.setAttribute("width", "20"));
    await page.waitForFunction("window.samples.at(-1).composition.icons[0].size === 20");
    await page.locator("header").evaluate(el => {
      document.documentElement.style.setProperty("--spacing-icon-lg", "1.25rem");
      el.innerHTML = '<button data-slot="button" style="width:44px;height:44px;padding:0"><span data-slot="button-surface" style="display:inline-flex;width:36px;height:36px"><svg class="lucide" width="20" height="20"></svg></span></button><button>Next</button>';
      el.querySelector("button")!.focus();
    });
    await page.waitForFunction("window.samples.at(-1).composition.icons[0].matched === 5");
    expect(await page.evaluate("window.samples.at(-1).composition.icons[0]")).toMatchObject({
      source: "lucide", size: 20, scale: true, surface: 36, target: 44, gap: 12,
    });
    await page.locator("header button").first().evaluate(el => {
      el.style.position = "relative";
      el.insertAdjacentHTML("afterend", '<div style="position:fixed;inset:0;z-index:100"></div>');
    });
    await page.waitForFunction("window.samples.at(-1).composition.icons[0].matched === 0");
    await page.evaluate("window.ask({type:'pottery:lab'})");
  });

  it("reports only chart descriptions and persistent data alternatives", async () => {
    const runtime = readFileSync(new URL("../runtime/inspect.js", import.meta.url), "utf8");
    await page.setContent(`<section data-slot="chart-frame" data-chart-position="end"
      data-chart-series='[{"label":"Heat","unit":"°C","color":"teal","records":[123]}]'>
      <figure data-slot="chart"><div role="status"><dl data-slot="chart-values-list"></dl></div></figure>
      </section>`);
    const read = () => page.evaluate(`${browserModule(runtime)}.then(({ chartInfo }) =>
      chartInfo({ child: { tag: 5, stateNode: document.querySelector("figure") } })
    )`);
    expect(await read()).toEqual({ series: [{ label: "Heat", color: "teal", unit: "°C" }], position: "end", values: false });
    await page.locator("section").evaluate(el => {
      el.setAttribute("style", "display:flex");
      el.querySelector("figure")!.style.cssText = "width:100px;height:80px;margin:0";
      el.insertAdjacentHTML("beforeend", '<aside data-slot="chart-key"><span data-chart-values="legend">42</span></aside>');
    });
    expect(await read()).toMatchObject({ position: "end", actual: "right", values: true });
    await page.locator("section").evaluate(el => el.setAttribute("style", "display:block"));
    expect(await read()).toMatchObject({ position: "end", actual: "bottom", values: true });
    await page.locator("section").evaluate(el => {
      el.setAttribute("data-chart-series", "{");
      el.append(document.createElement("table"));
    });
    expect(await read()).toMatchObject({ series: [], values: true });
  });

  it("groups visible icons by source and displayed size without counting unmarked artwork", async () => {
    const runtime = readFileSync(new URL("../runtime/inspect.js", import.meta.url), "utf8");
    const icon = '<svg class="lucide" data-pottery-icon="check" data-pottery-source="lucide" width="16" height="16"></svg>';
    await page.setContent(`<section>${icon}${icon}<span hidden>${icon}</span>
      <svg width="12" height="12" data-pottery-icon="check" data-pottery-source="custom"></svg>
      <svg width="20" height="20"></svg></section>`);
    const groups = await page.evaluate(`${browserModule(runtime)}.then(({ measuredIcons }) =>
      measuredIcons({ child: { tag: 5, stateNode: document.querySelector("section") } })
    )`);
    expect(groups).toEqual([
      { name: "check", source: "lucide", size: "16 × 16", count: 2 },
      { name: "check", source: "custom", size: "12 × 12", count: 1 },
    ]);
  });

  it("measures actual child spacing separately from the CSS gap", async () => {
    const runtime = readFileSync(new URL("../runtime/inspect.js", import.meta.url), "utf8");
    await page.setContent(`<div data-slot="description-list"><dl style="display:grid;grid-template-columns:1fr 1fr;gap:0 13px">
      <div style="height:16px"></div><div style="height:16px"></div>
      <div style="height:16px;margin-top:31px"></div><div hidden></div>
      <div style="position:absolute;width:12px;height:80px"></div></dl></div>`);
    const metrics = await page.evaluate(`${browserModule(runtime)}.then(({ measuredLayout }) =>
      measuredLayout({ child: { tag: 5, stateNode: document.body.firstElementChild } })
    )`);
    expect(metrics).toMatchObject({ rowGap: "0px", verticalSpace: "31px", horizontalSpace: "13px", columns: "2" });
  });

  it("keeps signed flex spacing and ignores offsets across independent axes", async () => {
    const runtime = readFileSync(new URL("../runtime/inspect.js", import.meta.url), "utf8");
    await page.setContent(`<div style="display:flex;flex-direction:column;gap:8px">
      <div style="height:30px;width:40px"></div>
      <div style="height:30px;width:40px;margin-top:-18px;align-self:end"></div>
      <div style="height:30px;width:40px"></div></div>`);
    const measured = await page.evaluate(`${browserModule(runtime)}.then(({ measuredLayout }) =>
      measuredLayout({ child: { tag: 5, stateNode: document.body.firstElementChild } })
    )`);
    expect(measured.verticalSpace).toBe("-10 … 8px");
    expect(measured.horizontalSpace).toBeUndefined();
    expect(await check(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">
      <section data-slot="section">A</section><section data-slot="section" style="margin-top:12px">B</section>
      </div>`)).toEqual([]);
  });

  it("resolves percent gaps against usable width and shows planned columns and logical padding", async () => {
    const sample = (width: number, gap: string) => `<div data-slot="grid" dir="rtl" data-grid-tracks="4 8 16"
      style="display:grid;--ptry-grid-at:0;grid-template-columns:repeat(4,minmax(0,1fr));height:12px;
      width:${width}px;padding-inline:15px 25px;column-gap:${gap}"></div>`;
    expect(await check(sample(200, "34%"))).toContainEqual(expect.objectContaining({ rule: "grid-gaps" }));
    expect(await check(sample(60, "21px"))).toContainEqual(expect.objectContaining({ rule: "grid-gaps" }));
    expect(await check(sample(60, "22%"))).toEqual([]);
    const runtime = readFileSync(new URL("../runtime/inspect.js", import.meta.url), "utf8");
    const metrics = await page.evaluate(`${browserModule(runtime)}.then(({ measuredLayout }) =>
      measuredLayout({ child: { tag: 5, stateNode: document.querySelector("[data-slot=grid]") } })
    )`);
    expect(metrics).toMatchObject({ plannedColumns: "4", columns: "4", basis: "viewport", insetStart: "15px", insetEnd: "25px" });
  });

  it("reports compounded section gaps and implicit grid tracks as optional reviews", async () => {
    const sample = (custom: boolean) => `
      <div style="display:flex;flex-direction:column;gap:8px">
        <section data-slot="section">A</section><section data-slot="section" style="margin-top:${custom ? 48 : 0}px">B</section>
      </div>
      <div data-slot="grid" data-grid-tracks="1 2 4" style="display:grid;--ptry-grid-at:2;grid-template-columns:repeat(4,1fr)">
        <div style="grid-column:span ${custom ? 8 : 4}">C</div>
      </div>`;
    expect(await check(sample(true))).toMatchObject([
      { rule: "section-spacing", severity: "warn" }, { rule: "grid-tracks", severity: "warn", message: "4 → 8" },
    ]);
    expect(await check(sample(false))).toEqual([]);
  });

  it("detects a missing selected style even with correct ARIA and no overflow", async () => {
    const pills = (style: string) => `<div data-slot="tabs" data-variant="pill"><div data-slot="tabs-list">
      <button role="tab" aria-selected="true" style="${style}">One</button>
      <button role="tab" aria-selected="false">Two</button></div></div>`;
    expect(await check(pills(""))).toMatchObject([{ rule: "tab-selection", severity: "warn" }]);
    expect(await check(pills("background: navy; color: white"))).toEqual([]);
  });

  it("catches collapsed reading areas, detached markers, impossible gaps and header occlusion", async () => {
    const sample = (bad: boolean) => `
      <main style="width:${bad ? 40 : 280}px">A private reading area with several words</main>
      <div data-slot="grid" style="display:grid;width:80px;column-gap:${bad ? 50 : 10}px;grid-template-columns:repeat(3,1fr);height:20px"></div>
      <div data-slot="tabs-list" style="position:relative"><button role="tab" aria-selected="true">First</button>
      <div aria-hidden="true" data-slot="tabs-indicator" style="position:absolute;bottom:0;left:${bad ? 100 : 0}px;width:30px;height:2px"></div></div>
      <div role="dialog" style="position:fixed;inset:0"><button>Close</button></div>
      <header style="position:fixed;top:0;left:0;width:100%;height:32px;z-index:${bad ? 20 : -1}"></header>`;
    const issues = await check(sample(true));
    expect(issues.map(i => i.rule)).toEqual(expect.arrayContaining(["reading-width", "grid-gaps", "tab-marker", "dialog-covered"]));
    expect(JSON.stringify(issues)).not.toContain("private");
    expect(await check(sample(false))).toEqual([]);
  });

  it("does not measure a vertical title across", async () => {
    const title = (mode: string) => `<div style="width:320px"><div data-pottery-reading style="width:40px;height:240px;writing-mode:${mode}">A vertical title of several words</div></div>`;
    expect((await check(title("horizontal-tb"))).map((i) => i.rule)).toContain("reading-width");
    expect((await check(title("vertical-rl"))).map((i) => i.rule)).not.toContain("reading-width");
  });

  it("rejects overflow after a disclosure expands, even with visible overflow", async () => {
    const sample = (size: number) => `<div id="root"><button data-slot="table-disclosure" aria-expanded="true">
      <span style="display:block;width:${size}px;white-space:nowrap">private content</span></button></div>`;
    const findings = await check(sample(20));
    expect(findings).toMatchObject([{ rule: "expanded-cell-overflow", severity: "error" }]);
    expect(JSON.stringify(findings)).not.toContain("private content");
    expect(await check(sample(200))).toEqual([]);
  });

  it("distinguishes collapsed cell insets and column overflow from a locally scrolling table", async () => {
    const sample = (padding: string, width: number) => `<div style="width:180px;overflow:auto">
      <table data-slot="table" data-density="regular" style="table-layout:fixed;width:400px">
        <tbody><tr><td data-slot="table-cell" style="padding:${padding}"><button style="width:${width}px">private</button></td>
        <td data-slot="table-cell" data-control style="padding:0">✓</td></tr></tbody>
      </table></div>`;
    for (const padding of ["0 16px", "8px 2px"]) {
      expect(await check(sample(padding, 84))).toMatchObject([{ rule: "table-spacing", severity: "warn" }]);
    }
    const findings = await check(sample("8px 16px", 250));
    expect(findings).toMatchObject([{ rule: "table-cell-overflow", severity: "error" }]);
    const badge = (width: number) => sample("8px 16px", 84).replace(/<button.*?<\/button>/,
      `<span data-slot="badge" style="display:block;width:${width}px;line-height:20px;overflow-wrap:anywhere">Processing</span>`);
    expect(await check(badge(18))).toMatchObject([{ rule: "table-badge-wrap", severity: "warn" }]);
    expect(await check(badge(130))).toEqual([]);
    const control = sample("8px 16px", 84).replace("✓", '<button style="width:250px">✓</button>');
    expect(await check(control)).toMatchObject([{ rule: "table-cell-overflow", severity: "error" }]);
    expect(JSON.stringify(findings)).not.toContain("private");
    expect(await check(sample("8px 16px", 84))).toEqual([]);
  });

  async function check(html: string) {
    await page.setContent(html);
    // Install exactly the module served to the preview, without touching the user's project.
    return page.evaluate<VerifyFinding[]>(`${browserModule(source)}.then(({ measureLayout, focusVisibility }) => {
      window.__POTTERY_FOCUS__ = focusVisibility;
      return measureLayout();
    })`);
  }

  it("checks the content box even when the document fits, without reporting private values", async () => {
    const frame = (content: string, attrs = "") =>
      `<div id="root" style="margin:40px"><div data-slot="card" style="width:150px;padding:20px" ${attrs}>${content}</div></div>`;
    const value = '<span data-slot="number-roll" style="display:inline-block;width:165px">secret</span>';
    for (const dir of ["ltr", "rtl"]) {
      const issues = await check(frame(value, `dir="${dir}"`));
      expect(issues).toMatchObject([{ rule: "content-bounds", severity: "warn", nodes: ["card", "number-roll"] }]);
      expect(JSON.stringify(issues)).not.toContain("secret");
    }
    const custom = frame(`<dl><dd style="margin:0">${value}</dd></dl>`).replace('data-slot="card"', 'data-pottery-contain');
    expect(await check(custom)).toMatchObject([{ rule: "content-bounds", severity: "error" }]);
    expect(await check(frame('<button style="margin-inline:-8px;width:166px">Buy</button>')))
      .toMatchObject([{ rule: "content-bounds", severity: "warn" }]);
    expect(await check(frame('<button style="width:180px">Buy</button>')))
      .toMatchObject([{ rule: "content-bounds", severity: "error" }]);
    expect(await check(frame('<button style="width:100px;overflow:visible;white-space:nowrap">longunbrokencontentthatcannotwrap</button>'))).toMatchObject([{ rule: "content-bounds" }]);
    expect(await check(frame('<div style="overflow:auto">' + value + '</div>'))).toEqual([]);
    expect(await check(frame('<div style="overflow:auto;width:180px">' + value + '</div>'))).toMatchObject([{ rule: "content-bounds" }]);
    expect(await check(frame('<div aria-hidden="true" style="width:180px">art</div><div style="overflow-wrap:anywhere">longunbrokencontentthatwraps</div>'))).toEqual([]);
    expect(await check(frame('<div style="white-space:nowrap">longunbrokencontentthatcannotwrap</div>'))).toMatchObject([{ rule: "content-bounds" }]);
  });

  it("detects partial focus clipping without moving a scrollport or requiring an oversized control to fit", async () => {
    const focus = () => page.evaluate<string | null>("window.__POTTERY_FOCUS__()");
    await check(`<div id="root" style="height:80px;overflow:auto">
      <div style="height:65px"></div><button style="height:40px">Update</button></div>`);
    await page.locator("button").evaluate(el => el.focus({ preventScroll: true }));
    expect(await focus()).toMatch(/partially clipped/);
    expect(await page.locator("#root").evaluate(el => el.scrollTop)).toBe(0);
    await page.locator("#root").evaluate(el => { el.scrollTop = el.scrollHeight; });
    expect(await focus()).toBeNull();
    await page.locator("button").evaluate(el => { el.style.height = "150px"; });
    expect(await focus()).toBeNull();
    await check('<button style="position:fixed;top:260px;left:18px;height:44px">Save</button>');
    await page.locator("button").evaluate(el => el.focus({ preventScroll: true }));
    expect(await focus()).toMatch(/partially clipped/);
  });

  it("checks both sticky dialog edges without flagging controls in the bar itself", async () => {
    await check(`<div id="root" style="height:180px;overflow:auto">
      <div data-dialog-edge="top" style="position:sticky;top:0;height:50px;background:white">Title</div>
      <div style="height:60px"></div><button id="field" style="display:block;height:40px">Update</button>
      <div style="height:80px"></div>
      <div data-dialog-edge="bottom" style="position:sticky;bottom:0;height:50px;background:white">
        <button id="save">Save</button>
      </div></div>`);
    const focus = () => page.evaluate<string | null>("window.__POTTERY_FOCUS__()");
    await page.locator("#field").evaluate(el => el.focus({ preventScroll: true }));
    expect(await focus()).toMatch(/partially clipped/);
    await page.locator("#root").evaluate(el => { el.scrollTop = 40; });
    expect(await focus()).toBeNull();
    await page.locator("#root").evaluate(el => { el.scrollTop = 80; });
    expect(await focus()).toMatch(/partially clipped/);
    expect(await page.locator("#root").evaluate(el => el.scrollTop)).toBe(80);
    await page.locator("#save").evaluate(el => el.focus({ preventScroll: true }));
    expect(await focus()).toBeNull();
  });

  it("retains truncation warnings and distinguishes a usable control from hidden text", async () => {
    const text = '<span style="display:block;width:30px;overflow:hidden;white-space:nowrap">Sensitive private content</span>';
    const trigger = (state: string) => `<button data-slot="table-disclosure" aria-expanded="false" ${state}>${text}</button>`;
    const issue = await check(`<div id="root">${trigger("").repeat(6)}${trigger("disabled")}${text}
      <div style="overflow:hidden;height:20px;width:60px">Out of reach text</div></div>`);
    expect(issue).toMatchObject([
      { kind: "clipped", rule: "text-clipped", severity: "warn", nodes: ["span", "span", "div"] },
      { kind: "clipped", rule: "text-disclosure", severity: "warn", nodes: Array(5).fill("span") },
    ]);
    expect(JSON.stringify(issue)).not.toContain("private content");
    const scroll = (message: string) => check(`<div id="root"><div style="height:30px;width:60px;overflow-y:auto">${message}</div></div>`);
    expect(await scroll("UnbreakableWord")).toMatchObject([{ rule: "text-clipped" }]);
    expect(await scroll("One two three four five six")).toEqual([]);
  });

  it("flags fragmented button labels and narrow native dates without sharing values", async () => {
    const root = (width: number) => `<div id="root" lang="ko">
      <style>button,input { font: 20px/24px sans-serif; box-sizing: border-box; padding: 1px; border: 0 }
        button { width: ${width}px; overflow-wrap:anywhere; display:inline-flex }</style>
      <button data-slot="button">초기화</button>
      <button data-slot="button" style="writing-mode:vertical-rl">세로</button>
      <button data-slot="button">위<br>아래</button>
      <button data-slot="button" hidden>숨김</button>
      <input data-slot="input" type="date" style="width:${width}px" value="2001-09-29">
      <input data-slot="input" type="text" style="width:40px">
    </div>`;
    const issues = await check(root(26));
    expect(issues).toMatchObject([
      { rule: "date-space", severity: "warn", nodes: ["input"] },
      { rule: "action-wrap", severity: "warn", nodes: ["button"] },
    ]);
    expect(JSON.stringify(issues)).not.toMatch(/초기화|2001/);
    expect(await check(root(240))).toEqual([]);
  });

  it("locates a leaking text run even when its paragraph fits", async () => {
    const issues = await check('<div id="root"><p role="status" style="white-space:nowrap">' + "private".repeat(100) + "</p></div>");
    expect(issues).toMatchObject([{ rule: "document-width", nodes: ["status"] }]);
    expect(JSON.stringify(issues)).not.toContain("private");
  });

  it("detects the clipped last item even when the inner viewport reports no overflow", async () => {
    const area = (height: string) => `<div data-slot="scroll-area" style="overflow:hidden;max-height:100px">
      <div style="overflow-y:auto;${height}"><div style="height:400px">Top</div>Last item</div></div>`;
    expect(await check(area("height:100%"))).toMatchObject([{ rule: "scroll-unreachable", severity: "error" }]);
    expect(await check(area("max-height:100px"))).toEqual([]);
  });

  it("checks reachability of a fixed dialog and focus after keyboard navigation", async () => {
    const sheet = (overflow: string) => `<div role="dialog" style="position:fixed;inset:0;overflow:${overflow}">
      <h2>Title</h2><div style="height:300px"></div><button>Close</button></div>`;
    expect(await check(sheet("visible"))).toMatchObject([{ rule: "overlay-unreachable" }]);
    const keys = [{ press: "Tab" }, { expectFocus: { role: "button", name: "Close" } }];
    expect((await runFlow(page, keys, false))?.message).toContain("outside viewport");
    expect(await check(sheet("auto"))).toEqual([]);
    expect(await runFlow(page, keys, false)).toBeNull();
    expect(await check('<div style="position:fixed;inset:0;display:flex;align-items:end"><div role="dialog" style="height:440px"><h2>Gone</h2></div></div>'))
      .toMatchObject([{ rule: "overlay-unreachable" }]);
  });

  it("measures horizontal clipping, including inside a zero-width padded prompt", async () => {
    const prompt = (width: number) => `<div role="dialog" style="position:fixed;width:${width}px;overflow:clip">
      <div style="display:flex;justify-content:flex-end;overflow:auto"><button style="flex:none;width:90px">Apply</button></div>
    </div>`;
    expect(await check(prompt(8))).toMatchObject([{ rule: "overlay-unreachable", message: expect.stringMatching(/reachable 8×/) }]);
    expect(await check(prompt(160))).toEqual([]);
    for (const dir of ["ltr", "rtl"]) {
      expect(await check(`<div role="dialog" dir="${dir}" style="width:140px;overflow-x:auto">
        <div style="width:800px;display:flex;justify-content:flex-end"><button>Details</button></div></div>`)).toEqual([]);
    }
  });

  it("shares document overflow and clipped text diagnostics without leaking content", async () => {
    for (const dir of ["ltr", "rtl"]) {
      const root = (width: number) => `<!doctype html><html dir="${dir}"><body><div id="root" style="width:100%">
        <div data-slot="wide" style="width:${width}px"><p style="overflow:hidden;white-space:nowrap;width:50px">private-field-value</p></div>
      </div></body></html>`;
      const bad = await check(root(365));
      expect(bad).toMatchObject([
        { kind: "overflow", rule: "document-width", severity: "error" },
        { kind: "clipped", severity: "warn" },
      ]);
      expect(JSON.stringify(bad)).not.toContain("private-field-value");
      expect(await check(root(200))).toMatchObject([{ kind: "clipped", severity: "warn" }]);
    }
  });

  it("distinguishes fields from similarly named lists, still rejecting ambiguous fields", async () => {
    const field = '<input aria-label="Topics">';
    const flow = [{ fill: { label: "Topics", role: "textbox", value: "one" } }];
    await check(field + '<ul aria-label="Topics"><li>first</li></ul><input aria-label="Topics 2">');
    expect(await runFlow(page, flow, false)).toBeNull();
    expect(await page.getByRole("textbox", { name: "Topics", exact: true }).inputValue()).toBe("one");
    await check(field + field);
    expect((await runFlow(page, flow, false))?.message).toContain("strict mode violation");
  });

  it("measures an open positioned menu and list even if the document does not scroll", async () => {
    for (const role of ["menu", "listbox"]) {
      const popup = (height: number, inline = false) => `<div data-base-ui-portal>
        <div ${inline ? "" : 'data-side="bottom"'} style="--available-width:350px;position:fixed;top:100px;left:5px">
          <div role="${role}" style="height:${height}px;width:300px;overflow:auto"><div style="height:500px"></div></div>
        </div></div>`;
      expect(await check(popup(200))).toMatchObject([{ rule: "popup-bounds", message: "outside viewport X 0px, Y 20px" }]);
      expect(await check(popup(160))).toEqual([]);
      expect(await check(popup(200, true))).toEqual([]);
    }
  });

  it("suggests only matched transition pairs, with measured parent sizes and no automatic sweep", async ({ onTestFinished }) => {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    onTestFinished(() => page.close());
    await page.setContent(`<!doctype html><style>
      body{margin:0} section {container: feature / inline-size; padding:0 20px}
      @media(min-width:40rem){.visible{display:flex}}
      @media(max-width:550px){.unused{color:red}}
      @container feature (width >= 480px){.visible{color:green}}
    </style><main id="root"><section><div class="visible">sample</div></section></main>`);
    await page.addScriptTag({ type:"module", content: source + `
      window.samples = [];
      window.ask = setupLayoutLab(r => window.samples.push(r), () => "active");
      window.ask({ type:"pottery:lab", id:"active", revision:"1" });
    ` });
    await page.waitForFunction("window.samples?.length");
    expect(await page.evaluate("window.samples.at(-1).boundaries")).toBeUndefined();
    await page.evaluate("window.ask({type:'pottery:lab', id:'active', revision:'2', boundaries:true})");
    await page.waitForFunction("window.samples.at(-1).revision === '2'");
    expect(await page.evaluate("window.samples.at(-1).boundaries.items")).toEqual([
      {container:false, measured:800, boundary:640, before:639},
      {container:true, measured:760, boundary:480, before:519},
    ]);
    expect(await page.evaluate("innerWidth")).toBe(800);
    await page.evaluate("document.querySelector('section').style.padding='0 40px'");
    await page.waitForFunction("window.samples.at(-1).boundaries.items.some(i => i.container && i.measured === 720)");
    await page.evaluate("window.ask({type:'pottery:lab'})");
  });

  it("matches relative page position on demand without copying fields or starting a lab session", async () => {
    await page.setContent('<!doctype html><body style="margin:0;height:1280px"><input value="draft"></body>');
    const result = await page.evaluate(`${browserModule(source)}.then(({ setupLayoutLab }) => {
      const replies = [];
      const handle = setupLayoutLab(r => replies.push(r), () => 'a');
      scrollTo(0, 500);
      handle({type:'pottery:read-position', id:'a', request:1});
      document.body.style.height = '2280px';
      handle({type:'pottery:apply-position', id:'a', progress:replies[0].progress});
      handle({type:'pottery:apply-position', id:'b', progress:0});
      return [replies, scrollY, document.querySelector('input').value];
    })`);
    expect(result).toEqual([[{ type: "pottery:position", id: "a", request: 1, progress: 0.5 }], 1000, "draft"]);
  });

  it("reports actual slots and scroll owners, restores existing settings and never changes hit testing", async () => {
    await page.setContent(`<!doctype html><html dir="auto" style="font-size:90%"><body>
      <div id="root"><div data-slot="card-content"><button>private-name</button></div>
      <nav style="height:50px;overflow:auto"><p style="height:100px"></p></nav></div>
    </body></html>`);
    await page.addScriptTag({ type: "module", content: source + `
      window.results = [];
      window.probe = setupLayoutLab(report => window.results.push(report), () => "active");
      window.probe({type:"pottery:lab", id:"active", revision:"1", large:true, rtl:true});
    ` });
    await page.waitForFunction("window.results?.length > 0");
    expect(await page.evaluate("document.documentElement.dir")).toBe("rtl");
    expect(await page.evaluate("document.documentElement.style.fontSize")).toBe("200%");
    const raw = await page.evaluate<string>("JSON.stringify(window.results.at(-1))");
    expect(raw).not.toContain("private-name");
    expect(JSON.parse(raw)).toMatchObject({ failed: false, count: 0, guides: [{ kind: "row" }, { kind: "scroll" }] });
    const button = page.getByRole("button", { name: "private-name" });
    await button.click();
    expect(await button.evaluate(el => el === document.activeElement)).toBe(true);
    await button.evaluate(el => (el as HTMLElement).style.width = "600px");
    await page.waitForFunction("window.results.some(r => r.issues.some(i => i.rule === 'document-width'))");
    await page.evaluate("window.probe({type:'pottery:lab'})");
    expect(await page.evaluate("document.documentElement.dir")).toBe("auto");
    expect(await page.evaluate("document.documentElement.style.fontSize")).toBe("90%");
  });

  it("checks aligned measures separately from optional comparison text", async () => {
    const value = (height: number) => `<div data-slot="stat"><div data-slot="stat-label" style="height:${height}px">Label</div><div data-slot="stat-value">0</div></div>`;
    const pair = (h: number) => `<section data-slot="stat-grid" style="display:flex">${value(16)}${value(h)}</section>`;
    expect(await check(pair(32))).toMatchObject([{ rule: "stat-alignment", severity: "warn", message: "value Δ16.0px" }]);
    expect(await check(pair(16))).toEqual([]);
  });

  it("reports nested scrolling for review without blocking independent adjacent panes", async () => {
    const inner = '<div style="height:80px;overflow:auto"><p style="height:400px">List</p></div>';
    expect(await check(`<footer style="height:60px;overflow:auto">${inner}</footer>`)).toMatchObject([{ rule: "nested-scroll", severity: "warn" }]);
    expect(await check(inner + inner)).toEqual([]);
  });

  it("checks corresponding parts only in a declared comparison on the same row", async () => {
    const card = (h: number) => `<article data-slot="card"><div data-slot="card-header" style="height:${h}px"></div>
      <div data-slot="card-content">23</div><div data-slot="card-footer">Details</div></article>`;
    const pair = (align: string, columns: number, h: number) => `<div data-card-align="${align}" style="display:grid;grid-template-columns:repeat(${columns},1fr)">${card(28)}${card(h)}</div>`;
    expect((await check(pair("compare", 2, 56))).map(x => x.message)).toEqual(["content Δ28.0px", "footer Δ28.0px"]);
    const withBadge = (offset: number) => `<article data-slot="card"><div data-slot="card-header"><div style="padding-top:${offset}px"><h3 style="margin:0" data-slot="card-title">A</h3><span>Current</span></div></div></article>`;
    const plans = (offset: number) => `<div data-card-align="compare" style="display:flex">${withBadge(0)}${withBadge(offset)}</div>`;
    expect(await check(plans(8).replace(/<\/div>$/, '<div data-unstyled data-slot="card"></div></div>'))).toEqual([]);
    expect(await check(plans(0))).toEqual([]);
    expect(await check(plans(8))).toMatchObject([{ rule: "card-alignment", severity: "warn", message: "title Δ8.0px" }]);
    expect(await check(pair("compare", 2, 29))).toEqual([]);
    expect(await check(pair("compare", 1, 56))).toEqual([]);
    expect(await check(pair("independent", 2, 56))).toEqual([]);
  });
});
