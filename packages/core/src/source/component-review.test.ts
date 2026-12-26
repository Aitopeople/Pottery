import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import { reviewComponents } from "./component-review.js";

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });
const card = "src/components/Card.tsx";
const code = "export function Card() {return <span>Value</span>}";
function project() {
  const root = mkdtempSync(join(tmpdir(), "component-review-"));
  roots.push(root);
  const write = (path: string, source: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), source);
  };
  write(card, code);
  const config = resolveConfig(root, { system: { source: "system" } });
  return { write, scan: () => reviewComponents(config) };
}

it("follows aliases, re-exports, cycles and lazy page imports without running them", () => {
  const { write, scan } = project();
  write("src/pages/Orders.tsx", 'const load = () => import("@/components");');
  write("src/components/index.ts", 'export * from "./Card.js"; export * from "./also";');
  write("src/components/also.ts", 'export * from "./index";');
  const { report, edits } = scan();
  expect(report.parts).toMatchObject([{ file: card, orphan: false, consumers: ["src/components/index.ts"], pages: ["src/pages/Orders.tsx"] }]);
  expect(edits.size).toBe(0);
});

it("keeps story-only usage visible and prevents archiving a file with a caller", () => {
  const { write, scan } = project();
  const id = scan().report.parts[0].archive!;
  expect(id).toBeTruthy();
  write("src/Card.stories.tsx", 'import {Card} from "./components/Card"');
  const { report, edits } = scan();
  expect(report.parts[0]).toMatchObject({ orphan: true, examples: ["src/Card.stories.tsx"] });
  expect(edits.has(id)).toBe(false);
  expect(report.parts[0].archive).toBeUndefined();
});

it.each(['import(path)', 'import.meta.glob("./components/**")', 'import "./missing"', 'export const x = '])("pauses writes on ambiguous dependency %s", source => {
  const { write, scan } = project();
  write("src/app.tsx", source);
  expect(scan().report.uncertain).toContain("src/app.tsx");
  expect(scan().edits.size).toBe(0);
});

it("only proposes redirects for matching implementations and preserves the old named API", () => {
  const { write, scan } = project();
  write("src/components/Tag.tsx", code.replace("Card", "Tag"));
  write("src/components/Different.tsx", code.replace("Card", "Different").replace("Value", "Other"));
  const { report, edits } = scan();
  const part = report.parts.find(p => p.file === card)!;
  expect(part.duplicates).toEqual(["src/components/Tag.tsx"]);
  expect(edits.get(part.merge[0].id)?.after).toBe('export { Tag as Card } from "./Tag";\n');
  write("src/components/Tag.tsx", code.replace("Value", "Updated"));
  expect(scan().edits.has(part.merge[0].id)).toBe(false);
});

it("protects packages, registered parts and routes", () => {
  const { write, scan } = project();
  write("src/pages/Home.tsx", code);
  write("package.json", JSON.stringify({ exports: { "./Card": "./src/components/Card.tsx" } }));
  expect(scan().edits.size).toBe(0);
  write("package.json", "{}");
  write("pottery.lock", JSON.stringify({ components: { card: { files: { [card]: "a" } } } }));
  expect(scan().report.parts).toMatchObject([{ managed: true, orphan: false }]);
  expect(scan().edits.size).toBe(0);
});
