// Fixtures are production builds. Intercept every browser request and serve only known
// build assets from memory. No app server or product data. Timing is local to this run.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const read = file => JSON.parse(readFileSync(file, "utf8"));
const base = "http://127.0.0.1:4180";
const viewport = { width: 1280, height: 800 };
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(null)))));

function instrumentation() {
  const counters = { observers: 0, observations: 0, peak: 0, subscriptions: 0, tasks: [] };
  window.stats = counters;
  if (PerformanceObserver.supportedEntryTypes.includes("longtask")) new PerformanceObserver(list => {
    for (const entry of list.getEntries()) counters.tasks.push([entry.startTime, entry.duration]);
  }).observe({ type: "longtask" });
  window.ResizeObserver = class extends ResizeObserver {
    nodes = new Set();
    observe(node, options) {
      if (!this.nodes.size) counters.observers++;
      if (!this.nodes.has(node)) {
        this.nodes.add(node);
        counters.observations++;
        counters.subscriptions++;
        counters.peak = Math.max(counters.peak, counters.observers);
      }
      super.observe(node, options);
    }
    unobserve(node) {
      if (this.nodes.delete(node)) {
        counters.observations--;
        if (!this.nodes.size) counters.observers--;
      }
      super.unobserve(node);
    }
    disconnect() {
      if (this.nodes.size) counters.observers--;
      counters.observations -= this.nodes.size;
      this.nodes.clear();
      super.disconnect();
    }
  };
  // Elapsed time from dispatch to two animation frames is a repeatable lab probe,
  // not a web vital. Also record the first frame after dispatch.
  window.measure = async work => {
    const start = performance.now();
    work();
    const frame = () => new Promise(done => requestAnimationFrame(() => done(performance.now() - start)));
    const first = await frame();
    const next = await frame();
    return { first, next };
  };
  // The slowest answer to a pointer move while a card is held. Frames that move only the
  // preview are cheap, so the worst one is the frame that changes the drop target.
  window.watchDrag = () => {
    const pending = [];
    const onMove = () => pending.push(window.measure(() => {}));
    window.addEventListener("pointermove", onMove, true);
    return async () => {
      window.removeEventListener("pointermove", onMove, true);
      const times = await Promise.all(pending);
      return { first: Math.max(...times.map(t => t.first)), next: Math.max(...times.map(t => t.next)) };
    };
  };
}

