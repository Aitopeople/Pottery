import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { withLocale } from "../i18n/index.js";
import { FIXTURES } from "../../test/template-system.js";
import { checkMaturity, formatMaturityReport, isInteractiveSource, listedItems, specSections } from "./gates.js";

const realSystem = resolve(import.meta.dirname, "../../../../design-system");
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const SPEC_EN = `# Pill

A pill.

## Usage

- Use for counts.

## Variants

- \`solid\` — filled
- \`sm\` · \`md\` — sizes → \`Sizes\`

## States

- \`default\` → \`Solid\`
- Hover: none.

## Accessibility

- Role: none.

## Spacing

\`\`\`pottery-rules
{ "Pill": { "padding": "spacing.xs" } }
\`\`\`
`;
const SPEC_KO = SPEC_EN.replace("## Usage", "## 사용")
  .replace("## Variants", "## 변형")
  .replace("## States", "## 상태")
  .replace("## Accessibility", "## 접근성")
  .replace("## Spacing", "## 간격");

/** A design system with the real tokens and one component, `pill`, built from the given parts. */
function system(parts: { maturity?: string; spec?: string; specKo?: string | null; stories?: string; source?: string; tokens?: string[]; test?: string; reviews?: unknown }) {
  const root = mkdtempSync(join(tmpdir(), "pottery-gates-"));
  dirs.push(root);
  cpSync(join(realSystem, "tokens"), join(root, "tokens"), { recursive: true });
  const dir = join(root, "components", "pill");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "registry-item.json"),
    JSON.stringify({
      name: "pill",
      title: "Pill",
      description: "A pill",
      i18n: { ko: { description: "알약" } },
      files: [
        { path: "pill.tsx", target: "pill.tsx", type: "registry:ui" },
        { path: "pill.stories.tsx", target: "pill.stories.tsx", type: "registry:example" },
      ],
      meta: { owner: "@ds", maturity: { "base-ui": parts.maturity ?? "beta" }, exports: ["Pill"],
        tokens: parts.tokens ?? ["spacing.xs"],
        ...(parts.reviews === undefined ? {} : { reviews: parts.reviews }),
      },
    }),
  );
  writeFileSync(join(dir, "pill.tsx"), parts.source ?? `export const Pill = () => <span className="p-xs" />;\n`);
  writeFileSync(join(dir, "pill.stories.tsx"), parts.stories ?? "export default {};\nexport const Solid = {};\nexport const Sizes = {};\n");
  writeFileSync(join(dir, "spec.md"), parts.spec ?? SPEC_EN);
  if (parts.specKo !== null) writeFileSync(join(dir, "spec.ko.md"), parts.specKo ?? SPEC_KO);
  if (parts.test) writeFileSync(join(dir, "pill.test.tsx"), parts.test);
  return root;
}

const failing = async (root: string) => {
  const report = await withLocale("en", () => checkMaturity(root));
  const pill = report.components[0];
  return { pill, report, problems: pill.gates.flatMap((g) => g.problems.map((p) => `${g.gate}: ${p}`)) };
};

describe("spec parsing", () => {
  it("splits sections and reads listed items with story refs", () => {
    const sections = specSections(SPEC_EN);
    expect([...sections.keys()]).toEqual(["Usage", "Variants", "States", "Accessibility", "Spacing"]);
    expect(listedItems(sections.get("Variants")!)).toEqual([
      { name: "solid", story: "Solid" },
      { name: "sm", story: "Sizes" },
    ]);
    expect(listedItems("- `focus-visible` — ring\n- Hover darkens it")).toEqual([{ name: "focus-visible", story: "FocusVisible" }]);
  });
});

