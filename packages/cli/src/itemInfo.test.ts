import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import { loadContext, readRegistryIndex, withLocale } from "@ptry/core";
import { describeItem, itemInfo } from "./itemInfo.js";

const context = (await loadContext(resolve(import.meta.dirname, "../../../design-system")))!;

it("limits facts to the requested registry item and distinguishes editable prop options from token targets", () => {
  const item = itemInfo(context, "button", { values: true });
  expect(item.registryProps.Button).toContainEqual(expect.objectContaining({ name: "variant", options: expect.arrayContaining(["danger"]) }));
  expect(item.stories).toContain("Primary");
  const padding = item.tokens.find(t => typeof t !== "string" && t.path === "component.button.padding-x-md");
  expect(padding).toMatchObject({ light: "16px", editor: { kind: "reference", targets: expect.arrayContaining(["spacing.md"]) } });
  expect(itemInfo(context, "button", { brief: true }).tokens).toContain("component.button.padding-x-md");
  expect(() => itemInfo(context, "../button")).toThrow();
});

it("exposes only real workflow stories for every bundled template", () => {
  const items = readRegistryIndex(context.registryDir).templates!;
  expect(items.length).toBeGreaterThan(0);
  for (const entry of items) {
    const info = itemInfo(context, entry.name);
    expect(info.template?.sections.map(s => s.install)).toEqual(Object.keys(entry.template.parts).map(part => `pottery add ${entry.name} --part ${part}`));
    expect(info.preview).toBeUndefined();
    expect(info.template?.workflow?.stories.length, entry.name).toBeGreaterThan(0);
    expect(info.stories, entry.name).toEqual(expect.arrayContaining(info.template!.workflow!.stories));
  }
});

it("opts into source declarations and localized guidance without expanding the usual brief", () => {
  const brief = itemInfo(context, "pagination", { brief: true });
  expect(brief).not.toHaveProperty("spec");
  expect(brief.registryProps.Pagination.some(p => "required" in p || p.name === "onPageChange")).toBe(false);
  for (const locale of ["en", "ko"] as const) withLocale(locale, () => {
    const item = itemInfo(context, "pagination", { brief: true, spec: true });
    expect(item.spec).toMatchObject({ locale, role: expect.any(String), usage: expect.stringContaining("onPageChange"),
      states: expect.any(String), accessibility: expect.any(String), rules: { Pagination: { gap: "spacing.2xs" } } });
    expect(item.spec?.spacing).not.toContain("pottery-rules");
    expect(item.registryProps.Pagination.filter(p => p.required).map(p => p.name)).toEqual(["page", "pageCount", "onPageChange"]);
    expect(describeItem(item)).toContain(locale === "ko" ? "접근성" : "Accessibility");
    expect(describeItem(item)).toContain("onPageChange: (page: number) => void");
    expect(item.tokens).toEqual(brief.tokens);
  });
  const dialog = itemInfo(context, "dialog", { spec: true });
  expect(dialog.composition?.DialogContent.requires).toContain("DialogTitle");
  expect(dialog.dependencies.registry.examples).toContain("button");
  expect(() => itemInfo(context, "list-page", { spec: true })).toThrow("--spec");
});

it("separates decisions from examples and identifies missing or untranslated specs", () => {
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
    writeFileSync(join(folder, "spec.ko.md"), "# Button\r\n\r\n동작을 실행한다.\r\n\r\n## 사용자가 정하는 내용\r\n\r\n작업 이름\r\n\r\n## 예시\r\n\r\n저장");
    expect(lookup().spec).toEqual({ locale: "ko", role: "동작을 실행한다.", decisions: "작업 이름", examples: "저장", rules: {} });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
