// Run with two captures of "info --brief --json" and two of "find card --json" in one locale.
// Use the same project including its prior lock for each capture. Keep captures outside the repository.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const kind = x => x === null ? "null" : Array.isArray(x) ? "array" : typeof x;

// Check what a consumer of the earlier capture can still read. Match lists by public ID,
// since changes to ranking, optional installed-file diagnostics and new entries are expected.
function fields(before, after, path) {
  assert.equal(kind(after), kind(before), path);
  if (kind(before) === "object") {
    for (const key of Object.keys(before)) fields(before[key], after[key], path + "." + key);
  }
}

function byName(list, label, id = entry => entry.name) {
  const table = new Map();
  assert.ok(Array.isArray(list), label);
  for (const item of list) {
    const key = id(item);
    assert.ok(typeof key === "string" && key && !table.has(key), label + " invalid or duplicate ID " + key);
    table.set(key, item);
  }
  return table;
}

function retains(old, next, path) {
  assert.ok(Array.isArray(old) && Array.isArray(next), path);
  for (const id of old) assert.ok(next.includes(id), path + " missing " + id);
}

export function checkCli(old, next, priorSearch, search) {
  assert.equal(old.schema, 1);
  assert.equal(old.brief, true);
  assert.equal(next.schema, old.schema);
  assert.equal(next.brief, true);
  fields(old, next, "info");
  const counts = {};
  for (const group of ["components", "templates", "effects", "recipes"]) {
    for (const source of ["available", "installed"]) {
      const path = group + "." + source;
      const before = byName(old[group][source], path);
      const after = byName(next[group][source], path);
      if (source === "available") {
        assert.ok(before.size > 0, path + " needs a baseline");
        counts[group] = [before.size, after.size];
      }
      for (const [key, row] of before) {
        const current = after.get(key);
        fields(row, current, path + "." + key);
        if (row.exports) retains(row.exports, current.exports, path + "." + key);
      }
    }
  }
  const ns = info => byName(info.tokens.namespaces, "tokens", t => t.namespace);
  const tokens = ns(next);
  let checked = 0;
  for (const [key, namespace] of ns(old)) {
    const current = tokens.get(key);
    fields(namespace, current, "tokens." + key);
    retains(namespace.names, current.names, "tokens." + key);
    retains(namespace.write, current.write, "tokens." + key + ".write");
    checked += namespace.names.length;
  }
  assert.ok(checked, "tokens need a baseline");
  const skills = byName(next.skills, "skills");
  assert.ok(old.skills?.length, "skills need a baseline");
  for (const [name, skill] of byName(old.skills, "skills")) fields(skill, skills.get(name), "skills." + name);
  const commands = info => byName(info.commands, "commands", item => item.name.split(" ")[0]);
  const signatures = [];
  const currentCommands = commands(next);
  assert.ok(old.commands.length, "commands need a baseline");
  for (const [name, command] of commands(old)) {
    const current = currentCommands.get(name);
    fields(command, current, "commands." + name);
    if (command.name !== current.name) signatures.push([command.name, current.name]);
  }
  const levels = info => info.rules.severity;
  const rules = Object.entries(levels(next)).filter(([id, severity]) => levels(old)[id] !== severity);
  fields(priorSearch, search, "find");
  for (const result of [priorSearch, search]) {
    assert.equal(result.query, "card");
    assert.equal(result.hits[0]?.kind, "component");
    assert.equal(result.hits[0]?.id, "card");
  }
  const first = search.hits[0];
  fields(priorSearch.hits[0], first, "find.card");
  assert.equal(first.write, priorSearch.hits[0].write, "find.card.write");
  retains(priorSearch.hits[0].also, first.also, "find.card.also");
  return { versions: [old.pottery, next.pottery], counts, checked, signatures, rules };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const captures = process.argv.slice(2);
  assert.equal(captures.length, 4, "Pass old-info next-info old-find next-find");
  const inputs = captures.map(file => readFileSync(file, "utf8"));
  const summary = checkCli(...inputs.map(s => JSON.parse(s)));
  console.log(JSON.stringify({ ...summary, bytes: inputs.map(s => Buffer.byteLength(s)) }));
}
