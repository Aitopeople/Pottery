/**
 * Measure one installed example of every public UI role and template. Keep source and browser samples
 * separate. Missing installs fail instead of lowering the denominator. Run after pnpm build.
 * pnpm exec node design-system/scripts/layout-audit.mjs <app> http://127.0.0.1:<preview-port> <new-output-dir> [engine] [names]
 */
import { chromium, firefox, webkit } from "playwright";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { listStories } from "../../packages/dashboard/dist/server/preview.js";

const [app, address, dest, name = "chromium", subset] = process.argv.slice(2);
const engine = { chromium, firefox, webkit }[name];
if (!app || !address || !dest || !engine) throw Error("Expected an installed app, preview URL, output and supported engine");
const url = new URL("/__pottery/preview", address);
if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) throw Error("Use the local preview port");
const root = resolve(import.meta.dirname, "..");
const inventory = [];
for (const kind of ["components", "templates"]) {
  for (const id of readdirSync(join(root, kind)).sort()) {
    const registry = join(root, kind, id, "registry-item.json");
    if (kind === "components" && (!existsSync(registry) ||
      !JSON.parse(readFileSync(registry, "utf8")).files.some(f => f.type === "registry:ui"))) continue;
    if (kind === "templates" && !existsSync(join(root, kind, id, "page.stories.tsx"))) continue;
    inventory.push({ kind, id, file: "src/" + (kind === "components" ? "components/ui/" : "pages/") + id + ".stories.tsx" });
  }
}
const stories = listStories(resolve(app));
const selected = subset?.split(",");
const requested = inventory.filter(({ id }) => !selected || selected.includes(id));
if (!requested.length || selected?.some(id => !requested.some(t => t.id === id))) throw Error("Unknown or empty set of roles");
const entries = requested.map(item => {
  const examples = stories.filter(s => s.file === item.file);
  const entry = examples.find(s => s.name === "Default") ?? examples[0];
  if (!entry) throw Error("Missing installed examples for " + item.id);
  return { ...item, story: entry.id };
});

const cases = [
  { width: 1280, height: 800, text: 100 },
  { width: 800, height: 760, text: 100, dark: true },
  { width: 360, height: 740, text: 100 },
  { width: 320, height: 640, text: 200 },
  { width: 360, height: 280, text: 200, dark: true },
  { width: 680, height: 720, text: 100, rtl: true },
];

function read() {
  const html = document.documentElement;
  const visible = el => el.offsetWidth > 1 && el.offsetHeight > 1 && getComputedStyle(el).visibility === "visible"
    && !el.closest("[aria-hidden=true],[inert],[hidden]");
  const identify = el => el.dataset.slot || el.getAttribute("role") || el.localName;
  const scrolls = [], small = [], clips = [];
  for (const el of document.querySelectorAll("body *")) {
    if (!visible(el)) continue;
    const css = getComputedStyle(el);
    const dx = el.scrollWidth - el.clientWidth;
    const dy = el.scrollHeight - el.clientHeight;
    const x = dx > 1 && /auto|scroll/.test(css.overflowX);
    const y = dy > 1 && /auto|scroll/.test(css.overflowY);
    if (x || y) scrolls.push([identify(el), x ? dx : 0, y ? dy : 0]);
    if (el.matches("button,a[href],input,select,textarea,[role=button],[role=tab]") &&
      Math.min(el.offsetWidth, el.offsetHeight) < 24) small.push([identify(el), el.offsetWidth, el.offsetHeight]);
    if (dx > 1 && /hidden|clip/.test(css.overflowX) && el.querySelector("button,a[href],input")) {
      clips.push([identify(el), dx]);
    }
  }
  const dedup = rows => [...new Set(rows.map(row => row.join("/")))];
  const issues = window.__POTTERY_LAYOUT__();
  if (document.querySelector("[data-pottery-error]")) issues.push({ rule: "render", severity: "error" });
  return {
    width: html.clientWidth, dx: html.scrollWidth - html.clientWidth, dy: html.scrollHeight - html.clientHeight,
    scrolls, small: dedup(small), clips: dedup(clips), issues,
  };
}

const output = resolve(dest);
if (existsSync(output)) throw Error("Choose a new output folder");
mkdirSync(output, { recursive: true });
const browser = await engine.launch(engine === chromium ? { ignoreDefaultArgs: ["--hide-scrollbars"] } : {});
const samples = [];
try {
  const p = await browser.newPage({ locale: "ko-KR", hasTouch: true, reducedMotion: "reduce" });
  p.setDefaultTimeout(12_000);
  let failures = [];
  p.on("pageerror", err => failures.push(err.message.slice(0, 220)));
  p.on("console", msg => {
    if (msg.type() === "error" || msg.type() === "warning") failures.push(msg.type() + " " + msg.text().slice(0, 160));
  });
  for (const item of entries) {
    failures = [];
    try {
      url.search = new URLSearchParams({ lang: "ko", story: item.story }).toString();
      await p.setViewportSize({ width: cases[0].width, height: cases[0].height });
      await p.goto(url.href, { waitUntil: "domcontentloaded" });
      await p.waitForFunction(() => document.querySelector("#root > *, [data-base-ui-portal] [role=dialog], [data-base-ui-portal] [role=alertdialog]"));
      await p.evaluate(() => document.fonts.ready);
      for (const c of cases) {
        await p.setViewportSize({ width: c.width, height: c.height });
        await p.evaluate(c => {
          const html = document.documentElement;
          html.style.fontSize = c.text + "%";
          html.dir = c.rtl ? "rtl" : "ltr";
          html.dataset.colorScheme = c.dark ? "dark" : "light";
        }, c);
        await p.waitForTimeout(390);
        const measured = await p.evaluate(read);
        const sample = { ...item, requested: c, ...measured, failures: failures.splice(0) };
        samples.push(sample);
        if (measured.issues.length || sample.failures.length || (item.kind === "templates" && c.width >= 800)) {
          await p.screenshot({ path: join(output, item.id + "-" + c.width + "x" + c.height + ".png") });
        }
      }
    } catch (err) {
      samples.push({ ...item, failures: [...failures, err.message.slice(0, 250)], issues: [] });
    }
    writeFileSync(join(output, "audit.json"), JSON.stringify({ engine: name, inventory, entries, cases, samples }));
  }
} finally {
  await browser.close();
}
const alerts = samples.filter(r => r.failures.length || r.issues.length);
console.log(name, "roles", entries.length, "of", inventory.length, "views", samples.filter(r => r.requested).length, "to inspect", alerts.length);
for (const r of alerts) console.log(r.id, r.requested?.width, r.requested?.height, r.issues.map(i => i.rule), r.failures[0] ?? "");
if (samples.some(r => r.failures.length || r.issues.some(i => i.severity === "error")) || samples.length !== entries.length * cases.length) process.exitCode = 1;
