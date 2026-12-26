import { mkdirSync, utimesSync, writeFileSync, mkdtempSync, rmSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { storyConditionHints } from "@ptry/core";
import { verificationFingerprint, verificationHistory } from "./verify-history.js";
import { changedScope, renderQueue, planVerify, OUTPUT_DIR, coverageFor, DEFAULT_MATRIX, planConditions } from "./verify.js";

const example = resolve(import.meta.dirname, "../../../examples/order-table");
const targets = ["src/components/ui/button.stories.tsx::Primary"];
let root: string;
beforeEach(() => { root = mkdtempSync(join(tmpdir(), "ptry-plan-")); });
afterEach(() => rmSync(root, { recursive: true, force: true }));
function write(path: string, text: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

it("estimates tags from meta, spreads and both branches, leaving computed tags unknown", () => {
  const hints = storyConditionHints("x.stories.tsx", `
    export default { tags: ["reflow"] };
    export const Default = {keyboardFlow: () => []};
    export const Open = ok ? { ...Default, tags: ["short"] } : {};
    export const Other = {tags: runtime()};
    export const Cycle = {...Cycle};
  `);
  expect(hints.get("Open")).toEqual(["reflow", "keyboard-flow", "short"]);
  expect(hints.has("Other")).toBe(false);
  expect(hints.has("Cycle")).toBe(false);
});

it("uses actual importers, falls back on ambiguous dependencies and widens for preview imports", () => {
  const files = ["a", "b", "c"].map(n => "src/components/ui/" + n + ".stories.tsx");
  const entries = files.map(file => ({ id: file + "::Default", file, title: file, name: "Default" }));
  write(files[0], "export const Default = {};");
  write(files[1], "import './child'");
  write("src/components/ui/child.ts", "export * from '@/components/ui/a'");
  write(files[2], "export const Unrelated = {};");
  write("src/components/ui/a.tsx", "export const A = 1");
  write("src/setup.ts", "import './shared'");
  write("src/shared.ts", "export {}");
  write("pottery.config.ts", 'import {system} from "./src/lib/format"; export default {system}');
  write("src/lib/format.ts", 'export const system = {source:"."};');
  const config = { root, components: { alias: "@/components/ui", dir: "src/components/ui", registry: "", primitives: "base-ui" as const },
    styles: { global: "global.css" }, preview: { setup: "src/setup.ts", pages: [] } };
  const check = () => changedScope(config, entries, ["src/components/ui/a.tsx"]);
  expect(check().selected).toEqual(entries.slice(0, 2));
  expect(changedScope(config, entries, ["src/shared.ts"])).toMatchObject({ shared: true, selected: entries });
  expect(changedScope(config, entries, ["src/lib/format.ts"])).toMatchObject({ shared: true, selected: entries });
  expect(changedScope(config, entries, ["src/lib/format.ts", "src/components/ui/a.tsx"])).toMatchObject({ shared: true, selected: entries });
  write(files[2], "export const load = name => import(name)");
  expect(check()).toMatchObject({ selected: entries, review: [{file: files[2], reason:"dynamic"}] });
});

it("plans without rendering or clearing a previous report and keeps mandatory checks", async () => {
  const base = { root: example, targets };
  const normal = await planVerify(base);
  const quick = await planVerify({ ...base, quick: true });
  expect(quick.estimatedRuns).toBeLessThan(normal.estimatedRuns);
  expect(quick.targets[0].conditions).toEqual(expect.arrayContaining(["baseline","contrast:high","textScale:2","lang:ko","viewport:360 input:touch"]));
  expect(quick.notChecked).toContain("lang:pseudo (--quick)");
  expect(quick.rawViewportBytes).toBeGreaterThan(0);
  expect((await planVerify({root: example, quick:true, targets:["src/components/ui/attachment.stories.tsx::Removable"]})).targets[0].conditions)
    .toContain("viewport:360 input:touch textScale:2 lang:ko");
  await expect(planVerify({ ...base, quick:true, set:"full" })).rejects.toMatchObject({ reason:"options" });
  await expect(planVerify({ ...base, quick:true, stress:true })).rejects.toMatchObject({ reason:"options" });
  await expect(planVerify({ ...base, resume:" " })).rejects.toMatchObject({ reason:"options", detail:"empty-key" });
});

it("invalidates a checkpoint for source, lockfile, tokens or settings changes, ignoring output", () => {
  const config = { root, systemDir: join(root, "system") };
  write("system/tokens.json", "{}");
  const stamp = (lang = "ko") => verificationFingerprint(config, { lang }, []);
  const first = stamp();
  write(".pottery/cache/verify/report.json", "{}");
  expect(stamp()).toBe(first);
  expect(stamp("en")).not.toBe(first);
  const env = process.env.NODE_ENV;
  try {
    delete process.env.NODE_ENV;
    const base = stamp();
    process.env.NODE_ENV = "development";
    expect(stamp()).toBe(base);
    process.env.NODE_ENV = "production";
    expect(stamp()).not.toBe(base);
  } finally {
    if (env === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = env;
  }
  for(const path of ["src/helper.ts", "pnpm-lock.yaml", "system/tokens.json", ".pottery/preview.tsx"]) {
    const before = stamp();
    write(path, "changed");
    expect(stamp()).not.toBe(before);
  }
});

it("retains only clean intact evidence and prioritizes previous failures across revisions", () => {
  const open = (s = "same") => verificationHistory(root, OUTPUT_DIR, "fixture-1", s);
  const history = open();
  const run = {target: targets[0],file:"story.tsx",condition:"baseline",screenshot:history.output+"/a/b.png",findings:[]};
  write(run.screenshot, "image");
  history.record(run, ["short"]);
  const lookup = (stamp = "same") => open(stamp).lookup(run.target, run.condition, "a/b.png");
  expect(lookup()).toMatchObject({run:{reused:true}, tags:["short"]});
  expect(lookup("different")).toBeUndefined();
  history.invalidate();
  expect(lookup()).toBeUndefined();
  history.record(run, ["short"]);
  expect(lookup()?.tags).toEqual(["short"]);
  write(run.screenshot, "broken");
  expect(lookup()).toBeUndefined();
  write(run.screenshot, "image");
  history.record(run, ["immersive"]);
  expect(lookup()).toBeUndefined();
  for(const severity of ["warn","error"] as const) {
    history.record({...run, findings:[{kind:"flow",message:"broken",severity}]},[]);
    expect(lookup()).toBeUndefined();
  }
  expect(open("changed").priority(run.target,"baseline",false)).toBe(0);
  expect(open("changed").priority("other","baseline",false)).toBe(2);
  expect(readFileSync(join(root,run.screenshot),"utf8")).toBe("image");
  expect(existsSync(join(root,OUTPUT_DIR))).toBe(false);
});

it("estimates historical PNG bytes without replacing the prior evidence", async () => {
  write("pottery.config.mjs", 'export default {system:{source:"."}};');
  write("src/demo.stories.tsx", 'export default {}; export const One = {tags: ["short"]};');
  write(OUTPUT_DIR + "/demo/original.png", "left intact");
  const plan = await planVerify({root});
  expect(plan).toMatchObject({selected:1, pngSamples:1, estimatedRuns:10, estimatedPngBytes:110});
  expect(readFileSync(join(root, OUTPUT_DIR, "demo/original.png"),"utf8")).toBe("left intact");
});

it("retries a newer failure even when an older successful checkpoint is intact", () => {
  const history = verificationHistory(root, OUTPUT_DIR, "same", "inputs");
  const run = {target: "id", file: "a", condition: "baseline", screenshot: history.output+"/a/b.png", findings: []};
  write(run.screenshot, "png");
  history.record(run, []);
  write(OUTPUT_DIR+"/report.json", JSON.stringify({ runs: [{ ...run, findings:[{severity:"error"}] }] }));
  const later = new Date(Date.now()+2000);
  utimesSync(join(root, OUTPUT_DIR, "report.json"), later, later);
  const next = verificationHistory(root, OUTPUT_DIR, "same", "inputs");
  expect(next.lookup("id", "baseline", "a/b.png")).toBeUndefined();
  expect(next.priority("id", "baseline", true)).toBe(0);
});

it("reports cached runs separately from fresh executions", () => {
  const t = {id:"target",file:"story.tsx",title:"A",name:"Default"};
  const c = planConditions(DEFAULT_MATRIX, "pr").conditions[0];
  const result = coverageFor([t],[t],[c],[{target:t.id,file:t.file,condition:c.label,screenshot:"a.png",findings:[],reused:true}],new Map(),["chromium"]);
  expect(result.conditions[0]).toMatchObject({executed:0,reused:1,missing:0});
});


it("isolates live GPU baselines while keeping ordinary stories concurrent", async () => {
  const file = "src/scenes.stories.tsx";
  write(file, `export const Heavy = { tags: ["immersive"] };
    export const Moving = { tags: ["immersive"] };
    export const Form = {};`);
  const schedule = renderQueue<void>(root);
  const order: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const start = (name: string) => schedule({ name, file, id: file + "::" + name, title: "Scenes" }, "baseline", async () => {
    order.push(name);
    if (name === "Heavy") await gate;
  });
  const heavy = start("Heavy");
  const moving = start("Moving");
  await start("Form");
  expect(order).toEqual(["Heavy", "Form"]);
  release();
  await Promise.all([heavy, moving]);
  expect(order).toEqual(["Heavy", "Form", "Moving"]);
});