async function table(page, count) {
  const values = await page.evaluate(async () => {
    const q = s => document.querySelector(s);
    const rows = () => document.querySelectorAll("tbody tr").length;
    const click = selector => window.measure(() => q(selector).click());
    const count = rows();
    const truncated = document.querySelectorAll("td button[aria-expanded]").length;
    const select = await click("tbody [data-slot=checkbox]");
    const checked = q("tbody tr").hasAttribute("data-selected");
    const all = await click("thead [data-slot=checkbox]");
    const total = document.querySelectorAll("tbody tr[data-selected]").length;
    const sort = await click("th button");
    const sorted = q("th[aria-sort]")?.getAttribute("aria-sort");
    const scroll = await window.measure(() => {
      const viewport = q("[data-slot=table-container]");
      viewport.scrollTop = viewport.scrollHeight;
    });
    const scrolled = q("[data-slot=table-container]").scrollTop;
    const type = text => window.measure(() => {
      const input = q("input[aria-label='검색']");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const filter = await type("실");
    const filtered = rows();
    const remaining = window.stats.observers;
    const restore = await type("");
    return { count, truncated, select, checked, all, total, sort, sorted, scroll, scrolled, filter, filtered, remaining, restore, restored:rows() };
  });
  assert.equal(values.count, count);
  assert.equal(values.truncated, count / 4);
  assert.equal(values.checked, true);
  assert.equal(values.total, count);
  assert.equal(values.sorted, "ascending");
  assert.ok(values.scrolled > 0);
  assert.equal(values.filtered, count / 4);
  assert.equal(values.restored, count);
  return values;
}

async function board(page, count) {
  const src = await page.locator("[data-drag-item='1'] [data-drag-handle]").boundingBox();
  const dest = await page.locator("[data-drop-zone=B]").boundingBox();
  const x = dest.x + dest.width / 2;
  const drag = async y => {
    await page.mouse.move(src.x + src.width / 2, src.y + src.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 4 });
  };
  const order = () => page.locator("[data-drag-item]").evaluateAll(items => items.map(i => i.dataset.dragItem));
  const original = await order();
  assert.equal(original.length, count);
  const zone = page.locator("[data-drop-zone=B]");
  const top = () => zone.evaluate(el => el.scrollTop);
  await page.evaluate(() => { window.endDrag = window.watchDrag(); });
  await drag(dest.y + dest.height - 5);
  const dragging = await page.evaluate(() => window.endDrag());
  await page.waitForFunction("document.querySelector('[data-drop-zone=B]').scrollTop > 0");
  const preview = page.locator("[data-slot=drag-overlay]");
  assert.equal(await preview.count(), 1);
  assert.equal(await preview.innerText(), "작업 1");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await settle(page);
  const after = await top();
  await settle(page);
  assert.equal(await top(), after);
  assert.deepEqual(await order(), original);
  assert.equal(await preview.count(), 0);
  await zone.evaluate(el => { el.scrollTop = 0; });
  await drag(dest.y + 109);
  await page.evaluate(() => window.addEventListener("pointerup", () => { window.drop = window.measure(() => {}); }, { once: true, capture: true }));
  await page.mouse.up();
  const drop = await page.evaluate(() => window.drop);
  assert.equal(await page.locator("[data-drop-zone=B] [data-drag-item='1']").count(), 1);
  assert.equal(await preview.count(), 0);
  assert.equal(new Set(await order()).size, count);
  assert.deepEqual((await order()).filter(i => i !== "1"), original.filter(i => i !== "1"));
  return { dragging, drop, after };
}

async function kanban(page, count) {
  const cards = page.locator("[data-drag-item]");
  assert.equal(await cards.count(), count);
  const values = await page.evaluate(async () => {
    const q = s => document.querySelector(s);
    const card = '[data-drag-item="T-1"]';
    const total = () => document.querySelectorAll("[data-drag-item]").length;
    const type = text => window.measure(() => {
      const input = q("input[type=search]");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const select = await window.measure(() => q(card + " [data-slot=checkbox]").click());
    const checked = q(card + " article").hasAttribute("data-selected");
    // The first letter keeps every card on screen: the cost of typing alone.
    const key = await type("T");
    const kept = total();
    const filter = await type("실험실");
    const filtered = total();
    const restore = await type("");
    const button = q(card + " [aria-keyshortcuts]");
    button.focus();
    const move = await window.measure(() => button.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true, cancelable: true })));
    const moved = !!q('[data-drop-zone="doing"] ' + card);
    return { select, checked, key, kept, filter, filtered, restore, restored: total(), move, moved };
  });
  assert.equal(values.checked, true);
  assert.equal(values.kept, count);
  assert.equal(values.filtered, Math.ceil(count / 4));
  assert.equal(values.restored, count);
  assert.equal(values.moved, true);
  await page.evaluate(() => scrollTo(0, 0));
  const order = () => cards.evaluateAll(items => items.map(i => i.dataset.dragItem));
  const original = await order();
  const src = await page.locator("[data-drop-zone=todo] [data-drag-item] [data-drag-handle]").first().boundingBox();
  const dest = await page.locator("[data-drop-zone=done]").boundingBox();
  await page.evaluate(() => { window.endDrag = window.watchDrag(); });
  await page.mouse.move(src.x + src.width / 2, src.y + src.height / 2);
  await page.mouse.down();
  await page.mouse.move(dest.x + dest.width / 2, src.y + 120, { steps: 6 });
  const dragging = await page.evaluate(() => window.endDrag());
  assert.equal(await page.locator("[data-slot=drag-overlay]").count(), 1);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.deepEqual(await order(), original);
  return { ...values, dragging };
}

