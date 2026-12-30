import { cpSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { createServer, type ViteDevServer } from "vite";
import { chromium, type Browser, type Page, type Locator } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startDashboard, type DashboardServer } from "../dist/server/index.js";
import { testRun } from "../../../scripts/test-temp.mjs";
import { closeDashboard } from "../test/verify.js";

// Run against the installed consumer, including its real AI page and its compiled story imports.
describe.runIf(existsSync(chromium.executablePath()))("Workshop workflows", { timeout: 60_000 }, () => {
  let browser: Browser;
  let consumer: ViteDevServer;
  let server: DashboardServer;
  let copy: ReturnType<typeof testRun> | undefined;
  let page: Page;
  let errors: string[];
  beforeAll(async () => {
    // Sibling suites create tsconfig files under the example's cache. Neither
    // Vite server should reload or share optimized React modules with them.
    copy = testRun("dashboard");
    const repo = resolve(import.meta.dirname, "../../..");
    const root = join(copy.dir, "tests/consumer");
    for (const file of ["tokens", "registry", "dist/tokens.css", "package.json"]) {
      cpSync(join(repo, "design-system", file), join(copy.dir, "design-system", file), { recursive: true });
    }
    for (const file of ["package.json", "pottery.config.ts", "tsconfig.json", "vite.config.ts",
      ".pottery/preview.tsx", "ai-label.html", "table-measure.html", "src"]) {
      cpSync(join(repo, "tests/consumer", file), join(root, file), { recursive: true });
    }
    server = await startDashboard({ root,
      port: 15300 + Math.floor(Math.random() * 200) });
    consumer = await createServer({
      root, cacheDir: join(tmpdir(), "workshop-vite"), server: { host: "127.0.0.1", port: 0, watch: null, hmr: false },
      optimizeDeps: { entries: ["ai-label.html", "table-measure.html", "src/pages/workshop-review.stories.tsx"] },
    });
    await consumer.listen();
    browser = await chromium.launch();
  }, 60_000);
  afterAll(async () => {
    await closeDashboard(copy, browser?.close(), consumer?.close(), server?.close());
  }, 30_000);
  beforeEach(async () => {
    page = await browser.newPage({ viewport: { width: 360, height: 780 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(10_000);
    errors = [];
    page.on("pageerror", error => errors.push(error.message));
  });
  afterEach(async () => { await page?.close(); expect(errors).toEqual([]); });

  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const press = (key: string) => page.keyboard.press(key);
  const focused = (el: Locator) => expect.poll(() => el.evaluate(node =>
    node === document.activeElement && node.matches(":focus-visible") &&
    (getComputedStyle(node).outlineStyle !== "none" || getComputedStyle(node).boxShadow !== "none"))).toBe(true);
  async function open(group: string, story: string) {
    const url = new URL("/__pottery/preview", server.previewUrl);
    url.search = new URLSearchParams({ lang: "en", story: "src/pages/workshop-" + group + ".stories.tsx::" + story }).toString();
    await page.goto(url.href);
    await page.locator("#root > *").first().waitFor();
    expect(await page.locator("[data-pottery-error]").allTextContents()).toEqual([]);
  }

  it.each(["CellSources", "ColumnSource", "RowSource", "TableSource"])("preserves selection and sort while inspecting %s", async story => {
    await open("records", story);
    const first = page.locator("tbody tr").first().getByRole("button").first();
    expect(await first.innerText()).toBe("Clay");
    await button("Drawing").click();
    await button("Workshop").click();
    expect(await first.innerText()).toBe("Drawing");
    const triggers = page.getByRole("button", { name: /AI-generated|Edited AI draft/ });
    expect(await triggers.count()).toBe(story === "CellSources" ? 2 : 1);
    if (story === "CellSources") expect(await page.getByText("Edited AI draft").count()).toBe(1);
    const trigger = triggers.first();
    await trigger.press("Enter");
    await page.getByRole("dialog").waitFor();
    await press("Escape");
    await focused(trigger);
    expect(await button("Drawing").getAttribute("aria-pressed")).toBe("true");
    expect(await page.locator("th[aria-sort]").getAttribute("aria-sort")).toBe("descending");
  });

  it("offers review on the next Tab in the real form and leaves the editor alone", async () => {
    await page.goto(new URL("/ai-label.html#form", consumer.resolvedUrls!.local[0]).href);
    await button("초기화").click();
    const input = page.getByRole("textbox");
    await input.fill("직접 입력한 내용");
    const journal = page.locator(".journal:visible");
    expect(await journal.innerText()).not.toMatch(/AI 원문|복원/);
    await button("다시 생성").press("Enter");
    await button("새 제안 적용").waitFor();
    await press("Tab");
    await focused(button("새 제안 적용"));
    await press("Tab");
    await focused(button("제안 버리기"));
    await press("Enter");
    await focused(button("다시 생성"));
    await button("초기화").click();
    await button("AI로 생성").click();
    await input.fill("유지할 문장");
    await button("새 제안 적용").waitFor();
    expect(await input.evaluate(el => document.activeElement === el)).toBe(true);
    expect(await input.inputValue()).toBe("유지할 문장");
    await button("새 제안 적용").click();
    await input.fill("수정");
    expect(await journal.innerText()).toContain("AI 원문");
    await input.fill("");
    expect(await journal.innerText()).toContain("내용 삭제");
    await button("원본 복원").click();
    expect(await input.inputValue()).not.toBe("");
  });

  it("discards late chunks, keeps sessions separate and recovers from stream errors", async () => {
    await open("review", "StreamRecovery");
    const preview = page.locator("[data-slot=ai-proposal-content]:visible");
    await button("Generate").click();
    await button("Stop").click();
    await button("Generate").click();
    await button("Next part").click();
    await button("Deliver late result").click();
    expect((await preview.textContent())?.trim()).toBe("Drawing");
    expect(await preview.evaluate(e => !!e.closest("[aria-live],[role=status]"))).toBe(false);
    await button("Interrupt").press("Enter");
    await page.getByRole("alert").waitFor();
    await focused(button("Retry"));
    await button("Retry").click();
    await button("Next part").click();
    await button("Next part").click();
    expect((await preview.textContent())?.trim()).toBe("Drawing at");
    await button("Switch workshop").click();
    expect(await preview.count()).toBe(0);
    await button("Switch workshop").click();
    await button("Finish").press("Enter");
    expect(await preview.innerText()).toBe("Drawing at noon");
    await press("Tab");
    await focused(button("Accept"));
    await press("Enter");
    await focused(button("Generate"));
    await page.getByText("Drawing at noon", { exact: true }).waitFor();
  });

  it("carries only explicit failures and fresh selections, then switches to query exclusions", async () => {
    await open("records", "BatchPages");
    const check = (id: string) => page.getByRole("checkbox", { name: "Select " + id, exact: true });
    const status = page.getByRole("status").first();
    await check("A").click();
    await check("B").click();
    expect(await button("Save A").isDisabled()).toBe(true);
    await button("Save").click();
    await button("Next page").click();
    await check("C").click();
    await button("Simulate response").click();
    await expect.poll(() => status.textContent()).toContain("2 selected B failed");
    await button("Previous page").click();
    expect(await check("A").isChecked()).toBe(false);
    expect(await check("B").isChecked()).toBe(true);
    await button("Save").click();
    await button("Simulate response").click();
    await expect.poll(() => status.textContent()).toContain("0 selected Saved");
    await button("Select all results").click();
    await check("B").click();
    await button("Next page").click();
    expect(await check("C").isChecked()).toBe(true);
    await button("Save").click();
    expect(await status.textContent()).toContain("all · Excluded B");
    await button("Open sessions").click();
    await check("A").click();
    await button("Lock A").click();
    expect(await check("A").isDisabled()).toBe(true);
    expect(await status.textContent()).toContain("0 selected");
    await check("B").click();
    await button("Cancel").press("Enter");
    await focused(button("All sessions"));
    await check("B").click();
    await button("All sessions").click();
    expect(await check("B").isChecked()).toBe(false);
  });

  it("keeps a rejected draft, cancels a conflict and respects revoked access and hidden rows", async () => {
    await open("records", "InlineSave");
    const edit = button("Edit Title for A");
    const input = page.getByRole("textbox");
    const status = page.getByRole("status").first();
    await edit.click();
    await input.fill("  Tea   cups ");
    await press("Enter");
    await button("Reject").click();
    await page.getByRole("alert").waitFor();
    expect(await input.inputValue()).toBe("  Tea   cups ");
    await input.press("Enter");
    await button("Version conflict").click();
    await input.press("Enter");
    await page.getByText("Cancel and review the latest version.").waitFor();
    await input.press("Escape");
    await focused(edit);
    expect(await page.getByRole("cell").innerText()).toContain("Clay studio");
    expect(await status.textContent()).toContain("cancelled");
    await edit.click();
    await input.fill("  Tea   cups ");
    await press("Enter");
    await button("Hide row").click();
    await button("Normalize").click();
    await button("Show row").press("Enter");
    expect(await page.getByRole("cell").innerText()).toContain("Tea cups");
    await focused(button("Hide row"));
    await edit.click();
    await input.fill("No access");
    await press("Enter");
    await button("Hide row").click();
    await button("Revoke access").click();
    await edit.waitFor({ state: "detached" });
    await button("Restore access").press("Enter");
    await focused(button("Show row"));
    expect(await status.innerText()).toBe("Edit access restored");
    await button("Show row").click();
    expect(await page.getByRole("cell").innerText()).toContain("Tea cups");
    await edit.click();
    expect(await input.inputValue()).toBe("Tea cups");
  });

  it.each(["table", "card", "chat"])("keeps the reviewed %s record distinct from the current selection", async view => {
    await page.goto(new URL("/ai-label.html#" + view, consumer.resolvedUrls!.local[0]).href);
    await button("다시 생성").press("Enter");
    const pick = async (index: number) => {
      if (view === "table") await page.getByRole("radio").nth(index).click();
      else if (view === "card") {
        const cards = page.locator(".poster:visible button[aria-pressed]");
        await cards.nth(index).click();
        const current = cards.nth(index);
        expect(await current.getAttribute("aria-label")).toContain(await current.innerText());
      } else await page.getByLabel("문의 선택").selectOption({ index });
    };
    await pick(1);
    expect(await button("새 제안 적용").count()).toBe(0);
    await pick(0);
    await button("제안 버리기").press("Enter");
    await focused(button("다시 생성"));
  });

  const composingEnter = (input: Locator) => input.evaluate(el =>
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true })));

  it("associates only current feedback and accepts a pasted title over the soft limit", async () => {
    await open("forms", "RegistrationForm");
    const input = page.getByRole("textbox");
    const descriptions = () => input.evaluate(el => el.getAttribute("aria-describedby")!.split(" ").map(id => document.getElementById(id)?.textContent));
    await input.focus();
    await input.dispatchEvent("compositionstart");
    await page.keyboard.insertText("한");
    await composingEnter(input);
    await input.evaluate(el => (el as HTMLInputElement).form!.requestSubmit());
    expect(await button("Save").isEnabled()).toBe(true);
    await input.dispatchEvent("compositionend");
    expect(await page.getByRole("status").textContent()).toBe("");
    await input.fill("한👩‍🎨");
    expect(await descriptions()).toContain("2 / 10");
    await page.context().grantPermissions(["clipboard-write", "clipboard-read"]);
    await page.evaluate(() => navigator.clipboard.writeText("Long session title"));
    await input.selectText();
    await press("Control+v");
    await page.locator("[data-slot=field-warning]").waitFor();
    expect(await descriptions()).toContain("Long titles may wrap. You can still save.");
    await button("Save").click();
    await page.getByText("Saved", { exact: true }).waitFor();
    await input.fill("Studio");
    await press("Enter");
    await page.getByRole("alert").waitFor();
    expect(await descriptions()).toEqual(["6 / 10", "Studio is already taken.", "Choose a different title."]);
    await input.fill("New");
    expect(await descriptions()).toEqual(["3 / 10", "Studio is already taken."]);
    expect(await input.getAttribute("aria-invalid")).toBeNull();
    await button("Reset").click();
    expect(await input.inputValue()).toBe("");
    expect(await descriptions()).toContain("0 / 10");
  });

  it("keeps IME drafts and stale queries out of remote results and retains an explicit choice", async () => {
    await page.clock.install();
    await open("forms", "RemoteSearch");
    const input = page.getByLabel("Search places");
    const status = page.locator("[data-search-state]");
    await input.focus();
    await input.dispatchEvent("compositionstart");
    await page.keyboard.insertText("서");
    await composingEnter(input);
    expect(await status.textContent()).toBe("");
    await input.dispatchEvent("compositionend");
    await input.fill("서울");
    await expect.poll(() => status.textContent()).toBe("2 results");
    await page.clock.fastForward(1000);
    expect(await status.textContent()).toBe("2 results");
    await input.fill("none");
    await expect.poll(() => status.textContent()).toBe("0 results");
    await input.fill("retry");
    await button("Retry").press("Enter");
    await focused(input);
    await expect.poll(() => status.textContent()).toBe("6 results");
    const tab = (name: string) => page.getByRole("tab", { name });
    await tab("Choose").click();
    const venue = page.getByLabel("Venue", { exact: true }).first();
    await venue.click();
    await page.getByRole("option", { name: "서울", exact: true }).click();
    await tab("Suggest").click();
    await tab("Choose").click();
    expect(await venue.inputValue()).toBe("서울");
  });

  it("retries only a failed file and ignores the removed upload on reselect", async () => {
    await open("forms", "Uploads");
    const pick = page.locator('input[type=file]').first();
    const file = (name: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from("test") });
    await pick.setInputFiles([file("a.txt"), file("b.txt")]);
    await button("Retry b.txt").press("Enter");
    await focused(page.getByText("b.txt", { exact: true }));
    await page.getByText("Uploaded", { exact: true }).nth(1).waitFor();
    await pick.setInputFiles(file("c.txt"));
    await button("Remove c.txt").click();
    await pick.setInputFiles(file("c.txt"));
    expect(await page.getByText("Uploading", { exact: true }).count()).toBe(1);
    await page.getByText("Uploaded", { exact: true }).nth(2).waitFor();
  });

  it("recovers from clipboard denial and discards uncommitted page changes", async () => {
    await page.addInitScript(() => {
      let attempt = 0;
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (value: string) => {
        if (!attempt++) throw new DOMException("Denied", "NotAllowedError");
        document.body.dataset.copied = value;
      } } });
    });
    await open("forms", "CopyPage");
    const jump = page.getByRole("textbox");
    const copy = page.locator("[data-slot=copy-button]");
    await copy.press("Enter");
    await focused(copy);
    expect(await page.getByRole("status").innerText()).toBe("Couldn't copy");
    await press("Space");
    expect(await page.getByRole("status").innerText()).toBe("Copied");
    await jump.fill("3");
    await composingEnter(jump);
    await press("Escape");
    expect(await jump.inputValue()).toBe("1");
    await jump.fill("5");
    await press("Tab");
    expect(await jump.inputValue()).toBe("1");
    await jump.fill("7");
    await press("Enter");
    expect(await page.getByRole("status").textContent()).toBe("");
    await button("Read only").click();
    expect(await jump.isEditable()).toBe(false);
    await copy.press("Enter");
    expect(await page.locator("body").getAttribute("data-copied")).toBe("/schedule?page=7");
  });

  it("inherits live direction, motion and theme in custom and body portals", async () => {
    await open("review", "LocalTheme");
    const source = button("AI-generated");
    const dialog = page.getByRole("dialog");
    const region = (target: Locator) => target.evaluate(el => [
      getComputedStyle(el).direction,
      ...["data-color-scheme", "data-motion", "data-page-theme"].map(key => el.closest("[" + key + "]")?.getAttribute(key) ?? null),
    ]);
    await source.press("Enter");
    expect(await region(dialog)).toEqual(["rtl", "dark", "reduce", "ink"]);
    await button("Change theme").click();
    await expect.poll(() => region(dialog)).toEqual(["ltr", "light", null, "paper"]);
    await press("Escape");
    await focused(source);
    await press("Enter");
    expect(await region(dialog)).toEqual(["ltr", "light", null, "paper"]);
    await press("Escape");
    await button("Switch direction").click();
    await button("Details").press("Enter");
    expect(await region(dialog)).toEqual(["rtl", "dark", "reduce", "ink"]);
    await press("Escape");
    await focused(button("Details"));
    const venue = page.getByRole("combobox");
    await venue.press("Enter");
    expect(await region(page.getByRole("option"))).toEqual(["rtl", "dark", "reduce", "ink"]);
    await press("Escape");
    await focused(venue);
  });

  it("keeps the local theme from server markup through hydration and a mode change", async () => {
    const require = createRequire(resolve(import.meta.dirname, "../../../tests/consumer/package.json"));
    const { createElement } = require("react");
    const { renderToString } = require("react-dom/server");
    const story = "/src/pages/workshop-review.stories.tsx";
    const { Region } = await consumer.ssrLoadModule(story);
    const markup = renderToString(createElement(Region));
    const html = await consumer.transformIndexHtml("/region.html", `<!doctype html><html lang="en"><head>
      <link rel="stylesheet" href="/src/styles/global.css"></head><body>
      <main id="root">${markup}</main>
      <script type="module">
        import { hydrateRoot } from "react-dom/client";
        import { createElement } from "react";
        import { Region } from "${story}";
        window.hydrate = () => hydrateRoot(document.querySelector("main"), createElement(Region), {
          onRecoverableError(error) { throw error; }
        });
      </script></body></html>`);
    await page.route("**/region.html", route => route.fulfill({ contentType: "text/html", body: html }));
    await page.goto(new URL("/region.html", consumer.resolvedUrls!.local[0]).href);
    const theme = () => page.locator("main [data-page-theme]").evaluate(el => [
      el.getAttribute("data-color-scheme"), getComputedStyle(el).direction, getComputedStyle(el).backgroundColor,
    ]);
    const initial = await theme();
    expect(initial.slice(0, 2)).toEqual(["dark", "rtl"]);
    await page.waitForFunction("typeof window.hydrate === 'function'");
    await page.evaluate("void window.hydrate()");
    expect(await theme()).toEqual(initial);
    await button("Switch direction").click();
    const next = await theme();
    expect(next.slice(0, 2)).toEqual(["light", "ltr"]);
    expect(next[2]).not.toBe(initial[2]);
  });

  it("moves between available sessions with one table stop and distinguishes zero from missing", async () => {
    await open("insights", "Attendance");
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    const host = page.locator("[data-slot=table-container]");
    expect(await host.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.evaluate(() => { document.documentElement.style.removeProperty("font-size"); });
    const compare = button("Compare PM");
    await compare.focus();
    await press("Tab");
    await focused(button("Mon AM 8"));
    await press("ArrowDown");
    await focused(button("Wed AM 5"));
    await press("ArrowRight");
    await press("ArrowUp");
    await focused(button("Tue PM 0"));
    await press("Enter");
    expect(await page.getByRole("status").innerText()).toBe("Tue PM 0");
    await press("Shift+Tab");
    await focused(compare);
    await press("Space");
    expect(await button("Tue PM 0").count()).toBe(0);
    await press("Tab");
    await focused(button("Mon AM 8"));
    await press("End");
    await focused(button("Wed AM 5"));
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.locator(".recharts-line").first().waitFor();
    expect(await page.locator(".recharts-line").count()).toBe(1);
  });

  it.each(["Asia/Seoul", "America/New_York"])("keeps calendar days separate from instants in %s", async timezoneId => {
    await page.close();
    page = await browser.newPage({ timezoneId, viewport: { width: 360, height: 780 }, reducedMotion: "reduce" });
    page.on("pageerror", error => errors.push(error.message));
    await open("insights", "Reservations");
    const form = () => page.locator("form").evaluate(node => Object.fromEntries(new FormData(node as HTMLFormElement)));
    const slots = page.getByRole("radio");
    expect(await page.locator("fieldset label").allTextContents()).toEqual(["01:30 GMT-4", "01:30 GMT-5", "20:30 GMT-5"]);
    await slots.first().check();
    expect(await form()).toEqual({ day: "2026-11-01", instant: "2026-11-01T05:30:00Z" });
    await press("ArrowDown");
    expect(await form()).toEqual({ day: "2026-11-01", instant: "2026-11-01T06:30:00Z" });
    await press("ArrowDown");
    expect(await page.locator("output").innerText()).toContain("Nov 2");
    expect((await form()).day).toBe("2026-11-01");
    const trigger = page.locator("[data-slot=date-picker]");
    await trigger.press("Enter");
    const field = page.locator('input[type="date"]');
    await field.fill("2026-03-08");
    await field.press("Enter");
    await focused(trigger);
    expect(await form()).toEqual({ day: "2026-03-08" });
    expect(await page.locator("fieldset label").allTextContents()).toEqual(["01:30 GMT-5", "03:30 GMT-4"]);
  });

  it("hands off the open menu to the selected destination without duplicate links", async () => {
    await open("insights", "Navigation");
    const menu = button("Open navigation");
    const bookings = page.getByRole("link", { name: "Bookings" });
    await menu.press("Enter");
    await bookings.press("Enter");
    await focused(menu);
    await menu.press("Enter");
    await page.getByRole("dialog").waitFor();
    await press("Escape");
    await focused(menu);
    await page.setViewportSize({ width: 1280, height: 800 });
    await focused(bookings);
    await page.setViewportSize({ width: 360, height: 780 });
    await focused(menu);
    await press("Enter");
    await page.getByRole("dialog").waitFor();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await focused(bookings);
    expect(await bookings.getAttribute("aria-current")).toBe("page");
    expect(await page.getByRole("link").count()).toBe(2);
    await page.setViewportSize({ width: 320, height: 640 });
    await menu.waitFor();
    await focused(menu);
    expect(await page.getByRole("link").count()).toBe(0);
    await menu.press("Enter");
    expect(await bookings.getAttribute("aria-current")).toBe("page");
    expect(await page.getByRole("link").count()).toBe(2);
  });

  it("keeps earlier messages in view and protects an edit made while regenerating", async () => {
    await open("history", "ReminderReview");
    const log = page.getByRole("log");
    const input = page.getByRole("textbox", { name: "Current reminder" });
    const apply = button("Use suggestion");
    const generate = button("Regenerate reminder");
    await log.press("Home");
    await expect.poll(() => log.evaluate(el => el.scrollTop)).toBe(0);
    await button("Jump to new messages").waitFor();
    await input.fill("Bring clay");
    await generate.press("Enter");
    await input.fill("Bring tools");
    await button("Show sample response").press("Enter");
    await apply.waitFor();
    expect(await log.evaluate(el => el.scrollTop)).toBe(0);
    expect(await page.locator("del").innerText()).toBe("Bring clay");
    expect(await page.locator("ins").innerText()).toContain("Studio B");
    expect(await apply.isDisabled()).toBe(true);
    await button("Discard suggestion").press("Enter");
    await focused(generate);
    expect(await page.getByRole("status").innerText()).toBe("Suggestion discarded");
    expect(await input.inputValue()).toBe("Bring tools");
    await press("Enter");
    await button("Show sample response").press("Enter");
    await button("Jump to new messages").press("Enter");
    await focused(log);
    await expect.poll(() => log.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThan(2);
    await apply.press("Enter");
    await focused(generate);
    expect(await page.getByRole("status").innerText()).toBe("Suggestion applied");
    expect(await input.inputValue()).toContain("Studio B");
    await page.getByRole("link", { name: "View the timetable" }).press("Enter");
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("clay-schedule");
  });

  it.each(["page", "virtual"])("keeps the draft and selection across a large %s table", async mode => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const url = new URL("/table-measure.html?mode=" + mode + "&rows=10000", consumer.resolvedUrls!.local[0]);
    await page.goto(url.href);
    const check = page.getByRole("checkbox", { name: "Select R00001" });
    await check.check();
    const rows = page.locator("tbody tr:has(td[data-slot=table-cell])");
    expect(await rows.count()).toBeLessThanOrEqual(50);
    const edit = button("Edit Class for R00001");
    const input = page.getByRole("textbox", { name: "Edit Class for R00001" });
    await edit.press("Enter");
    await input.fill("Draft");
    if (mode === "page") {
      await button("Next page").press("Enter");
      await input.waitFor({ state: "detached" });
      await button("Previous page").press("Enter");
      await focused(button("Previous page"));
    } else {
      const host = page.locator("[data-slot=table-container]");
      await host.evaluate(el => { el.scrollTop = el.scrollHeight; });
      const last = button("Edit Class for R10000");
      await last.waitFor({ state: "attached" });
      // Measuring variable heights can extend the scroll range at first arrival.
      await last.scrollIntoViewIfNeeded();
      await expect.poll(() => last.evaluate(el => {
        const { left, top, height } = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(left + 5, top + height / 2));
      })).toBe(true);
      expect(await input.evaluate(el => document.activeElement === el)).toBe(true);
      await host.evaluate(el => { el.scrollTop = 0; });
    }
    expect(await input.inputValue()).toBe("Draft");
    await input.press("Escape");
    await focused(edit);
    expect(await check.isChecked()).toBe(true);
  });

  it.each([["en", "Design", "Engineering"], ["ko", "디자인", "개발"]])("styles the actual %s search input and retains keyboard selection", async (lang, initial, next) => {
    const url = new URL("/__pottery/preview", server.previewUrl);
    url.search = new URLSearchParams({ lang, story: "src/components/ui/combobox.stories.tsx::SearchInput" }).toString();
    await page.goto(url.href);
    const input = page.getByRole("combobox", { name: lang === "ko" ? "팀" : "Team", exact: true });
    await expect.poll(() => input.inputValue()).toBe(initial);
    expect(await input.evaluate(el => el.classList.contains("font-mono"))).toBe(true);
    await input.fill(next);
    await page.getByRole("option", { name: next }).waitFor();
    await input.press("ArrowDown");
    await press("Enter");
    await page.getByRole("listbox").waitFor({ state: "hidden" });
    expect(await input.inputValue()).toBe(next);
    expect(await input.evaluate(el => el.matches(":focus-visible"))).toBe(true);
  });
});
