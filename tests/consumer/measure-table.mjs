// pnpm --silent --dir tests/consumer measure:table > results.json
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { cpus, platform, tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { build, preview } from "vite";

const root = import.meta.dirname;
const outDir = await mkdtemp(join(tmpdir(), "pottery-table-"));
const viewport = { width: 1280, height: 800 };
const warmups = 2;
const rounds = 20;
const samples = [];
let browser, server;
try {
  const options = { root, logLevel: "error", build: { outDir,
    rolldownOptions: { input: join(root, "table-measure.html") } } };
  await build(options);
  server = await preview({ ...options, preview: { host: "127.0.0.1", port: 0 } });
  browser = await chromium.launch();
  for (const size of [2000, 10000]) {
    // Reverse the order for the second block. Never run the two pages concurrently.
    for (const mode of ["page", "virtual", "virtual", "page"]) await measure(size, mode);
  }
  const summarize = values => {
    const sorted = values.toSorted((a, b) => a - b);
    const half = sorted.length / 2;
    return { n: sorted.length, median: (sorted[half - 1] + sorted[half]) / 2,
      p95: sorted[Math.ceil(sorted.length * 0.95) - 1] };
  };
  const summary = Object.groupBy(samples, s => s.size + "-" + s.mode);
  for (const [key, group] of Object.entries(summary)) {
    summary[key] = Object.fromEntries(["sort", "scroll", "input", "rows", "nodes"].map(name =>
      [name, summarize(group.flatMap(s => s[name]))]));
  }
  console.log(JSON.stringify({ cpu: cpus()[0].model, os: platform(), chromium: browser.version(),
    viewport, warmups, rounds, summary, samples }, null, 2));
} finally {
  await browser?.close();
  await server?.close();
  await rm(outDir, { recursive: true, force: true });
}

async function measure(size, mode) {
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0] + "table-measure.html?mode=" + mode + "&rows=" + size);
  const host = page.locator("[data-slot=table-container]");
  const first = page.locator("tbody tr:has(td[data-slot=table-cell])").first();
  const sort = page.getByRole("button", { name: "Reverse ID order" });
  const edit = page.getByRole("button", { name: "Edit Class for R00001" });
  const input = page.getByRole("textbox", { name: "Edit Class for R00001" });
  const check = page.getByRole("checkbox", { name: "Select R00001" });
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  await edit.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await settle();
  const sample = { size, mode, sort: [], scroll: [], input: [], rows: [], nodes: [] };
  // Measure from the browser event rather than the Playwright round trip.
  async function time(name, event, action) {
    await page.evaluate(type => {
      window.measured = new Promise(resolve => {
        const timeout = setTimeout(() => resolve(null), 5000);
        document.addEventListener(type, () => {
          const start = performance.now();
          requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(timeout); resolve(performance.now() - start); }));
        }, { once: true, capture: true });
      });
    }, event);
    await action();
    const elapsed = await page.evaluate(() => window.measured);
    assert.notEqual(elapsed, null, "missing " + event);
    sample[name].push(Math.round(elapsed * 10) / 10);
  }
  await check.click();
  await sort.focus();
  for (let i = 0; i < rounds + warmups; i++) {
    await time("sort", "click", () => page.keyboard.press("Enter"));
    const expected = i % 2 ? "R00001" : "R" + String(size).padStart(5, "0");
    assert.ok((await first.textContent()).includes(expected), "wrong sorted row");
  }
  assert.ok(await check.isChecked());
  await settle();
  for (let i = 0; i < rounds + warmups; i++) {
    const y = i % 2 ? 0 : 800;
    await time("scroll", "scroll", () => host.evaluate((el, top) => { el.scrollTop = top; }, y));
    const actual = await host.evaluate(el => el.scrollTop);
    if (!i) sample.firstScroll = actual;
    const visible = await host.evaluate(el => {
      const { left, top, width } = el.getBoundingClientRect();
      return document.elementFromPoint(left + width / 2, top + 150)?.closest("tr")?.textContent;
    });
    assert.match(visible ?? "", /R\d{5}/, "empty viewport");
    if (i >= warmups) {
      const key = y ? "down" : "top";
      sample[key] ??= visible;
      assert.equal(visible, sample[key]);
    }
    if (i >= warmups) assert.ok(Math.abs(actual - y) < 3);
    sample.rows.push(await page.locator("tbody tr:has(td[data-slot=table-cell])").count());
    sample.nodes.push(await page.locator("table *").count());
  }
  assert.notEqual(sample.down, sample.top, "scroll did not change the visible row");
  await edit.click();
  const original = await input.inputValue();
  await input.press("End");
  for (let i = 0; i < rounds + warmups; i++) {
    await time("input", "input", () => page.keyboard.press("x"));
    assert.equal(await input.inputValue(), original + "x".repeat(i + 1));
  }
  const draft = await input.inputValue();
  if (mode === "page") {
    await page.getByRole("button", { name: "Next page" }).click();
    assert.equal(await input.count(), 0);
    const previous = page.getByRole("button", { name: "Previous page" });
    await previous.press("Enter");
    assert.ok(await previous.evaluate(el => document.activeElement === el));
  } else {
    await host.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await settle();
    const last = "R" + String(size).padStart(5, "0");
    sample.endGap = await host.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop);
    await host.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await page.waitForFunction(id => {
      const el = document.querySelector("[data-slot=table-container]");
      const { left, bottom, width } = el.getBoundingClientRect();
      const row = document.elementFromPoint(left + width / 2, bottom - 20)?.closest("tr");
      return row?.textContent.includes(id);
    }, last);
    assert.ok(await input.evaluate(el => document.activeElement === el));
    await host.evaluate(el => { el.scrollTop = 0; });
    await settle();
  }
  assert.equal(await input.inputValue(), draft);
  await input.press("Escape");
  assert.ok(await edit.evaluate(el => document.activeElement === el));
  const search = page.getByRole("searchbox");
  await search.fill("Studio");
  await edit.waitFor({ state: "detached" });
  await search.fill("");
  await check.waitFor();
  assert.ok(await check.isChecked());
  assert.deepEqual(errors, []);
  for (const key of ["sort", "input", "scroll", "rows", "nodes"]) sample[key].splice(0, warmups);
  samples.push(sample);
  console.error(size, mode, "verified");
  await page.close();
}