describe("isInteractiveSource", () => {
  it("counts controls, interactive Base UI parts and interactive design-system imports", () => {
    expect(isInteractiveSource(`import { Menu } from "@base-ui/react/menu";`)).toBe(true);
    expect(isInteractiveSource(`import { Separator } from "@base-ui/react/separator";`)).toBe(false);
    expect(isInteractiveSource(`const a = <button type="button" />;`)).toBe(true);
    expect(isInteractiveSource(`const a = <div className="p-xs" />;`)).toBe(false);
    expect(isInteractiveSource(`import { Button } from "@/components/ui/button";`, (n) => n === "button")).toBe(true);
  });
});

describe("checkMaturity", () => {
  it("reports selected template lint separately, without promoting a passing template", async () => {
    const root = system({});
    cpSync(FIXTURES, join(root, "templates"), { recursive: true });
    const report = await checkMaturity(root, { only: ["record-list"] });
    expect(report.components).toEqual([]);
    expect(report.templates).toEqual([{
      name: "record-list", implementation: "base-ui", maturity: "experimental", problems: [], blocking: false,
    }]);
    expect(JSON.parse(JSON.stringify(report)).summary.templates).toEqual({ total: 1, passing: 1, blocking: 0 });
    const format = (all: boolean) => withLocale("en", () => formatMaturityReport(report, { all }));
    expect(format(false)).not.toContain("record-list");
    expect(format(true)).toContain("✓ template record-list (experimental)");
    expect(format(true)).not.toContain("promote after design review");
  });

  it.each(["experimental", "beta", "stable"] as const)("keeps the declared %s level and reports the lint location in Korean", async (level) => {
    const root = system({});
    cpSync(FIXTURES, join(root, "templates"), { recursive: true });
    const dir = join(root, "templates", "record-list");
    const manifest = join(dir, "registry-item.json");
    const src = JSON.parse(readFileSync(manifest, "utf8"));
    src.meta.maturity["base-ui"] = level;
    writeFileSync(manifest, JSON.stringify(src));
    rmSync(join(dir, "template.ko.md"));
    const report = await withLocale("ko", () => checkMaturity(root, { only: ["record-list"] }));
    const blocking = level !== "experimental";
    expect(report.summary.blocking).toBe(Number(blocking));
    expect(report.templates[0]).toMatchObject({ maturity: level, blocking, problems: [{ file: "record-list/template.ko.md", line: 1 }] });
    const output = withLocale("ko", () => formatMaturityReport(report));
    expect(output).toContain("record-list/template.ko.md:1 파일이 없다");
    expect(output).toContain(`템플릿 검사 통과 0 · 기준 미달 beta/stable ${Number(blocking)}`);
    expect(JSON.parse(readFileSync(manifest, "utf8"))).toEqual(src);
  });

  it("passes a complete component", async () => {
    const { pill, report, problems } = await failing(system({}));
    expect(problems).toEqual([]);
    expect(pill.ready).toBe(true);
    expect(report.summary.blocking).toBe(0);
  });

  it("blocks a beta component with missing sections, stories and tokens", async () => {
    const root = system({ spec: SPEC_EN.replace(/## Accessibility[\s\S]*?## Spacing/, "## Spacing"), specKo: null, stories: "export default {};\nexport const Solid = {};\n", tokens: [] });
    const { pill, report, problems } = await failing(root);
    expect(pill.blocking).toBe(true);
    expect(report.summary.blocking).toBe(1);
    expect(problems).toEqual([
      "meta: registry-item.json: meta.tokens does not list tokens the source uses: spacing.xs",
      'spec: spec.md: no "## Accessibility" section',
      "spec: spec.ko.md is missing",
      "stories: no story Sizes for `sm`",
    ]);
  });

  it("does not block an experimental component, and flags languages that list different states", async () => {
    const { pill, problems } = await failing(system({ maturity: "experimental", specKo: SPEC_KO.replace("- `default` → `Solid`", "- `default` → `Solid`\n- `disabled`") }));
    expect(pill.blocking).toBe(false);
    expect(problems).toEqual(["spec: spec.md and spec.ko.md list different states: [default] vs [default, disabled]"]);
  });

  it("accepts an empty token list only when the source uses no tokens, and rejects unknown tokens", async () => {
    const plain = `export const Pill = () => <span />;
`;
    expect((await failing(system({ source: plain, tokens: [] }))).problems).toEqual([]);
    expect((await failing(system({ tokens: ["spacing.huge"] }))).problems).toEqual([
      "meta: registry-item.json: meta.tokens names tokens that do not exist: spacing.huge",
      "meta: registry-item.json: meta.tokens does not list tokens the source uses: spacing.xs",
    ]);
    expect((await failing(system({ tokens: ["spacing.*"] }))).problems).toEqual([]);
  });

  it("requires a pottery-rules block in the spacing section", async () => {
    const { problems } = await failing(system({ spec: SPEC_EN.replace(/```pottery-rules[\s\S]*```/, "Nothing.") }));
    expect(problems).toEqual(["spec: spec.md: the spacing section has no ```pottery-rules block"]);
  });

  it("runs Drift on the component source", async () => {
    const { problems } = await failing(system({ source: `export const Pill = () => <span className="p-[13px]" />;\n` }));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^drift: pill\.tsx:1:\d+ arbitrary-value /);
  });

  it("asks interactive components for a keyboard test", async () => {
    const source = `export const Pill = () => <button className="p-xs" />;\n`;
    expect((await failing(system({ source }))).problems).toEqual(["keyboard: interactive, but pill.test.tsx is missing (needs a keyboard interaction test)"]);
    expect((await failing(system({ source, test: "it('x', () => {});" }))).problems).toEqual(["keyboard: pill.test.tsx has no keyboard interaction (user.keyboard / user.tab)"]);
    expect((await failing(system({ source, test: "await user.keyboard('{Enter}');" }))).problems).toEqual([]);
  });

  it("reports a beta component without a design review as pending, without blocking", async () => {
    const { pill, report, problems } = await failing(system({}));
    expect(problems).toEqual([]);
    expect(pill).toMatchObject({ ready: true, blocking: false, reviewPending: true });
    expect(pill.designReview).toBeUndefined();
    expect(report.summary).toMatchObject({ blocking: 0, reviewPending: 1 });
  });

  it("clears the pending review once one is recorded, and leaves experimental components out", async () => {
    const review = { by: "@design", date: "2026-12-08", notes: "Matches the spec." };
    const { pill, report } = await failing(system({ reviews: { design: review } }));
    expect(pill).toMatchObject({ reviewPending: false, designReview: review });
    expect(report.summary.reviewPending).toBe(0);
    expect((await failing(system({ maturity: "experimental" }))).pill.reviewPending).toBe(false);
  });

  it("rejects a malformed design review record", async () => {
    for (const design of [{ by: "@design" }, { by: "", date: "2026-12-08" }, { by: "@design", date: "2026-13-01" }, { by: "@design", date: "08/12/2026" }]) {
      const { pill, problems } = await failing(system({ reviews: { design } }));
      expect(problems).toEqual(['meta: registry-item.json: meta.reviews.design needs "by" and a "date" written YYYY-MM-DD (see MATURITY.md)']);
      expect(pill.reviewPending).toBe(true);
    }
  });

  it("counts pending reviews in the summary and lists them with --all", async () => {
    const report = await withLocale("en", () => checkMaturity(system({})));
    const text = (all: boolean) => withLocale("en", () => formatMaturityReport(report, { all }));
    expect(text(false)).not.toContain("✓ pill");
    expect(text(false)).toMatch(/· design review pending 1$/);
    expect(text(true).split("\n")[0]).toBe("✓ pill (beta) — design review pending");
  });

  it("rejects unknown component names", async () => {
    await expect(withLocale("en", () => checkMaturity(system({}), { only: ["nope"] }))).rejects.toThrow("No such component: nope");
  });
});
