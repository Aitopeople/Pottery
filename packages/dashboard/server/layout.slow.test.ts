import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Browser, Page } from "playwright";
import type { VerifyFinding } from "./verify.js";
import { runFlow } from "./verify.js";

const source = readFileSync(new URL("../runtime/layout.js", import.meta.url), "utf8");
const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");

describe.runIf(existsSync(chromium.executablePath()))("rendered layout contracts", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 360, height: 280 } });
  });
  afterAll(() => browser?.close());

  it("rejects overflow after a disclosure expands, even with visible overflow", async () => {
    const sample = (size: number) => `<div id="root"><button data-slot="table-disclosure" aria-expanded="true">
      <span style="display:block;width:${size}px;white-space:nowrap">private content</span></button></div>`;
    const findings = await check(sample(20));
    expect(findings).toMatchObject([{ rule: "expanded-cell-overflow", severity: "error" }]);
    expect(JSON.stringify(findings)).not.toContain("private content");
    expect(await check(sample(200))).toEqual([]);
  });

  async function check(html: string) {
    await page.setContent(html);
    // Install exactly the module served to the preview, without touching the user's project.
    await page.addScriptTag({ type: "module", content: source + "\nwindow.__POTTERY_LAYOUT__ = measureLayout; window.__POTTERY_FOCUS__ = focusVisibility;" });
    return page.evaluate<VerifyFinding[]>("window.__POTTERY_LAYOUT__()");
  }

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
    expect(await check(pair(32))).toMatchObject([{ rule: "stat-alignment", message: "value Δ16.0px" }]);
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
    expect(await check(plans(0))).toEqual([]);
    expect(await check(plans(8))).toMatchObject([{ rule: "card-alignment", message: "title Δ8.0px" }]);
    expect(await check(pair("compare", 2, 29))).toEqual([]);
    expect(await check(pair("compare", 1, 56))).toEqual([]);
    expect(await check(pair("independent", 2, 56))).toEqual([]);
  });
});
