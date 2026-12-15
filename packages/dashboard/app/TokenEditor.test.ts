// @vitest-environment jsdom
import { expect, it } from "vitest";
import { withoutSeed } from "./screens/TokenEditor.tsx";

it("undoes a single seed change without dropping siblings or mutating the draft", () => {
  const draft = { color: { primary: "#123456", accent: "#abcdef" }, density: "regular" as const };
  const first = withoutSeed(draft, "color.primary");
  expect(first).toEqual({ color: { accent: "#abcdef" }, density: "regular" });
  expect(draft.color.primary).toBe("#123456");
  expect(withoutSeed(first, "color.accent")).toEqual({ density: "regular" });
  expect(withoutSeed(first, "density")).toEqual({ color: first.color });
});
