// Evaluate rendered behavior in a disposable consumer after reviewing the generated TSX.
// No score depends on a specific component name or on trusting the model's explanation.
import { chromium } from "playwright";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { checked, namesFor } from "./report.mjs";
import { focusVisibility, measureLayout } from "../../../packages/dashboard/runtime/layout.js";

const label = (page, name) => page.getByRole("button", { name }).first();
const view = async (page, width, height, scale = 100) => {
  await page.setViewportSize({ width, height });
  await page.evaluate(n => { document.documentElement.style.fontSize = n + "%"; }, scale);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(180);
};
const over = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const layout = page => page.evaluate(measureLayout);
async function checkFocus(page) {
  await page.waitForTimeout(60);
  return page.evaluate(focusVisibility);
}
const eq = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;
const onText = (p, value) => p.evaluate(v => {
  // React can split a number and its unit into adjacent text nodes. Locate the smallest
  // element containing the full value, then measure its first glyph, not the wrapper.
  const elements = Array.from(document.querySelectorAll("#root *")).reverse();
  for (const el of elements) {
    if (!el.textContent.includes(v) || !el.getClientRects().length) continue;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let at = el.textContent.indexOf(v);
    for (let n; (n = walk.nextNode()); ) {
      if (at >= n.length) { at -= n.length; continue; }
      const range = new Range();
      range.setStart(n, at);
      range.setEnd(n, Math.min(at + v.length, n.length));
      const first = range.getClientRects()[0];
      if (first?.width) return { x: first.x, y: first.y };
      break;
    }
  }
  return null;
}, value);

export const tests = {
  async peers(p, record) {
    const name = "이번 달 작업실에서 처음 수업에 참여한 방문객";
    await view(p, 690, 620);
    const points = await Promise.all(["도착", name, "11시 기준", "12시 기준", "7명", "135명"].map(v => onText(p, v)));
    const actions = p.getByRole("button", { name: /내역/ });
    const boxes = await Promise.all((await actions.all()).map(el => el.boundingBox()));
    record("names", points.every(Boolean) && boxes.length === 2);
    record("row", points[0]?.x < points[1]?.x && eq(points[0]?.y, points[1]?.y), points);
    record("aligned", eq(points[2]?.y, points[3]?.y) && eq(points[4]?.y, points[5]?.y) && eq(boxes[0]?.y, boxes[1]?.y), boxes);
    await view(p, 360, 660);
    const before = await onText(p, "도착"), after = await onText(p, name);
    record("stack", eq(before?.x, after?.x) && before?.y < after?.y && await over(p) <= 1);
    const count = () => p.locator("body").innerText().then(t => t.split(name).length);
    const n = await count();
    await actions.nth(1).click();
    record("action", await count() > n);
  },
  async panel(p, record) {
    await view(p, 360, 280, 200);
    const open = label(p, /배합 편집/);
    await open.click();
    await p.waitForTimeout(300);
    const first = p.getByLabel(/^점토\s*1$/).first();
    const last = p.getByLabel(/^점토\s*12$/).first();
    record("fields", await first.inputValue() === "1" && await last.inputValue() === "12");
    const issues = await layout(p);
    record("single-scroll", issues.length === 0 && await over(p) <= 1, issues);
    // Do not let a locator automatically scroll hidden controls into view.
    const focus = el => el.evaluate(node => document.activeElement === node);
    const action = label(p, /^적용$/);
    let edited = false, reached = false;
    const missing = [];
    for (let step = 0; step < 21; step++) {
      const problem = await checkFocus(p);
      if (problem) missing.push([step, problem]);
      if (await focus(last)) {
        await p.keyboard.press("ControlOrMeta+a");
        await p.keyboard.type("37");
        edited = true;
      }
      if (edited && await focus(action)) { reached = true; break; }
      await p.keyboard.press("Tab");
    }
    record("keyboard", reached && !missing.length, missing);
    if (!reached) return;
    await p.keyboard.press("Enter");
    await p.waitForTimeout(330);
    record("applied", /마지막 배합\s*37/.test(await p.locator("body").innerText()));
    record("return", await focus(open) && !(await checkFocus(p)));
  },
  async retry(p, record) {
    const field = p.getByLabel(/인계 문구/).first();
    record("existing", await field.inputValue() === "황토");
    await field.fill("백자");
    const save = label(p, /^저장$/);
    await save.focus();
    await p.keyboard.press("Enter");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(800);
    const again = label(p, /다시 시도/);
    record("rejected", await again.isVisible() && !/저장됨/.test(await p.locator("body").innerText()));
    record("draft", await field.inputValue() === "백자");
    await again.click();
    await p.waitForTimeout(820);
    const body = await p.locator("body").innerText();
    record("retried", /저장됨/.test(body) && body.includes("백자") && !(await again.isVisible()));
  },
  async layers(p, record) {
    const open = label(p, /작업 설정/), select = p.getByRole("combobox", { name: /작업실/ }).first();
    await open.click();
    await select.click();
    await p.getByRole("option", { name: "남관" }).waitFor();
    await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    record("top-only", await select.isVisible() && await select.evaluate(el => el === document.activeElement && el.getAttribute("aria-expanded") !== "true"));
    await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    record("return", !(await select.isVisible()) && await open.evaluate(el => el === document.activeElement));
    await open.click();
    await select.click();
    await p.getByRole("option", { name: "남관" }).click();
    await label(p, /적용/).click();
    await p.waitForTimeout(330);
    record("applied", /현재\s*남관/.test(await p.locator("body").innerText()));
  },
  async ledger(p, record) {
    const headers = () => p.locator("thead th").evaluateAll(els => els.map(el => {
      const r = el.getBoundingClientRect();
      return { x: r.x, w: r.width, name: el.innerText.trim() };
    }));
    const a = await headers();
    const content = async () => (await p.locator("tbody").innerText()).replace(/\s+/g, "");
    record("ordered", /재료.*표본.*질량/.test(a.map(c => c.name).join()) && /백토.*Q1.*12g.*유약.*Q2.*9g/.test(await content()));
    await label(p, /다음/).click();
    const b = await headers();
    record("boundaries", a.length >= 3 && a.length === b.length && a.every((c, i) => eq(c.x, b[i].x) && eq(c.w, b[i].w)), [a, b]);
    const name = "남해안실험실에서만든초장기보관용청자색안료시험용특수시료";
    record("paged", (await content()).includes("Q3") && !(await content()).includes("Q1") && (await content()).includes("105g"));
    await view(p, 360, 660);
    const trigger = p.locator("tbody button").first();
    await trigger.click();
    record("detail", (await content()).includes(name) && (await content()).includes("검정Q3") && await over(p) <= 1);
    await trigger.click();
    record("close", !(await content()).includes("검정Q3"));
    await label(p, /이전/).click();
    record("back", (await content()).includes("Q1"));
  },
  async move(p, record) {
    // Count each item once. A grip's screen reader text may repeat the visible label.
    const order = () => p.locator("[data-drag-item]").evaluateAll(items => items.map(el => {
      const labels = new Set(["제비", "솔", "달", "눈"]);
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode()); ) {
        if (labels.has(n.data.trim()) && !n.parentElement.closest("[aria-hidden=true],.sr-only")) return n.data.trim();
      }
      return "?";
    }).join(""));
    const node = value => p.locator("[data-drag-item]").filter({ has: p.getByText(value, { exact: true }) }).first();
    const start = async () => {
      const src = await node("솔").locator("[data-drag-handle]").first().boundingBox();
      if (!src) throw Error("No visible grip");
      const x = src.x + src.width / 2, y = src.y + src.height / 2;
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + 16, y + 7, { steps: 7 });
      await p.waitForTimeout(100);
    };
    const drop = async value => {
      const box = await node(value).boundingBox();
      await p.mouse.move(box.x + box.width / 2, box.y + 4, { steps: 16 });
      await p.mouse.up();
      await p.waitForTimeout(250);
    };
    record("order", (await order()) === "제비솔달눈");
    await start();
    const overlay = p.locator("[data-slot=drag-overlay]");
    const contents = await overlay.allTextContents();
    record("solo", contents.length === 1 && contents[0].includes("솔") && !/제비|달|눈/.test(contents[0]), contents);
    await p.keyboard.press("Escape");
    await p.mouse.up();
    record("cancel", (await order()) === "제비솔달눈" && !(await overlay.count()));
    await start();
    await drop("제비");
    record("reordered", (await order()) === "솔제비달눈");
    await start();
    await drop("눈");
    record("moved", (await order()) === "제비달솔눈");
    const action = node("솔").getByRole("button", { name: /이동/ }).first();
    await action.focus();
    await p.keyboard.press("Enter");
    await p.waitForTimeout(220);
    record("accessible move", (await order()) === "제비달솔눈" && await node("솔").evaluate(el => {
      const zone = el.closest("[data-drop-zone]");
      return !!zone && zone.textContent.includes("제비");
    }));
  },
};

