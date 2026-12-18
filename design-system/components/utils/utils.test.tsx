import { describe, expect, it, vi } from "vitest";
import { isComposing, revealPanelFocus } from "@/lib/utils";

describe("revealPanelFocus", () => {
  it("does not scroll to a focus guard with no visible box", async () => {
    const panel = document.createElement("div"), guard = document.createElement("button");
    panel.append(guard);
    document.body.append(panel);
    try {
      Object.defineProperties(panel, { clientHeight: { value: 200 }, scrollHeight: { value: 400 } });
      vi.spyOn(panel, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 200));
      vi.spyOn(guard, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 260, 1, 1));
      guard.focus();
      revealPanelFocus({ currentTarget: panel, target: guard });
      await new Promise<void>(done => requestAnimationFrame(() => done()));
      expect(panel.scrollTop).toBe(0);
    } finally {
      guard.blur();
      panel.remove();
    }
  });

  it("only watches the active control and its panel, then releases both on blur", () => {
    const observe = vi.fn(), disconnect = vi.fn();
    vi.stubGlobal("ResizeObserver", class {
      observe = observe;
      disconnect = disconnect;
    });
    const panel = document.createElement("section"), input = document.createElement("input");
    panel.append(input);
    document.body.append(panel);
    try {
      // React also bubbles focus from a separate portal through its owner.
      revealPanelFocus({ currentTarget: panel, target: document.body });
      revealPanelFocus({ currentTarget: panel, target: panel });
      expect(observe).not.toHaveBeenCalled();
      input.focus();
      revealPanelFocus({ currentTarget: panel, target: input });
      expect(observe.mock.calls).toEqual([[panel], [input]]);
      input.blur();
      expect(disconnect).toHaveBeenCalledTimes(1);
    } finally {
      panel.remove();
      vi.unstubAllGlobals();
    }
  });
});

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
