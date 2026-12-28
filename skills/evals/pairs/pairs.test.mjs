import { expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { codexArgs } from "../codex.mjs";
import { assessment, classify, groups, observations } from "./decisions.mjs";
import { checked, costs, namesFor, summarize } from "./report.mjs";
import { prompt, tasks } from "./freedom.mjs";
import { batch, readRules } from "./run.mjs";
import { cases, catalog, makePrompt } from "./tasks.mjs";

const skills = resolve(import.meta.dirname, "../..");

it("keeps the creative briefs fixed and inserts only the selected project rules", () => {
  const rules = readRules(skills, ["pottery", "pottery-direction", "pottery-build", "pottery-a11y", "pottery-copy", "pottery-states", "pottery-motion", "pottery-immersive"]);
  expect(Object.keys(tasks)).toHaveLength(6);
  for (const [key, brief] of Object.entries(tasks)) {
    const input = prompt(key, skills);
    expect(input.split(brief)).toHaveLength(2);
    expect(input.endsWith(rules.join("\n"))).toBe(true);
    expect(input).not.toContain("pottery-review\n");
  }
  expect(() => prompt("../other", skills)).toThrow();
});

it("counts failed attempts and never divides an incomplete measurement by successful trials", () => {
  const paid = { usage: { input_tokens: 100, cached_input_tokens: 40, output_tokens: 10 }, tools: [], ms: 400, bytes: 200 };
  const failed = { ...paid, error: "timed out" };
  expect(costs([paid, failed], [10, 1, 20])).toMatchObject({ turns: 2, incomplete: 0, estimate: 1680 / 1e6 });
  const partial = costs([paid, { ...paid, usage: undefined }], [10, 1, 20]);
  expect(partial.incomplete).toBe(1);
  expect(partial).not.toHaveProperty("estimate");
  expect(costs([paid])).not.toHaveProperty("estimate");
  expect(() => costs([paid], [1, -1, 1])).toThrow();
});

it("fails incomplete, stale and duplicated paired observations", () => {
  const plan = batch(["layers"], 1);
  const names = namesFor(plan);
  expect(() => namesFor([])).toThrow();
  expect(() => namesFor([plan[0]])).toThrow();
  expect(() => namesFor([...plan, plan[0]])).toThrow();
  expect(() => namesFor([{ ...plan[0], key: "../bad" }])).toThrow();
  const observations = ["top-only", "return", "applied", "render", "page errors"].map(what => ({ what, ok: true }));
  expect(checked("layers", observations)).toBe(true);
  expect(checked("layers", observations.slice(1))).toBe(false);
  expect(checked("layers", [...observations, observations[0]])).toBe(false);
  const rows = Object.fromEntries(names.map((name, i) => [name, { ...plan[i], tools: [], model: "test" }]));
  const seen = Object.fromEntries(names.map(name => [name, observations]));
  const reports = { files: [{ file: "src/samples/" + names[0] + ".tsx", findings: [], review: [] }] };
  const scores = summarize({ model: "test", plan }, rows, seen, reports);
  expect(scores.A.passed).toBe(1);
  expect(scores.B.passed).toBe(0);
  expect(scores.B.failures[0].reasons).toEqual(["drift"]);
  expect(() => summarize({ model: "test", plan }, rows, { ...seen, other: observations }, reports)).toThrow();
});

it("pairs each trial in alternating order with identical requirements, catalog and no tools", () => {
  const keys = Object.keys(cases);
  const plan = batch(keys, 3);
  expect(plan).toHaveLength(36);
  for (const [i, key] of keys.entries()) {
    const trials = plan.filter(t => t.key === key);
    expect(trials.map(t => t.side).join("")).toBe(i % 2 ? "BAABBA" : "ABBAAB");
    expect(trials.map(t => t.run)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(makePrompt(key, ["A"]).slice(0, -1)).toBe(makePrompt(key, ["B"]).slice(0, -1));
    for (const role of cases[key].roles) expect(catalog[role]).toBeTruthy();
  }
  for (const probe of [true, "assess"]) {
    const args = codexArgs("model", { probe, userSkills: [] });
    for (const arg of ["--ignore-user-config", "read-only", "--ephemeral", 'web_search="disabled"']) expect(args).toContain(arg);
    for (const arg of ["plugins", "memories", "multi_agent"]) expect(args[args.indexOf(arg) - 1]).toBe("--disable");
    expect(args.join(" ")).toContain(probe === "assess" ? "requested JSON" : "TSX source");
  }
});

it("checks the evaluation API against registry exports and preserves the popup size option", () => {
  const dir = resolve(skills, "../design-system/components");
  const prompt = makePrompt("layers", readRules(skills));
  const size = readFileSync(resolve(dir, "dialog/dialog.base-ui.tsx"), "utf8").match(/size\?:[^;]+/)?.[0];
  expect(size).toBeTruthy();
  expect(prompt.replace(/\s/g, "")).toContain(("DialogContent({" + size + "})").replace(/\s/g, ""));
  for (const [name, contract] of Object.entries(catalog)) {
    const file = JSON.parse(readFileSync(resolve(dir, name, "registry-item.json"), "utf8"));
    const components = [...contract.matchAll(/(?:^|, )([A-Z]\w+)(?:<T>)?(?=[ (,]|$)/g)]
      .map(m => m[1]).filter(symbol => !["DataTableColumn", "DragMove"].includes(symbol));
    expect(components.length, name).toBeGreaterThan(0);
    for (const component of components) expect(file.meta.exports, name).toContain(component);
  }
});

it("uses English rules for requests in both languages, with holds and counterexamples hidden from the prompt", () => {
  const dirs = readdirSync(skills).filter(name => /^pottery(-|$)/.test(name));
  expect(groups.flat().sort()).toEqual(dirs.sort());
  for (const group of groups) {
    expect(readRules(skills, group, "ko")).toEqual(readRules(skills, group));
    const items = observations(group);
    for (const skill of group) expect(items.filter(i => i.skill === skill).map(i => i.expected).sort()).toEqual(["fail", "gap", "ok"]);
    const blind = assessment(items, []);
    expect(blind).not.toContain('"expected"');
    expect(blind).not.toContain('"skill"');
    const perfect = Object.fromEntries(items.map(i => [i.id, { verdict: i.expected, finding: "Evidence" }]));
    const check = obj => classify(items, JSON.stringify(obj));
    expect(check(perfect).every(i => i.correct)).toBe(true);
    const id = items.find(i => i.expected === "gap").id;
    expect(check({ ...perfect, [id]: { verdict: "ok", finding: "Guessed" } }).filter(i => !i.correct)).toHaveLength(1);
    expect(() => check({ ...perfect, [id]: { verdict: "ok" } })).toThrow();
    expect(() => check({})).toThrow();
  }
});