export async function observe(browser, url, key, screenshot) {
  const p = await browser.newPage({ viewport: { width: 1024, height: 720 }, locale: "ko-KR", reducedMotion: "reduce" });
  await p.route("**/*", route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
  const checks = [], errors = [];
  p.on("pageerror", e => errors.push(e.message.slice(0, 200)));
  p.setDefaultTimeout(3500);
  const record = (what, ok, evidence) => checks.push({ what, ok: Boolean(ok), evidence });
  try {
    await p.goto(url.href, { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => !!document.querySelector("#root")?.textContent, null, { timeout: 12000 });
    await view(p, 1024, 720);
    await tests[key](p, record);
    const issues = await layout(p);
    record("render", (await over(p)) <= 1 && !issues.some(f => f.severity === "error"), issues);
  } catch (error) {
    record("interaction", false, error.message.slice(0, 320));
  } finally {
    record("page errors", errors.length === 0, errors);
    if (screenshot) await p.screenshot({ path: screenshot }).catch(() => {});
    await p.close();
  }
  return checks;
}

export async function observePlan(dir, host, tag = "observed") {
  const url = new URL(host);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) throw Error("Supply a local test server");
  const { plan } = JSON.parse(readFileSync(join(dir, "plan.json"), "utf8"));
  const names = namesFor(plan);
  if (!/^[a-z0-9-]+$/i.test(tag)) throw Error("Choose a local evidence label");
  if ([tag + ".json", ...names.map(name => tag + "-" + name + ".png")].some(name => existsSync(join(dir, name)))) {
    throw Error("Choose a new label to keep earlier observations and screenshots");
  }
  const results = {};
  const browser = await chromium.launch({ args: ["--disable-background-networking"], ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const { key, run, side } of plan) {
      const name = [key, run, side].join("-");
      url.search = name;
      const checks = await observe(browser, url, key, join(dir, tag + "-" + name + ".png"));
      results[name] = checks;
      const failed = checks.filter(c => !c.ok);
      const complete = checked(key, checks);
      console.log(name, complete ? "pass" : failed.map(c => c.what).join(", ") || "incomplete");
      if (!complete) process.exitCode = 1;
    }
  } finally {
    await browser.close();
    writeFileSync(join(dir, tag + ".json"), JSON.stringify(results, null, 2), { flag: "wx" });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await observePlan(...process.argv.slice(2));
