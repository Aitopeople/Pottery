import { mkdirSync, utimesSync, writeFileSync, mkdtempSync, rmSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { isolatedStoryEdits, sha256, storyConditionHints } from "@ptry/core";
import { localFixture } from "./case-links.js";
import { verificationFingerprint, verificationHistory } from "./verify-history.js";
import { changedScope, renderQueue, planVerify, OUTPUT_DIR, coverageFor, DEFAULT_MATRIX, planConditions } from "./verify.js";

const example = resolve(import.meta.dirname, "../../../tests/consumer");
const targets = ["src/components/ui/button.stories.tsx::Primary"];

it("uses installed case conditions only for a targeted development check", async () => {
  const plan = await planVerify({ root: example, caseId: "card.rows" });
  expect(plan.targets).toEqual([{ id: "src/components/ui/card.stories.tsx::Comparison",
    conditions: ["baseline", "viewport:360 input:touch"] }]);
  expect(plan.caseLinks.map(l => l.id)).toEqual(["card.rows"]);
  const keyboard = await planVerify({ root: example, caseId: "accordion.keyboard" });
  expect(keyboard.targets.length).toBeGreaterThan(0);
  expect(keyboard.targets.map(t => t.conditions)).toEqual(keyboard.targets.map(() => ["input:keyboard"]));
  await expect(planVerify({ root: example, caseId: "card.rows", quick: true })).rejects.toMatchObject({reason:"options"});
  await expect(planVerify({ root: example, caseId: "unknown.item" })).rejects.toMatchObject({reason:"no-targets"});
});
let root: string;
beforeEach(() => { root = mkdtempSync(join(tmpdir(), "ptry-plan-")); });
afterEach(() => rmSync(root, { recursive: true, force: true }));
function write(path: string, text: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

it("selects reduced motion alone for an installed effect", async () => {
  const system = resolve(example, "../../design-system");
  const file = "src/components/ui/aurora.stories.tsx";
  const fixture = readFileSync(join(system, "effects/aurora/aurora.stories.tsx"), "utf8");
  const lock = JSON.parse(readFileSync(join(example, "pottery.lock"), "utf8"));
  write(file, fixture);
  write("pottery.config.mjs", "export default " + JSON.stringify({ system: { source: system } }));
  write("pottery.lock", JSON.stringify({ registry: lock.registry, components: {
    aurora: { ...lock.components.card, files: { [file]: sha256(fixture) } },
  } }));
  const motion = await planVerify({ root, caseId: "aurora.reduced" });
  expect(motion.targets).toEqual([{ id: file + "::ReducedMotion", conditions: ["motion:reduce"] }]);
});

it("scopes isolated story edits, retaining importers, shared changes and documentation gaps", async () => {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, stdio: "pipe" });
  const file = "src/a.stories.tsx";
  const source = 'export const One = {tags:["narrow"], render: () => "1"}; export const Two = {render: () => "2"};';
  write("pottery.config.mjs", 'export default {system:{source:"."}};');
  write(file, source);
  write("src/b.stories.tsx", 'import { One } from "./a.stories"; export const Other = { ...One };');
  git("init", "-q");
  git("add", ".");
  git("-c", "user.email=test@example.com", "-c", "user.name=Test", "commit", "-qm", "base");
  const plan = () => planVerify({ root, changed: true, quick: true });
  write(file, source.replace('"1"', '"new"'));
  const isolated = await plan();
  expect(isolated.selection).toBe("isolated-export");
  expect(isolated.targets.map(t => t.id).sort()).toEqual([file + "::One", "src/b.stories.tsx::Other"]);
  write(file, "export default { tags: ['short'] }; " + source);
  expect((await plan()).selected).toBe(3);
  write(file, source);
  write("src/README.md", "notes");
  expect(await plan()).toMatchObject({ selected: 0, estimatedFresh: 0, selection: "no-previews" });
  write("theme.css", "body {}");
  expect(await plan()).toMatchObject({ selected: 3, selection: "shared", quick: false });
});

