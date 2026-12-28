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

const { PreviewFrame, PREVIEW_PROTOCOL } = await import("./PreviewFrame.tsx");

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
  act(() => window.dispatchEvent(new MessageEvent("message", { origin: new URL(PREVIEW).origin, data: { type: "pottery:ready", protocol: PREVIEW_PROTOCOL } })));
  return { frame, posted, setOther: (n: number) => act(() => setOther(n)), setProps: (p: Partial<PreviewFrameProps>) => act(() => setProps(p)) };
}

describe("PreviewFrame renders", () => {
  it("only shows controls for the current effect and can pause again after replay", () => {
    const { frame, posted, setProps } = mount();
    const signal = (data: object) => act(() => window.dispatchEvent(new MessageEvent("message", {
      origin: new URL(PREVIEW).origin, source: frame.contentWindow!, data: { id: stories[0].id, ...data },
    })));
    const bar = () => container.querySelector<HTMLElement>(".effect-controls");
    expect(bar()).toBeNull();
    signal({ type: "pottery:effects", active: true });
    const click = (text: string) => act(() => [...bar()!.querySelectorAll("button")].find(b => b.textContent === text)!.click());
    click("Pause");
    signal({ type: "pottery:paused", time: 1200, progress: 0.5 });
    expect(bar()!.textContent).toContain("1.20 s");
    expect(bar()!.textContent).toContain("50%");
    click("Poster");
    expect(posted.at(-1)).toMatchObject({ mode: "poster", time: 1200, progress: 0.5 });
    click("Play");
    click("Pause");
    expect(posted.filter(m => "mode" in m && m.mode === "pause")).toHaveLength(2);
    setProps({ story: "other::B" });
    expect(bar()).toBeNull();
  });
  it("cancels a pending fullscreen fallback with Escape before a late refusal", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.useFakeTimers();
    try {
      mount();
      const preview = container.querySelector<HTMLElement>(".preview")!;
      Object.defineProperty(preview, "requestFullscreen", { value: () => new Promise(() => {}) });
      const control = preview.querySelector<HTMLButtonElement>('button[aria-label="Full screen"]')!;
      act(() => control.click());
      act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
      act(() => vi.advanceTimersByTime(1200));
      expect(preview.classList.contains("expanded")).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("allows only the active iframe to close an expanded preview and restores the covered controls", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const view = mount();
    const preview = container.querySelector<HTMLElement>(".preview")!;
    const behind = document.createElement("button");
    preview.before(behind);
    const toggle = preview.querySelector<HTMLButtonElement>('button[aria-label="Full screen"]')!;
    act(() => toggle.click());
    expect(behind.inert).toBe(true);
    const escape = (source: Window | null, origin = new URL(PREVIEW).origin, id = stories[0].id) => act(() => {
      window.dispatchEvent(new MessageEvent("message", { source, origin, data: { type: "pottery:escape", id } }));
    });
    escape(null);
    escape(window);
    escape(view.frame.contentWindow, "https://outside.invalid");
    escape(view.frame.contentWindow, undefined, "stale");
    expect(preview.classList.contains("expanded")).toBe(true);
    escape(view.frame.contentWindow);
    expect(preview.classList.contains("expanded")).toBe(false);
    expect(behind.inert).toBe(false);
    expect(document.activeElement).toBe(toggle);
  });

  it("retries only the latest missing story once and allows manual recovery", () => {
    vi.useFakeTimers();
    try {
      const view = mount();
      const current = "b.stories.tsx::B";
      const ack = (id: string) => act(() => window.dispatchEvent(new MessageEvent("message", {
        origin: new URL(PREVIEW).origin, data: { type: "pottery:story", id },
      })));
      ack(stories[0].id);
      act(() => vi.advanceTimersByTime(5000));
      expect(container.querySelector("iframe")).toBe(view.frame);
      view.setProps({ story: current });
      ack(stories[0].id);
      act(() => vi.advanceTimersByTime(5000));
      const retry = container.querySelector("iframe")!;
      expect(retry).not.toBe(view.frame);
      expect(new URL(retry.src).searchParams.get("story")).toBe(current);
      act(() => vi.advanceTimersByTime(10000));
      expect(container.querySelector("iframe")).toBe(retry);
      act(() => container.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
      const manual = container.querySelector("iframe");
      expect(manual).not.toBe(retry);
      ack(current);
      act(() => vi.advanceTimersByTime(10000));
      expect(container.querySelector("iframe")).toBe(manual);
      expect(container.querySelector('[role="alert"]')).toBeNull();
      // A hot reload can restart the same iframe without a story change.
      act(() => window.dispatchEvent(new MessageEvent("message", {
        origin: new URL(PREVIEW).origin, data: { type: "pottery:ready", protocol: PREVIEW_PROTOCOL },
      })));
      act(() => vi.advanceTimersByTime(5000));
      expect(container.querySelector("iframe")).not.toBe(manual);
    } finally {
      vi.useRealTimers();
    }
  });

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
    act(() => window.dispatchEvent(new MessageEvent("message", { origin: new URL(PREVIEW).origin, data: { type: "pottery:ready", protocol: PREVIEW_PROTOCOL } })));
    expect(count("pottery:render")).toBe(2);
    expect(count("pottery:css")).toBe(2);
    expect(count("pottery:override")).toBe(2);
  });
});

