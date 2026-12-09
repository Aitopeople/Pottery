import { describe, expect, it } from "vitest";
import { isComposing } from "@/lib/utils";

describe("isComposing", () => {
  it("is true for a keydown sent while a composition is open", () => {
    expect(isComposing(new KeyboardEvent("keydown", { key: "Enter", isComposing: true }))).toBe(true);
  });

  it("is true for Safari's keyCode 229 after compositionend, where isComposing is already false", () => {
    expect(isComposing(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229 }))).toBe(true);
  });

  it("reads a React event through nativeEvent", () => {
    const nativeEvent = new KeyboardEvent("keydown", { key: "Enter", isComposing: true });
    expect(isComposing({ nativeEvent, keyCode: 13 })).toBe(true);
  });

  it("is false for a plain Enter", () => {
    expect(isComposing(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13 }))).toBe(false);
    expect(isComposing({ nativeEvent: new KeyboardEvent("keydown", { key: "Enter" }) })).toBe(false);
  });
});
