// Local summary only. Incomplete or different trials are never promoted to pairs.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const checks = {
  peers: ["names", "row", "aligned", "stack", "action"],
  panel: ["fields", "single-scroll", "keyboard", "applied", "return"],
  retry: ["existing", "rejected", "draft", "retried"],
  layers: ["top-only", "return", "applied"],
  ledger: ["ordered", "boundaries", "paged", "detail", "close", "back"],
  move: ["order", "solo", "cancel", "reordered", "moved", "accessible move"],
};

export function namesFor(plan) {
  const names = new Set();
  if (!plan?.length) throw Error("Empty evaluation plan");
  for (const { key, run, side } of plan) {
    if (!Object.hasOwn(checks, key) || !Number.isSafeInteger(run) || run < 1 || !["A", "B"].includes(side)) throw Error("Invalid task");
    const name = [key, run, side].join("-");
    if (names.has(name)) throw Error("Duplicate task " + name);
    names.add(name);
  }
  for (const name of names) {
    if (!names.has(name.slice(0, -1) + (name.endsWith("A") ? "B" : "A"))) throw Error("Missing pair for " + name);
  }
  return [...names];
}

export function checked(key, results) {
  const required = [...checks[key], "render", "page errors"];
  return Array.isArray(results) && results.every(item => item?.ok === true)
    && required.every(what => results.filter(item => item.what === what).length === 1);
}

// Price is optional and always per million. Input already includes cache reads.
// Failed generations and failed checks still contribute their measured usage.
export function costs(rows, rates) {
  if (rates && (rates.length !== 3 || !rates.every(v => Number.isFinite(v) && v >= 0))) throw Error("Expected three non-negative rates");
  const total = { turns: rows.length, incomplete: 0, input: 0, cached: 0, output: 0, ms: 0, bytes: 0, tools: 0, diagnostics: 0 };
  for (const row of rows) {
    if (row?.tools) total.tools += row.tools.length;
    total.diagnostics += row?.diagnostics?.length ?? 0;
    const { input_tokens: input, cached_input_tokens: cached, output_tokens: output } = row?.usage ?? {};
    if (![input, cached, output, row?.ms, row?.bytes].every(n => Number.isSafeInteger(n) && n >= 0) || cached > input || !Array.isArray(row?.tools)) {
      total.incomplete++;
      continue;
    }
    total.input += input;
    total.cached += cached;
    total.output += output;
    total.ms += row.ms;
    total.bytes += row.bytes;
  }
  if (rates && !total.incomplete) {
    total.estimate = ((total.input - total.cached) * rates[0] + total.cached * rates[1] + total.output * rates[2]) / 1e6;
  }
  return total;
}

export function summarize({ model, plan }, stats, observed, reports, rates) {
  const names = namesFor(plan);
  const sides = {};
  if (Object.keys(observed).some(key => !names.includes(key))) throw Error("Mismatched observations");
  for (const side of ["A", "B"]) {
    const attempts = names.filter(n => n.endsWith("-" + side));
    const cost = costs(attempts.map(name => stats[name]), rates);
    const failures = [];
    let warnings = 0, review = 0;
    for (const name of attempts) {
      const row = stats[name];
      const expected = plan[names.indexOf(name)];
      const reasons = [];
      if (!row || row.model !== model || row.key !== expected.key || row.run !== expected.run || row.side !== side ||
          row.error || !Array.isArray(row.tools) || row.tools.length) reasons.push("generation");
      if (!checked(expected.key, observed[name])) reasons.push("observation");
      const files = reports.files.filter(f => f.file === "src/samples/" + name + ".tsx");
      if (files.length !== 1 || files[0].findings.some(f => f.severity === "error" && !f.exception?.valid)) reasons.push("drift");
      for (const file of files) {
        warnings += file.findings.filter(f => f.severity === "warn" && !f.exception?.valid).length;
        review += file.review.length;
      }
      if (reasons.length) failures.push({ name, reasons });
    }
    const passed = attempts.length - failures.length;
    sides[side] = { planned: attempts.length, passed, warnings, review, failures, cost,
      ...(passed && cost.estimate != null ? { estimatePerPass: cost.estimate / passed } : {}) };
  }
  return sides;
}

function main([dir, observed, drift, rates]) {
  if (!dir || !observed || !drift) throw Error("Expected run folder, observations and Drift JSON file names, and optional rates per million");
  if (![observed, drift].every(n => /^[\w-]+\.json$/.test(n))) throw Error("Use local file names in this run folder");
  const read = name => JSON.parse(readFileSync(join(dir, name), "utf8"));
  const plan = read("plan.json");
  const stats = Object.fromEntries(namesFor(plan.plan).map(name => [name, existsSync(join(dir, name + ".json")) ? read(name + ".json") : undefined]));
  const sides = summarize(plan, stats, read(observed), read(drift), rates?.split(",").map(n => n.trim() ? Number(n) : NaN));
  console.log(JSON.stringify({ model: plan.model, inputs: plan.inputs, repair: !!plan.repair, observed, drift, sides }, null, 2));
  if (Object.values(sides).some(s => s.failures.length || s.cost.incomplete)) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main(process.argv.slice(2));