describe("PreviewFrame layout inspection", () => {
  it("shows only the current document's report and keeps drawing out of the iframe", () => {
    const { frame, posted } = mount();
    const toggle = container.querySelector<HTMLButtonElement>(".lab-toggle")!;
    act(() => toggle.click());
    const settings = posted.find(item => item.type === "pottery:lab") as { type: string; revision: string };
    expect(settings).toMatchObject({ id: stories[0].id, large: true });
    const emit = (revision: string, source: Window | null, origin = new URL(PREVIEW).origin) => act(() => {
      window.dispatchEvent(new MessageEvent("message", {
        source, origin, data: {
          type: "pottery:layout", id: stories[0].id, revision, failed: false, count: 1, width: 320, height: 640, guides: [],
          issues: [{ rule: "card-alignment", severity: "error", message: "content Δ28px", nodes: ["card-content"],
            boxes: [{ x: 4, y: 10, width: 206, height: 60 }] }],
        },
      }));
    });
    emit("0", frame.contentWindow);
    emit(settings.revision, window);
    emit(settings.revision, frame.contentWindow, "https://example.org");
    expect(container.querySelector(".lab-marks")).toBeNull();
    emit(settings.revision, frame.contentWindow);
    expect(container.querySelector(".lab-status")?.textContent).toContain("content Δ28px");
    expect(container.querySelector<HTMLElement>(".lab-marks span")?.style.left).toBe("4px");
    expect(frame.contentDocument?.querySelector(".lab-marks")).toBeFalsy();
    act(() => toggle.click());
    expect(container.querySelector(".lab-marks")).toBeNull();
    expect(posted.filter(m => m.type === "pottery:lab").at(-1)).toEqual({ type: "pottery:lab" });
  });
});

