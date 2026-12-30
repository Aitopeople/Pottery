import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import { loadContext, readRegistryIndex, withLocale } from "@ptry/core";
import { describeItem, itemInfo, itemApi } from "./itemInfo.js";

const context = (await loadContext(resolve(import.meta.dirname, "../../../design-system")))!;

it("links optional foundations and patterns in the chosen language without adding dependencies", () => {
  const base = itemInfo(context, "chart", { brief: true });
  expect(base.guidance).toBeUndefined();
  for (const lang of ["ko", "en"] as const) withLocale(lang, () => {
    const item = itemInfo(context, "chart", { brief: true, spec: true });
    expect(item.dependencies).toEqual(base.dependencies);
    expect(item.guidance).toContainEqual(expect.objectContaining({
      kind: "foundations", title: lang === "ko" ? "데이터 시각화" : "Data visualization",
      links: expect.arrayContaining(["chart.legend"]),
    }));
    expect(item.guidance?.find(t => t.kind === "patterns")?.links).toContain("sparkline.trend");
  });
});

it("limits facts to the requested registry item and distinguishes editable prop options from token targets", () => {
  const item = itemInfo(context, "button", { values: true });
  expect(item.registryProps.Button).toContainEqual(expect.objectContaining({ name: "variant", options: expect.arrayContaining(["danger"]) }));
  expect(item.stories).toContain("Primary");
  const padding = item.tokens.find(t => typeof t !== "string" && t.path === "component.button.padding-x-md");
  expect(padding).toMatchObject({ light: "16px", editor: { kind: "reference", targets: expect.arrayContaining(["spacing.md"]) } });
  expect(itemInfo(context, "button", { brief: true }).tokens).toContain("component.button.padding-x-md");
  expect(() => itemInfo(context, "../button")).toThrow();
});


it("opts into source declarations and localized guidance without expanding the usual brief", () => {
  const brief = itemInfo(context, "pagination", { brief: true });
  expect(brief).not.toHaveProperty("spec");
  expect(brief.registryProps.Pagination.some(p => "required" in p || p.name === "onPageChange")).toBe(false);
  for (const locale of ["en", "ko"] as const) withLocale(locale, () => {
    const item = itemInfo(context, "pagination", { brief: true, spec: true });
    expect(item.spec).toMatchObject({ locale: "en", role: expect.any(String), usage: expect.stringContaining("onPageChange"),
      states: expect.any(String), accessibility: expect.any(String), rules: { Pagination: { gap: "spacing.2xs" } } });
    expect(item.spec?.spacing).not.toContain("pottery-rules");
    expect(item.registryProps.Pagination.filter(p => p.required).map(p => p.name)).toEqual(["page", "onPageChange"]);
    expect(item.registryProps.Pagination).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: "pageCount", required: false }),
      expect.objectContaining({ name: "hasNext", required: false }),
    ]));
    expect(describeItem(item)).toContain(locale === "ko" ? "접근성" : "Accessibility");
    expect(describeItem(item)).toContain("onPageChange: (page: number) => void");
    expect(item.tokens).toEqual(brief.tokens);
  });
  const dialog = itemInfo(context, "dialog", { spec: true });
  expect(dialog.composition?.DialogContent.requires).toContain("DialogTitle");
  expect(dialog.dependencies.registry.examples).toContain("button");
  for (const name of ["aurora", "marquee"]) {
    const info = itemInfo(context, name, { spec: true });
    expect(info.spec).not.toBeNull();
    expect(info.contract?.capabilities.length).toBeGreaterThan(0);
  }
});

it("separates decisions from examples and identifies missing specs", () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-spec-"));
  try {
    const folder = join(root, "components", "button");
    mkdirSync(folder, { recursive: true });
    // Use the normal registry and tokens, changing only the spec directory.
    cpSync(join(context.systemDir, "tokens"), join(root, "tokens"), { recursive: true });
    const lookup = () => withLocale("ko", () => itemInfo({ ...context, systemDir: root }, "button", { spec: true }));
    expect(lookup().spec).toBeNull();
    writeFileSync(join(folder, "spec.md"), "# Button\n\nStart an action.\n\n## Examples\n\nSave");
    expect(lookup().spec).toEqual({ locale: "en", role: "Start an action.", examples: "Save", rules: {} });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("provides concise declarations without importing verification and example context", () => {
  const api = itemApi(context, "grid");
  expect(api.props.Grid.some(declaration => declaration.includes("columns?"))).toBe(true);
  expect(api.capabilities?.length).toBeGreaterThan(0);
  expect(JSON.stringify(api)).not.toMatch(/verificationCases|stories\.tsx|tokens|registryProps/);
});
