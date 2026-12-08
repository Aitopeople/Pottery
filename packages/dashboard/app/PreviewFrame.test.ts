// @vitest-environment jsdom
/**
 * PreviewFrame renders only when its own inputs change: a screen's unrelated state (a search box, a
 * toast, an edit still waiting for the server) must not re-render the toolbar and frame, re-subscribe
 * its message listener or post the same settings to the preview again.
 */
import { act, createElement, useState, type Dispatch, type SetStateAction } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PreviewFrameProps } from "./PreviewFrame.tsx";

// PreviewFrame is the only component under test that reads the locale: one call is one render.
let renders = 0;
vi.mock("./i18n.tsx", async (importOriginal) => {
  const real = await importOriginal<typeof import("./i18n.tsx")>();
  return {
    ...real,
    useLocale: () => {
      renders++;
      return real.useLocale();
    },
  };
});

const { PreviewFrame } = await import("./PreviewFrame.tsx");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PREVIEW = "http://127.0.0.1:4999/__pottery/preview";
const stories = [{ id: "a.stories.tsx::A", file: "a.stories.tsx", title: "A", name: "A" }];

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  renders = 0;
  // jsdom has no layout observer; PreviewFrame only needs it to exist.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

/** A screen with state of its own that PreviewFrame does not read. */
function mount(props: Partial<PreviewFrameProps> & { inline?: boolean } = {}) {
  let setOther!: Dispatch<SetStateAction<number>>;
  let setProps!: Dispatch<SetStateAction<Partial<PreviewFrameProps>>>;
  const { inline, ...initial } = props;
  function Screen() {
    const [other, so] = useState(0);
    const [extra, sp] = useState<Partial<PreviewFrameProps>>(initial);
    setOther = so;
    setProps = sp;
    return createElement(
      "div",
      { "data-other": other },
      createElement(PreviewFrame, {
        previewUrl: PREVIEW,
        stories,
        story: stories[0].id,
        // A screen that writes its handler inline hands over a new function on every render.
        ...(inline ? { onSelect: () => undefined } : {}),
        ...extra,
      }),
    );
  }
  act(() => root.render(createElement(Screen)));
  const frame = container.querySelector("iframe")!;
  const posted: { type: string }[] = [];
  vi.spyOn(frame.contentWindow!, "postMessage").mockImplementation((msg: unknown) => void posted.push(msg as { type: string }));
  act(() => window.dispatchEvent(new MessageEvent("message", { origin: new URL(PREVIEW).origin, data: { type: "pottery:ready", protocol: 4 } })));
  return { frame, posted, setOther: (n: number) => act(() => setOther(n)), setProps: (p: Partial<PreviewFrameProps>) => act(() => setProps(p)) };
}

describe("PreviewFrame renders", () => {
  it("skips renders caused by state it does not read", () => {
    const view = mount();
    const before = renders;
    for (let i = 1; i <= 10; i++) view.setOther(i);
    expect(renders - before).toBe(0);
  });

  it("keeps one message listener when handlers change identity", () => {
    const add = vi.spyOn(window, "addEventListener");
    const view = mount({ inline: true });
    const subscribed = () => add.mock.calls.filter(([type]) => type === "message").length;
    const first = subscribed();
    for (let i = 1; i <= 10; i++) view.setOther(i);
    expect(subscribed()).toBe(first);
  });

  it("posts a setting once per value, not once per equal object", () => {
    const view = mount({ override: { src: "a.tsx:1:1", props: { size: "sm" } } });
    const overrides = () => view.posted.filter((m) => m.type === "pottery:override").length;
    expect(overrides()).toBe(1);
    // A reload of the change list hands over an equal override in a new object.
    for (let i = 0; i < 5; i++) view.setProps({ override: { src: "a.tsx:1:1", props: { size: "sm" } } });
    expect(overrides()).toBe(1);
    view.setProps({ override: { src: "a.tsx:1:1", props: { size: "lg" } } });
    expect(overrides()).toBe(2);
  });

  it("still renders and posts when its own inputs change", () => {
    const view = mount({ css: ":root{--a:1}" });
    const before = renders;
    view.setProps({ css: ":root{--a:2}" });
    expect(renders - before).toBeGreaterThan(0);
    expect(view.posted.filter((m) => m.type === "pottery:css").at(-1)).toEqual({ type: "pottery:css", css: ":root{--a:2}" });
  });

  it("sends every setting again when the preview reloads", () => {
    const view = mount({ css: ":root{--a:1}", override: { src: "a.tsx:1:1", props: { size: "sm" } } });
    const count = (type: string) => view.posted.filter((m) => m.type === type).length;
    act(() => window.dispatchEvent(new MessageEvent("message", { origin: new URL(PREVIEW).origin, data: { type: "pottery:ready", protocol: 4 } })));
    expect(count("pottery:render")).toBe(2);
    expect(count("pottery:css")).toBe(2);
    expect(count("pottery:override")).toBe(2);
  });
});