describe("PreviewFrame light and dark comparison", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());
  const click = (label: string) => act(() => container.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click());
  const compare = "Compare light and dark modes";
  const signal = (frame: HTMLIFrameElement, type = "pottery:ready") => act(() => window.dispatchEvent(new MessageEvent("message", {
    origin: new URL(PREVIEW).origin, source: frame.contentWindow,
    data: { type, protocol: PREVIEW_PROTOCOL, id: stories[0].id },
  })));

  it("keeps the other state independent of edited props while sharing the token draft", () => {
    const b = { ...stories[0], name: "Loading", id: "a.stories.tsx::Loading" };
    const list = [stories[0], { ...b, file: "other.tsx", id: "other.tsx::Loading" }, b];
    const css = ":root{--gap:14px}";
    const view = mount({ stories: list, css, args: { loading: false } });
    const button = container.querySelector<HTMLButtonElement>(".state-compare")!;
    act(() => button.click());
    const second = container.querySelectorAll("iframe")[1];
    const messages: unknown[] = [];
    vi.spyOn(second.contentWindow!, "postMessage").mockImplementation((msg: unknown) => void messages.push(msg));
    signal(second);
    expect(messages).toContainEqual({ type: "pottery:render", id: b.id });
    expect(messages).toContainEqual({ type: "pottery:css", css });
    expect(messages).not.toContainEqual(expect.objectContaining({ type: "pottery:args" }));
    expect(second.title).toContain("Loading");
    click("Match page scroll");
    expect(view.posted).toContainEqual({ type: "pottery:read-position", id: stories[0].id, request: 1 });
    const reply = (request: number, origin = new URL(PREVIEW).origin) => act(() =>
      window.dispatchEvent(new MessageEvent("message", { origin, source: view.frame.contentWindow,
        data: { type: "pottery:position", id: stories[0].id, request, progress: 0.45, args: { email: "private" } } })));
    const count = messages.length;
    reply(0);
    reply(1, "https://invalid.example");
    expect(messages).toHaveLength(count);
    reply(1);
    reply(1);
    expect(messages.slice(count)).toEqual([{ type: "pottery:apply-position", id: b.id, progress: 0.45 }]);
    act(() => button.click());
    expect(container.querySelector("iframe")).toBe(view.frame);
    expect(container.querySelectorAll("iframe")).toHaveLength(1);
  });

  it("mirrors edits and resets, reloads each pane independently and restores the original scheme", () => {
    localStorage.setItem("pottery.preview.scheme", "dark");
    const css = ":root{--gap:12px}";
    const args = { size: "lg" };
    const onStoryInfo = vi.fn();
    const view = mount({ css, args, onStoryInfo });
    click(compare);
    const dark = container.querySelectorAll("iframe")[1];
    const messages: { type: string }[] = [];
    vi.spyOn(dark.contentWindow!, "postMessage").mockImplementation((msg: unknown) => void messages.push(msg as { type: string }));
    signal(dark);
    signal(dark, "pottery:story");
    expect(onStoryInfo).not.toHaveBeenCalled();
    expect(messages).toContainEqual({ type: "pottery:mode", colorScheme: "dark" });
    expect(view.posted.at(-1)).toEqual({ type: "pottery:mode", colorScheme: "light" });
    for (const sent of [messages, view.posted]) {
      expect(sent).toContainEqual({ type: "pottery:render", id: stories[0].id });
      expect(sent).toContainEqual({ type: "pottery:args", args });
      expect(sent).toContainEqual({ type: "pottery:css", css });
    }
    view.setProps({ args: {}, css });
    click("Show original values");
    click("Replay");
    for (const sent of [messages, view.posted]) {
      expect(sent.slice(-3)).toEqual([
        { type: "pottery:args", args: {} },
        { type: "pottery:css", css: "" },
        { type: "pottery:replay" },
      ]);
      sent.length = 0;
    }
    signal(view.frame);
    expect(messages).toEqual([]);
    const restored = [...view.posted];
    signal(dark);
    expect(messages).toEqual(restored.map(m => m.type === "pottery:mode" ? { ...m, colorScheme: "dark" } : m));
    expect(messages).not.toContainEqual({ type: "pottery:replay" });
    expect(view.posted).toEqual(restored);
    click("Show original values");
    expect(messages.at(-1)).toEqual({ type: "pottery:css", css });
    click(compare);
    expect(container.querySelectorAll("iframe")).toHaveLength(1);
    expect(view.posted.at(-1)).toEqual({ type: "pottery:mode", colorScheme: "dark" });
  });

  it("compares saved and draft themes in one scheme, keeping props, focus and the primary frame", () => {
    localStorage.setItem("pottery.preview.scheme", "dark");
    const args = { size: "lg" };
    const css = ":root{--gap:12px}";
    const view = mount({ args, css, compareThemes: true });
    const toggle = container.querySelector<HTMLButtonElement>(".theme-compare")!;
    toggle.focus();
    act(() => toggle.click());
    const draft = container.querySelectorAll("iframe")[1];
    const messages: unknown[] = [];
    vi.spyOn(draft.contentWindow!, "postMessage").mockImplementation((msg: unknown) => void messages.push(msg));
    signal(draft);
    expect(view.frame.title).toContain("Saved theme");
    expect(draft.title).toContain("Draft theme");
    expect(view.posted.at(-1)).toEqual({ type: "pottery:css", css: "" });
    expect(messages).toContainEqual({ type: "pottery:css", css });
    expect(messages).toContainEqual({ type: "pottery:args", args });
    expect(messages).toContainEqual({ type: "pottery:mode", colorScheme: "dark" });
    expect(container.querySelector('[aria-label="Show original values"]')).toBeNull();
    click("Switch to light mode");
    for (const sent of [view.posted, messages]) expect(sent.at(-1)).toEqual({ type: "pottery:mode", colorScheme: undefined });
    view.setProps({ css: "updated", args, compareThemes: true });
    expect(messages.at(-1)).toEqual({ type: "pottery:css", css: "updated" });
    expect(view.posted).not.toContainEqual({ type: "pottery:css", css: "updated" });
    act(() => toggle.click());
    expect(document.activeElement).toBe(toggle);
    expect(container.querySelector("iframe")).toBe(view.frame);
    expect(view.posted.at(-1)).toEqual({ type: "pottery:css", css: "updated" });
    expect(view.posted.filter(m => m.type === "pottery:args")).toHaveLength(1);
    act(() => toggle.click());
    click(compare);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(container.querySelectorAll("iframe")).toHaveLength(2);
    expect(view.frame.title).toContain("Light");
    act(() => toggle.click());
    view.setProps({ compareThemes: true, args });
    expect(container.querySelectorAll("iframe")).toHaveLength(1);
    expect(container.querySelector(".theme-compare")).toBeNull();
  });

  it("detects a lost story after a dark pane reload and retries that pane only", () => {
    vi.useFakeTimers();
    const view = mount();
    signal(view.frame, "pottery:story");
    click(compare);
    const dark = container.querySelectorAll("iframe")[1];
    signal(dark);
    signal(dark, "pottery:story");
    act(() => vi.advanceTimersByTime(5000));
    expect(container.querySelector('[role="alert"]')).toBeNull();
    signal(dark);
    act(() => vi.advanceTimersByTime(5000));
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Dark");
    act(() => container.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
    expect(container.querySelector("iframe")).toBe(view.frame);
    expect(container.querySelectorAll("iframe")[1]).not.toBe(dark);
  });

  it("leaves Space for focused controls in mobile mode", () => {
    mount();
    click("Mobile device");
    const button = container.querySelector<HTMLButtonElement>(`[aria-label="${compare}"]`)!;
    const space = () => new KeyboardEvent("keydown", { code: "Space", bubbles: true, cancelable: true });
    act(() => button.dispatchEvent(space()));
    expect(container.querySelector(".pan-shield")).toBeNull();
    act(() => document.body.dispatchEvent(space()));
    expect(container.querySelector(".pan-shield")).not.toBeNull();
  });
});