it("keeps locally recomposed examples free of assumptions from the reference fixture", () => {
  const file = "card.stories.tsx";
  write(file, "original\r\n");
  expect(localFixture(root, file, sha256("original\n"))).toBe(false);
  write(file, "asymmetric");
  expect(localFixture(root, file, sha256("original\n"))).toBe(true);
});

it("widens edits to shared preview definitions and code executed at import time", () => {
  for (const source of [
    'export const Base = { render: () => 1 }; export const Two = { ...Base };',
    'export const Base = { args: load(1) };',
    'const value = 1; export const Base = { render: () => value };',
  ]) expect(isolatedStoryEdits("file.stories.tsx", source, source.replace("1", "2"))).toBeUndefined();
});

it("separates development reuse from checkpoints and requires the same condition, assertions and intact evidence", () => {
  const open = (width = 360, check = "v1") => verificationHistory(root, OUTPUT_DIR, "fixture", "stamp",
    new Map([["small", String(width)]]), new Map([["test", check]]));
  const first = open();
  const run = {target:"test", file:"story.tsx", condition:"small", screenshot:first.output+"/one/a.png", findings:[]};
  write(run.screenshot, "image");
  first.record(run, []);
  const lookup = (session: ReturnType<typeof verificationHistory>) => session.lookup("test", "small", "one/a.png");
  expect(lookup(open())?.run.reused).toBe(true);
  expect(open().lookup("test", "small", "one/a.png", [{ id: "card.rows.auto", caseId: "card.rows" }])).toBeUndefined();
  expect(lookup(open(320))).toBeUndefined();
  expect(lookup(open(360, "v2"))).toBeUndefined();
  expect(lookup(verificationHistory(root, OUTPUT_DIR, "fixture", "stamp"))).toBeUndefined();
  first.record({ ...run, caseResults: [{caseId:"a",checkId:"a.auto", status:"unavailable",actual:"missing",at:"now"}] }, []);
  expect(lookup(open())).toBeUndefined();
});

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
  expect(quick.targets[0].conditions).toEqual(expect.arrayContaining(["baseline","contrast:high","browserZoom:2","viewport:320","lang:ko","viewport:360 input:touch"]));
  expect(quick.notChecked).toContain("lang:pseudo (--quick)");
  expect(quick.rawViewportBytes).toBeGreaterThan(0);
  expect((await planVerify({root: example, quick:true, targets:["src/components/ui/attachment.stories.tsx::Removable"]})).targets[0].conditions)
    .not.toContain("viewport:360 input:touch textScale:2 lang:ko");
  expect((await planVerify({ ...base, stress:true })).targets[0].conditions).toContain("textScale:2");
  await expect(planVerify({ ...base, quick:true, set:"full" })).rejects.toMatchObject({ reason:"options" });
  await expect(planVerify({ ...base, quick:true, stress:true })).rejects.toMatchObject({ reason:"options" });
  await expect(planVerify({ ...base, resume:" " })).rejects.toMatchObject({ reason:"options", detail:"empty-key" });
  await expect(planVerify({ ...base, reuse:" " })).rejects.toMatchObject({ reason:"options", detail:"--reuse" });
  await expect(planVerify({ ...base, reuse:"fixture", resume:"fixture" })).rejects.toMatchObject({ reason:"options", detail:"--reuse" });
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
  history.record({ ...run, observations: [{ kind: "clipped", severity: "warn", message: "short" }] }, []);
  expect(lookup()).toBeUndefined();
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
  for (const update of [{caseResults: [{status:"unavailable"}]}, {observations:[{severity:"warn"}]}]) {
    write(OUTPUT_DIR+"/report.json", JSON.stringify({ runs: [{ ...run, ...update }] }));
    utimesSync(join(root, OUTPUT_DIR, "report.json"), later, later);
    expect(verificationHistory(root, OUTPUT_DIR, "same", "inputs").lookup("id","baseline","a/b.png")).toBeUndefined();
  }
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
