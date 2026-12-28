import { describe, expect, it, vi } from "vitest";
import { cn, isComposing, revealPanelFocus } from "@/lib/utils";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useThemeImage } from "@/lib/theme-image";

it("follows local image schemes and falls back after a load error", async () => {
  function Photo() {
    const image = useThemeImage("/day.webp", "/night.webp");
    return <img alt="Landscape" {...image} />;
  }
  const { rerender } = render(<div data-color-scheme="light"><Photo /></div>);
  const image = screen.getByRole("img");
  expect(image.getAttribute("src")).toBe("/day.webp");
  rerender(<div data-color-scheme="dark"><Photo /></div>);
  await waitFor(() => expect(image.getAttribute("src")).toBe("/night.webp"));
  fireEvent.error(image);
  expect(image.getAttribute("src")).toBe("/day.webp");
});

it("distinguishes composing and commit keys from a subsequent Enter", () => {
  const submit = vi.fn();
  render(<input onKeyDown={e => { if (e.key === "Enter" && !isComposing(e)) submit(); }} />);
  const input = screen.getByRole("textbox");
  fireEvent.compositionStart(input);
  fireEvent.compositionUpdate(input, { data: "한" });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  fireEvent.compositionEnd(input, { data: "한" });
  fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
  expect(submit).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter" });
  expect(submit).toHaveBeenCalledTimes(1);
});

describe("cn", () => {
  it("merges visual utilities without losing images, type, border width or focus", () => {
    expect(cn("rounded-lg p-lg bg-surface-raised shadow-sm", "p-0 rounded-none bg-amber-400 shadow-none"))
      .toBe("p-0 rounded-none bg-amber-400 shadow-none");
    expect(cn("text-body-sm text-left text-fg bg-[url(/a.jpg)] border border-line focus-visible:outline-2",
      "text-white bg-black border-danger-fg")).toBe("text-body-sm text-left bg-[url(/a.jpg)] border focus-visible:outline-2 text-white bg-black border-danger-fg");
    expect(cn("px-md py-xs md:px-lg hover:bg-white bg-black!", "p-0 bg-primary"))
      .toBe("md:px-lg hover:bg-white bg-black! p-0 bg-primary");
    expect(cn("p-md rounded-xl text-fg", "px-0 rounded-t-none text-[2rem]")).toBe("p-md rounded-xl text-fg px-0 rounded-t-none text-[2rem]");
  });

  it("lets a later layout class replace an earlier one under the same variants", () => {
    expect(cn("h-control-md w-full min-w-0 px-sm", "w-[10rem]")).toBe("h-control-md min-w-0 px-sm w-[10rem]");
    expect(cn("w-full h-control-md", "size-touch")).toBe("size-touch");
    expect(cn("mt-md mx-auto", "-mt-2xs")).toBe("mx-auto -mt-2xs");
    expect(cn("mt-md mx-auto", "m-0")).toBe("m-0");
    expect(cn("m-md", "mt-0")).toBe("m-md mt-0");
    expect(cn("data-[size=sm]:pointer-coarse:w-full", "data-[size=sm]:pointer-coarse:w-(--panel-width)")).toBe("data-[size=sm]:pointer-coarse:w-(--panel-width)");
    expect(cn("shrink-0 grow", ["grow-0", { shrink: true }])).toBe("grow-0 shrink");
  });

  it("keeps unrelated variants and important classes", () => {
    expect(cn("w-full md:w-auto", "w-[10rem]")).toBe("md:w-auto w-[10rem]");
    expect(cn("w-full!", "w-auto")).toBe("w-full! w-auto");
    expect(cn("p-md text-fg max-w-full", "p-sm text-fg-subtle w-full")).toBe("max-w-full p-sm text-fg-subtle w-full");
    expect(cn("order-first", undefined, false, "flex-1 block")).toBe("order-first flex-1 block");
    expect(cn("w-full  w-auto")).toBe("w-full  w-auto");
  });
});

describe("revealPanelFocus", () => {
  it("centers a focused control obscured below a panel", async () => {
    const { container } = render(<button>Last</button>);
    const button = screen.getByRole("button");
    Object.defineProperties(container, { clientHeight: { value: 200 }, scrollHeight: { value: 400 } });
    vi.spyOn(container, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 200));
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 260, 80, 20));
    button.focus();
    vi.spyOn(button, "matches").mockImplementation(selector => selector === ":focus" || selector === ":focus-visible");
    revealPanelFocus({ currentTarget: container, target: button });
    await new Promise<void>(done => requestAnimationFrame(() => done()));
    expect(container.scrollTop).toBe(170);
    button.blur();
  });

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

it("replaces layout utilities within their variant without collapsing unrelated properties", () => {
  expect(cn("flex flex-col flex-wrap justify-end items-start", "grid flex-row flex-nowrap justify-center items-end")).toBe("grid flex-row flex-nowrap justify-center items-end");
  expect(cn("grid-cols-3 md:grid-cols-4 font-bold font-serif", "grid-cols-[1fr_auto] font-[650]")).toBe("md:grid-cols-4 font-serif grid-cols-[1fr_auto] font-[650]");
  expect(cn("justify-end justify-items-center !grid", "flex justify-start")).toBe("justify-items-center !grid flex justify-start");
});

it("keeps a gradient and background color in either order", () => {
  expect(cn("bg-primary", "bg-linear-45 bg-black")).toBe("bg-linear-45 bg-black");
  expect(cn("bg-surface", "bg-linear-90")).toBe("bg-surface bg-linear-90");
  expect(cn("hover:bg-conic-180", "hover:bg-red-500")).toBe("hover:bg-conic-180 hover:bg-red-500");
});
