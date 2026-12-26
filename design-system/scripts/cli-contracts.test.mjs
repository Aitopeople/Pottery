import { expect, it } from "vitest";
import { checkCli } from "./cli-contracts.mjs";

const available = name => ({ available: [{ name, maturity: "beta" }], installed: [] });
const info = () => ({
  schema: 1, brief: true, pottery: "old",
  components: { available: [{ name: "card", maturity: "beta", exports: ["Card"] }], installed: [{ name: "card" }] },
  templates: available("page"), effects: available("grain"), recipes: available("reveal"),
  tokens: { namespaces: [{ namespace: "space", names: ["sm"], write: ["gap-{name}"] }] },
  rules: { severity: { literal: "warn" } }, commands: [{ name: "info" }],
  skills: [{ name: "pottery", outdated: false }],
});
const find = () => ({
  query: "card", hits: [{ kind: "component", id: "card", write: 'import { Card } from "@/components/ui/card"', also: ["CardHeader"] }],
});

it("accepts additive entries, returns command and severity changes for review", () => {
  const next = info();
  next.pottery = "new";
  next.components.available.unshift({ name: "tags", exports: ["Tags"] });
  next.components.installed[0].modified = ["card.tsx"];
  next.commands[0].name = "info [name]";
  next.rules.severity.grid = "warn";
  expect(checkCli(info(), next, find(), find())).toMatchObject({
    counts: { components: [1, 2] }, signatures: [["info", "info [name]"]], rules: [["grid", "warn"]], checked: 1,
  });
});

it.each([
  ["renamed command", s => { s.commands[0].name = "inspect"; }],
  ["missing exports", s => { s.components.available[0].exports = []; }],
  ["repeated IDs", s => { s.templates.available.push(s.templates.available[0]); }],
  ["wrong JSON type", s => { s.skills[0].outdated = "false"; }],
  ["wrong schema", s => { s.schema = 2; }],
  ["removed token", s => { s.tokens.namespaces[0].names = []; }],
  ["removed enum key", s => { delete s.rules.severity.literal; }],
  ["empty result", (_, f) => { f.hits = []; }],
  ["changed import", (_, f) => { f.hits[0].write = "import { CardGroup }"; }],
])("rejects %s", (_, change) => {
  const next = info(), search = find();
  change(next, search);
  expect(() => checkCli(info(), next, find(), search)).toThrow();
});
