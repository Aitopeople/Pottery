// Installed, compiled classes and the real preview. A jsdom story test cannot see a 28px shift.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, writeFileSync } from "node:fs";
import { testRun } from "../../../scripts/test-temp.mjs";
import { join, resolve } from "node:path";
import { buildThemeIndex, checkTsx, generateTokens, readTokenSource, resolveRules } from "@ptry/core";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startDashboard, type DashboardServer } from "../dist/server/index.js";
import { closeDashboard } from "../test/verify.js";
import type { VerifyFinding } from "./verify.js";

const repo = resolve(import.meta.dirname, "../../..");
const example = join(repo, "examples/order-table");

// Measure actual implicit CSS tracks, independently of the static rule. Keep these deliberate
// violations out of the registry and outside screens that users can install.
const pairs = Array.from({ length: 144 }, (_, i) => ({ columns: 1 + Math.floor(i / 12), span: 1 + i % 12 }));
const gridProof = [
  'import { Grid, GridItem } from "@/components/ui/grid";',
  'export default { title: "Tests/Grid tracks", component: Grid };',
  "export const Default = { render: () => <>",
  ...pairs.map(({ columns, span }) => `<Grid columns={${columns}} gap="none"><GridItem span={${span}}>x</GridItem></Grid>`),
  '<Grid columns={{base:4,md:2,lg:4}} gap="none"><GridItem span={3}>x</GridItem></Grid>',
  "</> };",
].join("\n");