describe("PreviewFrame animation speed", () => {
  beforeEach(() => localStorage.clear());
  const reload = () => act(() => window.dispatchEvent(new MessageEvent("message", { origin: new URL(PREVIEW).origin, data: { type: "pottery:ready", protocol: PREVIEW_PROTOCOL } })));
  const rates = (posted: { type: string }[]) => posted.filter((m) => m.type === "pottery:playback-rate").map((m) => (m as { type: string; rate?: number }).rate);

  it("sends the saved speed, and again after the preview reloads", () => {
    localStorage.setItem("pottery.preview.speed", "0.25");
    const view = mount();
    expect(rates(view.posted)).toEqual([0.25]);
    reload();
    expect(rates(view.posted)).toEqual([0.25, 0.25]);
  });

  it("plays at normal speed when an unknown speed is saved", () => {
    localStorage.setItem("pottery.preview.speed", "3");
    expect(rates(mount().posted)).toEqual([1]);
  });

  it("stores a picked speed and forgets it back at normal speed", async () => {
    const view = mount();
    const pick = async (label: string) => {
      const trigger = container.querySelector<HTMLElement>('[aria-label="Animation speed"]')!;
      await act(async () => trigger.click());
      const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((o) => o.textContent?.startsWith(label))!;
      await act(async () => option.click());
    };
    await pick("0.1×");
    expect(rates(view.posted).at(-1)).toBe(0.1);
    expect(localStorage.getItem("pottery.preview.speed")).toBe("0.1");
    await pick("1×");
    expect(rates(view.posted).at(-1)).toBe(1);
    expect(localStorage.getItem("pottery.preview.speed")).toBeNull();
  });
});

describe("PreviewFrame replay", () => {
  const replays = (posted: { type: string }[]) => posted.filter((m) => m.type === "pottery:replay").length;

  it("asks for a replay per click or screen request, never again on a reload", () => {
    const view = mount();
    expect(replays(view.posted)).toBe(0);
    const button = container.querySelector<HTMLButtonElement>('button[aria-label="Replay"]')!;
    act(() => button.click());
    act(() => button.click());
    expect(replays(view.posted)).toBe(2);
    view.setProps({ replay: 1 });
    expect(replays(view.posted)).toBe(3);
    act(() => window.dispatchEvent(new MessageEvent("message", { origin: new URL(PREVIEW).origin, data: { type: "pottery:ready", protocol: PREVIEW_PROTOCOL } })));
    expect(replays(view.posted)).toBe(3);
  });
});

describe("PreviewFrame reduced motion", () => {
  beforeEach(() => localStorage.clear());
  const reload = () => act(() => window.dispatchEvent(new MessageEvent("message", { origin: new URL(PREVIEW).origin, data: { type: "pottery:ready", protocol: PREVIEW_PROTOCOL } })));
  const sent = (posted: { type: string }[]) => posted.filter((m) => m.type === "pottery:reduced-motion").map((m) => (m as { type: string; on?: boolean }).on);

  it("sends the saved switch, and again after the preview reloads", () => {
    localStorage.setItem("pottery.preview.motion", "reduce");
    const view = mount();
    expect(sent(view.posted)).toEqual([true]);
    reload();
    expect(sent(view.posted)).toEqual([true, true]);
  });

  it("toggles from the toolbar and stores only the on state", () => {
    const view = mount();
    expect(sent(view.posted)).toEqual([false]);
    const toggle = container.querySelector<HTMLButtonElement>('button[aria-label="Reduce motion"]')!;
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    act(() => toggle.click());
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(sent(view.posted).at(-1)).toBe(true);
    expect(localStorage.getItem("pottery.preview.motion")).toBe("reduce");
    act(() => toggle.click());
    expect(sent(view.posted).at(-1)).toBe(false);
    expect(localStorage.getItem("pottery.preview.motion")).toBeNull();
  });
});