async function sample(browser, dir, name, count) {
  const root = join(dir, name, "dist");
  const manifest = read(join(root, ".vite/manifest.json"));
  const items = Object.values(manifest).flatMap(m => [m.file, ...m.css ?? [], ...m.assets ?? []]);
  const assets = new Map(["index.html", ...items].map(file => {
    if (!/^(index\.html|assets\/[a-zA-Z0-9_.-]+)$/.test(file)) throw Error("Unrecognized asset " + file);
    return ["/" + file, readFileSync(join(root, file))];
  }));
  const page = await browser.newPage({ viewport, reducedMotion: "reduce", locale: "ko-KR", serviceWorkers: "block" });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", e => { if (["warning","error"].includes(e.type())) errors.push(e.text()); });
  try {
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      const body = assets.get(url.pathname);
      if (url.origin !== base || !body) return route.abort();
      const contentType = url.pathname.endsWith(".html") ? "text/html" : url.pathname.endsWith(".css") ? "text/css" : "application/javascript";
      return route.fulfill({ contentType: contentType + "; charset=utf-8", body });
    });
    await page.addInitScript(instrumentation);
    const cdp = await page.context().newCDPSession(page);
    await page.goto(base + "/index.html?" + count);
    await page.locator(name === "table" ? "tbody tr" : "[data-drag-item]").first().waitFor();
    await settle(page);
    const before = await page.evaluate(() => ({ ...window.stats, nodes: document.querySelectorAll("*").length,
      navToReady: performance.now(), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    assert.ok(before.overflow <= 1);
    await cdp.send("HeapProfiler.collectGarbage");
    before.heapMB = (await cdp.send("Runtime.getHeapUsage")).usedSize / 2 ** 20;
    const tests = await { table, board, kanban }[name](page, count);
    await settle(page);
    const stats = await page.evaluate(() => window.stats);
    assert.deepEqual(errors, []);
    assert.equal(stats.observers, before.observers);
    assert.equal(stats.observations, before.observations);
    return { name, count, before, tests, stats };
  } finally {
    await page.close();
  }
}

export function spread(values) {
  const v = [...values].sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  return [v[0], v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2, v.at(-1)].map(n => Math.round(n * 10) / 10);
}
export function summarize(runs) {
  const byCase = new Map();
  for (const r of runs.filter(r => !r.warmup)) {
    const key = [r.name, r.count, r.side].join("-");
    if (!byCase.has(key)) byCase.set(key, []);
    byCase.get(key).push(r);
  }
  return Object.fromEntries([...byCase].map(([key, samples]) => {
    const range = f => spread(samples.map(f));
    const keys = Object.keys(samples[0].tests).filter(s => samples[0].tests[s]?.next != null);
    return [key, { n: samples.length, nodes: range(s => s.before.nodes), observers: range(s => s.before.observers),
      navToReady: range(s => s.before.navToReady), heapMB: range(s => s.before.heapMB), longTasks: range(s => s.stats.tasks.length),
      longest: range(s => Math.max(0, ...s.stats.tasks.map(t => t[1]))),
      ...Object.fromEntries(keys.map(k => [k, range(s => s.tests[k].next)])) }];
  }));
}

async function main([a, b, output, n = "1", ...only]) {
  if (!a || !b || !output || !/^[1-9][0-9]?$/.test(n)) throw Error("Supply two fresh build directories, a new report path, repetitions and optional fixture names");
  if (existsSync(output)) throw Error("Keep original measurements");
  const dirs = { A: resolve(a), B: resolve(b) };
  const [prev, next] = [a, b].map(path => read(join(path, "report.json")));
  for (const key of ["lock","node","vite"]) assert.equal(prev[key], next[key], key);
  const browser = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
  const runs = [];
  const report = { browser: browser.version(), prev, next, viewport, runs };
  try {
    for (const [name, counts] of [["table",[20, 200, 2000]], ["board",[30, 300]], ["kanban",[30, 300]]]) {
      if (only.length && !only.includes(name)) continue;
      assert.equal(prev.fixtures[name].source, next.fixtures[name].source);
      for (const count of counts) {
        for (let i = 0; i <= +n; i++) {
          for (const side of i % 2 ? ["B", "A"] : ["A", "B"]) {
            console.log(name, count, i, side);
            const result = await sample(browser, dirs[side], name, count);
            runs.push({ side, warmup: i === 0, ...result });
          }
        }
      }
    }
    assert.ok(runs.length);
    report.complete = true;
  } finally {
    await browser.close();
    report.summary = summarize(runs);
    writeFileSync(output, JSON.stringify(report, null, 2), { flag: "wx" });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main(process.argv.slice(2));
