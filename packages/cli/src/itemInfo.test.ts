import { resolve } from "node:path";
import { expect, it } from "vitest";
import { loadContext, readRegistryIndex } from "@ptry/core";
import { itemInfo } from "./itemInfo.js";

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
    expect(info.template?.workflow?.stories.length, entry.name).toBeGreaterThan(0);
    expect(info.stories, entry.name).toEqual(expect.arrayContaining(info.template!.workflow!.stories));
  }
});
