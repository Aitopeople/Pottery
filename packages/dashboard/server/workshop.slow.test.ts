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
      ".pottery/preview.tsx", "ai-label.html", "src"]) {
      cpSync(join(repo, "tests/consumer", file), join(root, file), { recursive: true });
    }
    server = await startDashboard({ root,
      port: 15300 + Math.floor(Math.random() * 200) });
    consumer = await createServer({
      root, cacheDir: join(tmpdir(), "workshop-vite"), server: { host: "127.0.0.1", port: 0, watch: null, hmr: false },
      optimizeDeps: { entries: ["ai-label.html", "src/pages/workshop-review.stories.tsx"] },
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
});