describe.runIf(existsSync(chromium.executablePath()))("UI installed by the release CLI", () => {
  let browser: Browser;
  let server: DashboardServer;
  let copy: ReturnType<typeof testRun> | undefined;
  let dir: string;
  let page: Page;
  let errors: string[];
  beforeAll(async () => {
    copy = testRun("dashboard");
    dir = copy.dir;
    const root = join(dir, "examples/order-table");
    for (const file of ["tokens", "registry", "dist/tokens.css", "package.json"]) {
      cpSync(join(repo, "design-system", file), join(dir, "design-system", file), { recursive: true });
    }
    for (const file of ["package.json", "pottery.config.ts", "tsconfig.json", "vite.config.ts", ".pottery/preview.tsx", "src/styles/global.css"]) {
      cpSync(join(example, file), join(root, file), { recursive: true });
    }
    execFileSync(process.execPath, [join(repo, "packages/cli/dist/index.js"), "add", "--examples",
      "data-table", "table", "overflow", "search-panel", "tags-input", "menubar", "popover", "textarea", "drag-drop", "card", "grid", "stat", "tabs", "drawer", "sheet", "scroll-area", "list-page", "kanban-board",
      "dashboard-overview", "dashboard-comparison", "billing-page", "direction", "card-grid", "editable", "dialog"], { cwd: root });
    writeFileSync(join(root, "src/pages/grid-proof.stories.tsx"), gridProof, { flag: "wx" });
    server = await startDashboard({ root, port: 5800 + 2 * Math.floor(Math.random() * 250) });
    browser = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
  }, 90_000);

  afterAll(async () => {
    await closeDashboard(copy, browser?.close(), server?.close());
  }, 30_000);

  beforeEach(async () => {
    errors = [];
    await openPage();
  });

  async function openPage(hasTouch = false) {
    page = await browser.newPage({ hasTouch, viewport: { width: 1280, height: 800 }, locale: "ko-KR", reducedMotion: "reduce" });
    page.setDefaultTimeout(12_000);
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", m => {
      if (m.type() === "error" || m.type() === "warning") errors.push(m.text().slice(0, 200));
    });
  }

  afterEach(async () => {
    await page?.close();
    expect(errors).toEqual([]);
  });

  const settle = () => page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });

  async function open(story: string, width = 1280, height = 800, scale = 100) {
    await page.setViewportSize({ width, height });
    const [id, state] = story.split("::");
    const name = "src/" + (id.startsWith("pages/") ? id : "components/ui/" + id) + ".stories.tsx::" + (state ?? "Default");
    const url = new URL("/__pottery/preview", server.previewUrl);
    url.search = new URLSearchParams({ lang: "ko", story: name }).toString();
    await page.goto(url.href);
    await page.waitForFunction(() => document.querySelector("#root > *,[role=dialog]"));
    await page.evaluate(n => { document.documentElement.style.fontSize = n + "%"; }, scale);
    await settle();
    expect(await page.locator("[data-pottery-error]").count()).toBe(0);
  }
  const issues = () => page.evaluate<VerifyFinding[]>("window.__POTTERY_LAYOUT__()");
  const check = async () => expect((await issues()).filter(i => i.severity === "error")).toEqual([]);

  it.each(["dialog::Default", "sheet::Right"])("keeps focus inside %s when an open panel shrinks", { timeout: 36_000 }, async story => {
    await open(story, 360, 800, 200);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    const popup = page.getByRole("dialog");
    await popup.waitFor();
    await settle();
    const active = await popup.locator("input:focus,button:focus").elementHandle();
    expect(active).toBeTruthy();
    await page.setViewportSize({ width: 360, height: 280 });
    // Re-focusing or clicking would let the browser fix the scroll offset for us.
    await expect.poll(() => active!.evaluate(el => {
      const scroll = el.closest('[data-slot="dialog-scroll"],[data-slot="sheet"]')!;
      const rect = el.getBoundingClientRect(), view = scroll.getBoundingClientRect();
      return el === document.activeElement && rect.top >= view.top - 1 && rect.bottom <= view.bottom + 1;
    })).toBe(true);
    expect(await page.evaluate("window.__POTTERY_FOCUS__()")).toBeNull();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // A reader can still scroll back to the heading without the observer snapping back.
    const scroll = popup.locator('[data-slot="dialog-scroll"]').or(page.locator('[data-slot="sheet"]'));
    await scroll.evaluate(el => { el.scrollTop = 0; });
    await settle();
    expect(await scroll.evaluate(el => el.scrollTop)).toBe(0);
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "hidden" });
    await expect.poll(() => page.getByRole("button").first().evaluate(el => el === document.activeElement)).toBe(true);
  });

  it("keeps a rejected edit and its focused control in view after the error wraps", { timeout: 36_000 }, async () => {
    await page.close();
    await openPage(true);
    await open("editable::Failed", 360, 280, 200);
    const input = page.getByRole("textbox", { name: "표시 이름" });
    const save = page.getByRole("button", { name: "저장", exact: true });
    const trigger = page.getByRole("button", { name: "수정 표시 이름" });
    await page.keyboard.press("Tab");
    for (const source of ["button", "tap", "input"]) {
      expect(await trigger.evaluate(el => el === document.activeElement)).toBe(true);
      await page.keyboard.press("Enter");
      await page.keyboard.press("y");
      if (source === "button") {
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        expect(await save.evaluate(el => el === document.activeElement)).toBe(true);
      }
      if (source === "tap") await save.tap();
      else await page.keyboard.press("Enter");
      const alert = page.getByRole("alert");
      await alert.waitFor();
      await settle();
      expect(await input.inputValue()).toBe("y");
      // Locator clicks and focus() would automatically scroll the problem out of sight.
      const focused = source === "input" ? input : save;
      expect(await focused.evaluate(el => el === document.activeElement)).toBe(true);
      for (const item of [focused, alert]) {
        expect(await item.evaluate(el => {
          const r = el.getBoundingClientRect();
          return r.top >= -1 && r.bottom <= window.innerHeight + 1;
        }), source).toBe(true);
      }
      await check();
      await page.keyboard.press("Escape");
      await settle();
    }
    expect(await trigger.evaluate(el => el === document.activeElement)).toBe(true);
  });

  it("keeps focus and the uncommitted tag visible when prior rows grow above it", { timeout: 36_000 }, async () => {
    await page.close();
    await openPage(true);
    await open("tags-input", 360, 280, 200);
    const field = page.getByRole("textbox", { name: "주제" });
    await field.tap();
    for (const text of ["등산", "붉은 장미와 흰 장미", "다른 긴 이름", "남길 값"]) {
      await field.fill(text);
      await field.press("Enter");
      await settle();
      expect(await field.evaluate(el => {
        const r = el.getBoundingClientRect();
        return el === document.activeElement && r.top >= 0 && r.bottom <= window.innerHeight;
      }), text).toBe(true);
    }
    expect(await field.inputValue()).toBe("남길 값");
    expect(await field.getAttribute("aria-invalid")).toBe("true");
    const notice = page.getByRole("status");
    expect(await notice.textContent()).toContain("5개까지");
    expect(await notice.evaluate(el => el.getBoundingClientRect().bottom <= window.innerHeight)).toBe(true);
    await page.getByRole("button", { name: "음악 삭제" }).tap();
    await expect.poll(() => field.getAttribute("aria-invalid")).toBeNull();
    expect(await field.inputValue()).toBe("남길 값");
    await page.getByRole("button", { name: "추가", exact: true }).tap();
    expect(await field.inputValue()).toBe("");
    expect(await page.getByRole("button", { name: "남길 값 삭제" }).count()).toBe(1);
    await check();
  });

  it("uses panel width for fields, keeps native dates and both actions legible at 2× touch scale", { timeout: 45_000 }, async () => {
    await page.close();
    await openPage(true);
    await open("search-panel::Searched", 320, 640, 200);
    const action = page.getByRole("button", { name: "검색", exact: true });
    await action.tap();
    await page.getByText(/검색했어요/).waitFor();
    await settle();
    const dates = await page.locator('input[type="date"]').evaluateAll(inputs => inputs.map(input => {
      const style = getComputedStyle(input);
      return (input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) / parseFloat(style.fontSize);
    }));
    expect(await issues(), "date content widths (em) " + dates.join(", ")).toEqual([]);
    expect(dates).toHaveLength(2);
    for (const width of dates) expect(width).toBeGreaterThanOrEqual(6.75);
    for (const button of [action, page.getByRole("button", { name: "초기화" })]) {
      expect(await button.evaluate(el => {
        const run = document.createRange();
        run.selectNodeContents(el);
        return run.getClientRects().length;
      })).toBe(1);
    }
    await page.getByRole("button", { name: "초기화" }).tap();
    await open("search-panel::TwoColumns", 1440, 920);
    const panel = page.getByRole("search");
    const size = (width: number) => panel.evaluate((form, w) => {
      form.style.width = w + "px";
      const grid = form.querySelector('[data-slot="search-panel-fields"]')!;
      const field = grid.querySelector('[data-slot="search-field"]')!;
      return {
        columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length,
        overflow: form.scrollWidth - form.clientWidth,
        entry: field.lastElementChild!.getBoundingClientRect().width,
      };
    }, width);
    expect(await size(320)).toMatchObject({ columns: 1, overflow: 0 });
    expect(await size(880)).toMatchObject({ columns: 2, overflow: 0 });
    await panel.locator('[data-slot="search-field"] > label').evaluateAll(labels => {
      for (const el of labels) el.textContent = "LongUnbrokenLabel".repeat(12);
    });
    const large = await size(1060);
    expect(large).toMatchObject({ columns: 4, overflow: 0 });
    expect(large.entry).toBeGreaterThan(280);
    await check();
  });

  it("hands immediate End to Overflow on its first open frame without changing keyboard entry", { timeout: 36_000 }, async () => {
    await open("overflow::Constrained");
    const more = page.getByRole("button", { name: "더보기" });
    const menu = page.getByRole("menu");
    const focused = () => page.evaluate(() => document.activeElement?.textContent?.trim());
    // Sample before the next frame's autofocus can hide a lost first keystroke.
    await more.evaluate(trigger => {
      trigger.addEventListener("pointerdown", () => {
        const observe = () => {
          const popup = document.querySelector<HTMLElement>('[role="menu"][data-open]');
          if (!popup?.getClientRects().length) {
            requestAnimationFrame(observe);
            return;
          }
          trigger.setAttribute("data-first-focus", String(popup.contains(document.activeElement)));
        };
        requestAnimationFrame(observe);
      }, { once: true, capture: true });
    });
    await more.click();
    await menu.waitFor();
    await page.keyboard.press("End");
    await expect.poll(focused).toBe("버전 기록");
    await expect.poll(() => more.getAttribute("data-first-focus")).toBe("true");
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    await expect.poll(focused).toBe("더보기");
    await page.keyboard.press("ArrowDown");
    await expect.poll(focused).toBe("링크 복사");
    await page.keyboard.press("End");
    await expect.poll(focused).toBe("버전 기록");
    await page.keyboard.press("Home");
    await expect.poll(focused).toBe("링크 복사");
    await page.keyboard.press("Escape");
    await expect.poll(focused).toBe("더보기");
    await check();
  });

  it("keeps the gallery gutter and checks the intermediate RTL resize frames", { timeout: 40_000 }, async () => {
    await open("pages/card-grid");
    const card = page.locator('[data-slot="card"]');
    const measure = () => page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      return [rect("input").width, rect('[data-slot="card"]').width, rect('[data-slot="card-footer"]').top];
    });
    expect(await card.count()).toBe(6);
    const before = await measure();
    await page.locator("input").first().fill("Orbit");
    await expect.poll(() => card.count()).toBe(1);
    await settle();
    const after = await measure();
    after.forEach((v, i) => expect(Math.abs(v - before[i])).toBeLessThan(1));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open("direction::RightToLeft");
    const widths = await page.evaluateHandle(() => {
      const doc = document.documentElement;
      const frames: number[] = [];
      const sample = () => {
        if (innerWidth === 360) frames.push(doc.scrollWidth - doc.clientWidth);
        if (frames.length < 16) requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
      return frames;
    });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForFunction(frames => frames.length === 16, widths);
    expect(Math.max(...await widths.jsonValue())).toBe(0);
    await widths.dispose();
    const tab = page.getByRole("tab").last();
    await tab.click();
    expect(await tab.getAttribute("aria-selected")).toBe("true");
  });

  it("reserves comparison space and gives a nested dialog first use of Escape", { timeout: 45_000 }, async () => {
    await page.addInitScript(() => {
      if (window.top === window) Object.defineProperty(Element.prototype, "requestFullscreen", {
        configurable: true, value: () => Promise.reject(new Error("embedded test")),
      });
    });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(server.url + "/#components/" + encodeURIComponent("src/components/ui/dialog.stories.tsx::Default"));
    const preview = page.locator(".preview");
    await preview.getByRole("button", { name: "라이트·다크 모드 비교" }).click();
    const toggle = preview.getByRole("button", { name: "전체 화면", exact: true });
    await toggle.click();
    await page.locator(".preview.expanded").waitFor();
    await page.setViewportSize({ width: 360, height: 280 });
    await settle();
    const panes = preview.locator("iframe");
    expect(await panes.count()).toBe(2);
    const heights = () => panes.evaluateAll(frames => frames.map(f => f.getBoundingClientRect().height));
    await expect.poll(async () => Math.min(...await heights())).toBeGreaterThan(80);
    expect(await page.locator(".rail").evaluate(el => !!el.closest("[inert]"))).toBe(true);
    const tools = preview.getByRole("button", { name: "미리보기 도구" });
    await tools.press("Enter");
    await preview.locator(".speed-select").press("Escape");
    expect(await tools.getAttribute("aria-expanded")).toBe("false");
    expect(await tools.evaluate(el => document.activeElement === el)).toBe(true);
    const frame = preview.frameLocator("iframe").nth(1);
    const button = frame.getByRole("button", { name: "이름 변경" });
    await button.press("Enter");
    const dialog = frame.getByRole("dialog");
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await expect.poll(() => button.evaluate(el => el.ownerDocument.activeElement === el)).toBe(true);
    expect(await page.locator(".preview.expanded").count()).toBe(1);
    await page.keyboard.press("Escape");
    await toggle.waitFor();
    await expect.poll(() => toggle.evaluate(el => document.activeElement === el)).toBe(true);
    expect(await page.locator(".rail").evaluate(el => !!el.closest("[inert]"))).toBe(false);
  });

  it("keeps a long mobile theme review in one scrollport with a reachable Apply", { timeout: 45_000 }, async () => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(server.url + "/#theme");
    const fields = page.locator(".editor-body input.pill-input");
    for (const [i, color] of ["#316fee", "#71757d", "#d2343c", "#c37704", "#1f8a4b", "#1075bd"].entries()) {
      await fields.nth(i).fill(color);
      await fields.nth(i).press("Tab");
    }
    const foot = page.locator(".editor-foot");
    await foot.locator(".foot-bar [aria-expanded]").click();
    await foot.locator(".change").nth(5).waitFor({ state: "attached" });
    const apply = foot.locator(".primary");
    await expect.poll(() => apply.isEnabled()).toBe(true);
    const position = () => apply.evaluate(el => el.getBoundingClientRect().bottom);
    const bottom = await position();
    expect(bottom).toBeLessThanOrEqual(800);
    const summary = foot.locator(".edit-summary");
    expect(await summary.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    for (const area of [foot, foot.locator(".changes")]) {
      expect(await area.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    }
    await summary.press("End");
    await expect.poll(() => summary.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop)).toBeLessThanOrEqual(1);
    expect(await position()).toBeCloseTo(bottom, 0);
    expect(await apply.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    })).toBe(true);
  });

  it("matches grid-span findings to browser tracks for all 144 pairs and a narrowing row", { timeout: 40_000 }, async () => {
    const theme = buildThemeIndex(generateTokens(readTokenSource(join(dir, "design-system"))));
    const result = checkTsx(gridProof, {
      file: "src/pages/grid-proof.stories.tsx", theme, rules: resolveRules(), spec: new Map(), localVars: new Set(),
    });
    const findings = result.findings.filter(f => f.rule === "grid-span");
    expect(result.review).toEqual([]);
    await open("pages/grid-proof", 360);
    const grids = page.locator('[data-slot="grid"]');
    const tracks = () => grids.evaluateAll(els => els.map(el => getComputedStyle(el).gridTemplateColumns.split(" ").length));
    const narrow = await tracks();
    expect(narrow).toHaveLength(pairs.length + 1);
    const implicit: number[] = [];
    for (const [row, { columns, span }] of pairs.entries()) {
      expect(narrow[row], `columns=${columns} span=${span}`).toBe(Math.max(columns, span));
      if (narrow[row] > columns) implicit.push(row + 4);
    }
    expect(implicit).toHaveLength(66);
    expect(findings.map(f => f.line)).toEqual([...implicit, pairs.length + 4]);
    expect(findings.at(-1)?.message).toContain("md");
    expect(narrow.at(-1)).toBe(4);
    for (const [width, count] of [[820, 3], [1280, 4]]) {
      await page.setViewportSize({ width, height: 800 });
      await settle();
      expect((await tracks()).at(-1)).toBe(count);
    }
  });

  it("keeps known section anchors and exposes the active series without hover", { timeout: 90_000 }, async () => {
    const start = async (selector: string) => {
      const target = page.locator(selector).first();
      await target.waitFor({ state: "visible" });
      return (await target.boundingBox())!.y;
    };
    for (const id of ["billing-page", "dashboard-overview", "dashboard-comparison"]) {
      const first = id === "billing-page" ? "[data-slot=card]" : "[data-slot=stat]";
      await open("pages/" + id + "::Loading", 360, 800, 200);
      const pending = await start(first);
      await open("pages/" + id, 360, 800, 200);
      await page.waitForFunction(() => !document.querySelector('[data-slot=card][aria-busy=true]'));
      expect(Math.abs(await start(first) - pending), id).toBeLessThanOrEqual(1);
      await check();
      if (id === "billing-page") continue;

      const group = page.locator("[data-slot=chart-group]");
      const trigger = group.getByRole("button").first();
      const list = group.locator("[data-slot=chart-values]");
      expect(await group.locator("figure").isVisible()).toBe(false);
      await trigger.focus();
      await page.keyboard.press("Enter");
      await list.waitFor({ state: "visible" });
      expect(await list.locator("dt").count()).toBeGreaterThan(1);
      expect(await list.innerText()).toContain("원");
      const mark = await trigger.locator("svg").boundingBox();
      expect(mark!.width).toBeGreaterThanOrEqual(14);
      await page.keyboard.press("Space");
      await list.waitFor({ state: "hidden" });
      expect(await trigger.evaluate(el => document.activeElement === el)).toBe(true);

      await page.setViewportSize({ width: 1280, height: 800 });
      await page.evaluate(() => document.documentElement.style.fontSize = "100%");
      await group.locator("figure").waitFor({ state: "visible" });
      await trigger.click();
      await page.locator("[data-slot=card]").filter({ has: group }).locator("[data-slot=toggle-group] button").nth(1).click();
      await settle();
      expect(await list.innerText()).not.toContain("원");
      expect(await list.locator("dt").count()).toBeGreaterThan(1);
      await check();
    }
  });

  it("shares comparison tracks only within a row and catches the old displacement", { timeout: 60_000 }, async () => {
    const lines = (slot: string) => page.locator('[data-slot="' + slot + '"]').evaluateAll(els =>
      els.map(el => Math.round(el.getBoundingClientRect().top)));
    for (const name of ["Independent", "FooterAligned", "Comparison"]) {
      await open("card::" + name, 820);
      // The title boxes themselves stretch to the shared track. Measure actual lines.
      const titles = await page.locator("[data-slot=card-title]").evaluateAll(list => list.map(el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().height;
      }));
      expect(titles[1]).toBeGreaterThan(titles[0]);
      for (const slot of ["card-description", "card-content", "card-footer"]) {
        const [a, b] = await lines(slot);
        const aligned = name === "Comparison" || name === "FooterAligned" && slot === "card-footer";
        const delta = Math.abs(a - b);
        if (aligned) expect(delta, name + " " + slot).toBeLessThanOrEqual(1);
        else expect(delta, name + " " + slot).toBeGreaterThan(1);
      }
      await check();
    }
    const cell = page.locator("[data-slot=card-content]").first();
    await cell.evaluate(el => { el.style.transform = "translateY(28px)"; });
    expect(await issues()).toContainEqual(expect.objectContaining({ severity: "error", message: expect.stringContaining("28.0px") }));
    await open("card::Stress", 820);
    const before = await lines("card-content");
    expect(before[0]).toBe(before[1]);
    expect(before[2]).toBe(before[3]);
    expect(before[2]).toBeGreaterThan(before[1]);
    await page.getByRole("button").first().click();
    await settle();
    expect(await lines("card-content")).toEqual(before);
    await open("stat::DifferentLabels", 850);
    const values = await lines("stat-value");
    expect(values.length).toBeGreaterThan(1);
    expect(values[0]).toBe(values[1]);
    await check();
    await open("grid", 320, 640, 200);
    await check();
  });

  it("reaches the end of a bounded area, the last tab and close actions at 200%", { timeout: 60_000 }, async () => {
    await open("scroll-area::MaxHeight", 320, 640, 200);
    const viewport = page.locator("[data-slot=scroll-area-viewport]");
    await viewport.hover();
    await page.mouse.wheel(0, 5000);
    await expect.poll(() => viewport.evaluate(el => {
      const item = el.querySelector("li:last-child")!.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      return item.bottom <= box.bottom + 1 && item.top >= box.top - 1;
    })).toBe(true);
    await check();
    await open("tabs", 320, 640, 200);
    await page.keyboard.press("Tab");
    await page.keyboard.press("End");
    await expect.poll(() => page.getByRole("tab").last().evaluate(el => {
      const r = el.getBoundingClientRect();
      return document.activeElement === el && r.left >= 0 && r.right <= innerWidth;
    })).toBe(true);
    await check();
    for (const target of ["sheet::Left", "drawer::Open"]) {
      await open(target, 360, 280, 200);
      if (target.startsWith("sheet")) await page.getByRole("button", { name: "안건" }).click();
      const popup = page.getByRole("dialog");
      await popup.waitFor();
      await settle();
      await check();
      const close = popup.getByRole("button", { name: "닫기" }).last();
      await close.focus();
      await settle();
      expect(await page.evaluate("window.__POTTERY_FOCUS__()")).toBeFalsy();
      await page.keyboard.press("Enter");
      await popup.waitFor({ state: "hidden" });
      if (target.startsWith("sheet")) {
        await expect.poll(() => page.getByRole("button", { name: "안건" }).evaluate(el => el === document.activeElement)).toBe(true);
      }
    }
  });

  it("reaches wrapped actions and avoids a second scroll for expanding input", { timeout: 60_000 }, async () => {
    await open("drag-drop::Sortable", 320, 640, 200);
    await check();
    const down = page.getByRole("button", { name: "A 아래로 이동" });
    await down.press("Enter");
    await expect.poll(() => page.getByRole("status").filter({ hasText: "A 항목" }).textContent()).toContain("2");
    await check();
    await open("textarea::AutoGrow", 320, 640, 200);
    const text = page.getByRole("textbox");
    const dimensions = () => text.evaluate(element => {
      const css = getComputedStyle(element);
      return { remaining: element.scrollHeight - element.clientHeight, height: element.clientHeight, line: parseFloat(css.lineHeight) };
    });
    const pasted = await dimensions();
    expect(pasted.remaining).toBeLessThanOrEqual(1);
    await text.fill("");
    const empty = await dimensions();
    expect(pasted.height).toBeGreaterThan(empty.height);
    expect(empty.height).toBeGreaterThanOrEqual(empty.line * 3);
    await text.fill("여러 줄로 나뉘는 주소\n".repeat(9));
    expect((await dimensions()).remaining).toBeLessThanOrEqual(1);
    await check();
  });

  it("exposes scrollable text and tabs past the entire menubar, including after End", { timeout: 60_000 }, async () => {
    await open("popover::Open", 360, 280, 200);
    const popup = page.locator("[data-slot=popover]");
    await expect.poll(() => popup.evaluate(el => el.tabIndex)).toBe(0);
    await popup.focus();
    await page.keyboard.press("End");
    await expect.poll(() => popup.evaluate(el => el.scrollTop > 0 && el.scrollHeight - el.scrollTop <= el.clientHeight + 1)).toBe(true);
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "hidden" });
    await expect.poll(() => page.getByRole("button", { name: "링크 만료일" }).evaluate(el => el === document.activeElement)).toBe(true);

    await open("menubar", 360, 280, 200);
    await page.getByRole("menubar").evaluate(bar => {
      const before = document.createElement("button");
      const after = document.createElement("button");
      before.textContent = "Before";
      after.textContent = "After";
      bar.before(before);
      bar.after(after);
    });
    const file = page.getByRole("menuitem", { name: "파일" });
    const menu = page.getByRole("menu");
    for (const [key, name] of [["Tab", "After"], ["Shift+Tab", "Before"], ["Escape", "파일"]]) {
      await file.press("Enter");
      await menu.waitFor();
      await expect.poll(() => menu.evaluate(el => el.contains(document.activeElement))).toBe(true);
      await page.keyboard.press("End");
      await expect.poll(() => menu.evaluate(el => {
        const r = document.activeElement?.getBoundingClientRect();
        return !!r && el.scrollTop > 0 && r.top >= 0 && r.bottom <= innerHeight;
      })).toBe(true);
      await check();
      await page.keyboard.press(key);
      await menu.waitFor({ state: "hidden" });
      await expect.poll(() => page.evaluate(() => document.activeElement?.textContent)).toBe(name);
    }
  });

  it("does not strand focus behind a pinned column and keeps disclosure widths stable", { timeout: 65_000 }, async () => {
    const host = page.locator("[data-slot=table-container]");
    const pinned = () => host.locator("th").nth(1).evaluate(el => getComputedStyle(el).position);
    // Too narrow to show the pinned column beside the widest other one: the pin is released.
    await open("data-table::Adjustable", 360, 760, 200);
    expect(await pinned()).not.toBe("sticky");
    for (const direction of ["ltr", "rtl"]) {
      await open("data-table::Adjustable", 440, 760, 200);
      await host.focus();
      await host.evaluate((el, dir) => {
        el.dir = dir;
        el.scrollLeft = dir === "rtl" ? -el.scrollWidth : el.scrollWidth;
      }, direction);
      await settle();
      const geometry = () => host.evaluate(el => [
        el.clientWidth, ...Array.from(el.querySelectorAll("th"), cell => cell.getBoundingClientRect().width),
      ]);
      expect(await host.evaluate(el => Math.abs(el.scrollLeft))).toBeGreaterThan(100);
      expect(await pinned()).toBe("sticky");
      const sizes = await geometry();
      for (const key of ["Tab", "Tab", "Tab", "Shift+Tab", "Tab", "Tab", "Tab", "Tab"]) {
        await page.keyboard.press(key);
        await settle();
        expect(await page.evaluate("window.__POTTERY_FOCUS__()")).toBeFalsy();
        expect(await host.evaluate(el => {
          const control = document.activeElement!;
          const box = control.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return el.contains(control) && control.contains(hit);
        }), direction + " " + key).toBe(true);
      }
      const disclosure = host.locator("[data-slot=table-disclosure]").first();
      expect(await disclosure.evaluate(el => el === document.activeElement)).toBe(true);
      const label = await disclosure.textContent();
      await page.keyboard.press("Enter");
      await settle();
      expect(await disclosure.getAttribute("aria-expanded")).toBe("true");
      expect(await disclosure.textContent()).toBe(label);
      expect(await geometry()).toEqual(sizes);
      await page.keyboard.press("Space");
      await settle();
      expect(await disclosure.getAttribute("aria-expanded")).toBe("false");
      expect(await geometry()).toEqual(sizes);
      await check();
    }
    await open("table::Faded", 360, 720, 200);
    const boundaries = () => page.locator("thead th").evaluateAll(cols => cols.map(c => c.getBoundingClientRect().width));
    const start = await boundaries();
    await page.locator("[data-slot=table-disclosure]").first().click();
    await settle();
    expect(await boundaries()).toEqual(start);
  });

  it("retains the actual column boundaries, selection and pagination through unequal pages", { timeout: 50_000 }, async () => {
    await open("pages/list-page");
    const nav = page.locator("[data-slot=pagination] nav");
    const first = page.locator("tbody tr").first();
    const next = nav.getByRole("button", { name: "다음 페이지" });
    const boundaries = () => page.locator("thead th").evaluateAll(els => els.map(el => {
      const r = el.getBoundingClientRect();
      return [Math.round(r.left), Math.round(r.right)];
    }));
    const original = await first.textContent();
    const select = first.getByRole("checkbox");
    await select.click();
    await settle();
    const start = await boundaries();
    expect(start.length).toBeGreaterThan(2);
    const top = await nav.evaluate(el => el.getBoundingClientRect().top);
    for (let i = 2; i <= 3; i++) {
      await next.press("Enter");
      await expect.poll(() => nav.locator('[aria-current="page"]').textContent()).toBe(String(i));
      await settle();
      expect(await first.textContent()).not.toBe(original);
      expect(await boundaries()).toEqual(start);
      expect(await nav.evaluate(el => el.getBoundingClientRect().top)).toBeCloseTo(top, 0);
      expect(await next.evaluate(el => document.activeElement === el)).toBe(true);
      await check();
    }
    await nav.getByRole("button", { name: "1", exact: true }).click();
    await expect.poll(() => first.textContent()).toBe(original);
    expect(await select.getAttribute("aria-checked")).toBe("true");
    const text = page.locator("td [data-slot=table-disclosure]").first();
    const value = await text.textContent();
    await text.press("Enter");
    expect(await text.getAttribute("aria-expanded")).toBe("true");
    expect(await text.textContent()).toBe(value);
    expect(await text.locator("span").evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    await text.press("Space");
    expect(await text.getAttribute("aria-expanded")).toBe("false");
    expect(await text.evaluate(el => el === document.activeElement)).toBe(true);
    expect(await boundaries()).toEqual(start);
  });

  it("keeps the overlay inside one item, cancelling then committing in the dashboard iframe", { timeout: 60_000 }, async () => {
    await page.addInitScript(() => {
      if (window.top !== window) return;
      const observer = new MutationObserver(() => {
        if (!document.head) return;
        observer.disconnect();
        const el = document.createElement("meta");
        el.name = "referrer";
        el.content = "no-referrer";
        document.head.appendChild(el);
      });
      observer.observe(document, { subtree: true, childList: true });
    });
    await page.setViewportSize({ width: 1900, height: 980 });
    await page.goto(server.url + "/#components/" + encodeURIComponent("src/pages/kanban-board.stories.tsx::Default"));
    const frame = page.frameLocator("iframe").first();
    const items = frame.locator("[data-drag-item]");
    const source = items.first();
    await source.waitFor();
    expect(await source.evaluate(el => el.ownerDocument.referrer)).toBe("");
    const original = () => items.evaluateAll(list => list.map(el => el.getAttribute("data-drag-item")));
    const keys = await original();
    const selected = keys[0]!;
    expect(keys.length).toBeGreaterThan(2);
    const target = frame.locator("[data-drop-zone]").nth(1);
    const active = frame.locator("[data-slot=drag-overlay]");
    const drag = async () => {
      const grip = (await source.locator("[data-drag-handle]").boundingBox())!;
      const dest = (await target.boundingBox())!;
      await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
      await page.mouse.down();
      await page.mouse.move(dest.x + dest.width / 2, dest.y + 8, { steps: 6 });
      await active.waitFor();
      const text = await active.innerText();
      expect(keys.filter(key => text.includes(key!))).toEqual([selected]);
      expect(await frame.locator("[data-dragging=true]").count()).toBe(1);
      expect((await active.boundingBox())!.width).toBeLessThanOrEqual((await source.boundingBox())!.width + 1);
    };
    await drag();
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await active.waitFor({ state: "hidden" });
    expect(await original()).toEqual(keys);
    await drag();
    await page.mouse.up();
    await active.waitFor({ state: "hidden" });
    await expect.poll(() => target.locator("[data-drag-item]").first().getAttribute("data-drag-item")).toBe(selected);
    expect((await original()).filter(key => key !== selected)).toEqual(keys.slice(1));
  });
});
