// @vitest-environment jsdom
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error plain browser module without types
import { isTop, setupInspect, usageOf } from "./inspect.js";

type Fiber = { name: string; memoizedProps: Record<string, unknown> | null; return: Fiber | null };

/** Build a return-chain from outermost to innermost; `src` tags a fiber as a usage. */
function chain(...specs: [name: string, src?: string][]): Fiber[] {
  const out: Fiber[] = [];
  for (const [name, src] of specs) out.push({ name, memoizedProps: src ? { "data-pottery-src": src } : {}, return: out[out.length - 1] ?? null });
  return out;
}

describe("inspect runtime: usage resolution", () => {
  it("skips untagged fibers between parts that carry the same tag", () => {
    // AccordionContent passes its props through a provider into Base UI's panel and the DOM node.
    const f = chain(["Root", "a.tsx:1:1"], ["AccordionContent", "a.tsx:9:7"], ["Provider"], ["Memo"], ["Panel", "a.tsx:9:7"], ["div", "a.tsx:9:7"], ["text"]);
    const usage = usageOf(f[f.length - 1]);
    expect(usage.name).toBe("AccordionContent");
    expect(usage.memoizedProps["data-pottery-src"]).toBe("a.tsx:9:7");
    expect(isTop(f[1])).toBe(true);
    expect(isTop(f[4])).toBe(false);
  });

  it("stops at a different tag and returns null outside any usage", () => {
    const f = chain(["Card", "p.tsx:3:5"], ["Wrapper"], ["Button", "p.tsx:4:7"], ["button", "p.tsx:4:7"]);
    expect(usageOf(f[3]).name).toBe("Button");
    expect(usageOf(f[1]).name).toBe("Card");
    expect(usageOf(chain(["App"], ["div"])[1])).toBeNull();
  });
});

// --- Throughput ---------------------------------------------------------------------------------
// A page of tagged buttons as React would leave it: each DOM node points at its host fiber, which
// sits under a component fiber carrying the usage tag. Counters record the work each event costs.

const FIBER_KEY = "__reactFiber$test";
const SRC = "data-pottery-src";
const count = { resolves: 0, walks: 0, rects: 0 };
const posted: { type: string }[] = [];
let frames: FrameRequestCallback[] = [];
/** Run what the runtime queued for the next frame. */
const frame = () => {
  const run = frames;
  frames = [];
  for (const f of run) f(performance.now());
};
let buttons: HTMLButtonElement[] = [];
let runtime: { handle: (msg: unknown) => void };

function page(n: number) {
  const root = { tag: 3, memoizedProps: {}, child: null as unknown, return: null, sibling: null };
  const container = document.createElement("div");
  document.body.append(container);
  let prev: { sibling: unknown } | null = null;
  buttons = [];
  for (let i = 0; i < n; i++) {
    const src = `p.tsx:${i + 1}:5`;
    const component = { tag: 0, type: { name: "Button" }, memoizedProps: { [SRC]: src, "data-pottery-name": "Button", size: "sm" }, return: root, sibling: null, child: null as unknown, alternate: null };
    const el = document.createElement("button");
    el.textContent = `b${i}`;
    container.append(el);
    const host = { tag: 5, stateNode: el, memoizedProps: { [SRC]: src }, return: component, sibling: null, child: null, alternate: null };
    component.child = host;
    Object.defineProperty(el, FIBER_KEY, {
      enumerable: true,
      get() {
        count.resolves++;
        return host;
      },
    });
    // A distinct box per button, so the hover overlay shows which one it follows.
    el.getBoundingClientRect = () => {
      count.rects++;
      return { left: i * 100, top: 50, right: i * 100 + 80, bottom: 80, width: 80, height: 30, x: i * 100, y: 50, toJSON() {} } as DOMRect;
    };
    if (prev) prev.sibling = component;
    else root.child = component;
    prev = component;
    buttons.push(el);
  }
  const fiberRoot = {
    get current() {
      count.walks++;
      return root;
    },
  };
  (window as unknown as { __POTTERY_ROOTS__: Set<unknown> }).__POTTERY_ROOTS__ = new Set([fiberRoot]);
}

const move = (el: Element) => el.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, composed: true }));
const reset = () => {
  count.resolves = count.walks = count.rects = 0;
  posted.length = 0;
};
const hoverBox = () => (document.querySelector("pottery-inspect")!.shadowRoot!.querySelector(".box.hover") as HTMLElement).style;

describe("inspect runtime: throughput", () => {
  beforeAll(() => {
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
    vi.stubGlobal("cancelAnimationFrame", () => undefined);
    page(30);
    runtime = setupInspect((msg: { type: string }) => posted.push(msg));
    runtime.handle({ type: "pottery:inspect", on: true, select: null });
    frame();
  });
  afterAll(() => vi.unstubAllGlobals());
  beforeEach(() => {
    frame();
    reset();
  });

  it("reports computed layout on selection and preview resize", () => {
    const el = buttons[4];
    el.style.cssText = "display:flex;gap:8px 16px;text-align:end;width:260px";
    el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    expect(posted.at(-1)).toMatchObject({ selection: { layout: { display: "flex", gap: "8px 16px", textAlign: "end", width: "260px" } } });
    el.style.width = "180px";
    window.dispatchEvent(new Event("resize"));
    frame();
    expect(posted.at(-1)).toMatchObject({ type: "pottery:selection-props", selection: { layout: { width: "180px" } } });
    runtime.handle({ type: "pottery:inspect", on: true, select: null });
  });

  it("previews slots together and restores each original without touching siblings", () => {
    const fiber = (buttons[0] as unknown as Record<string, { return: Fiber }>)[FIBER_KEY].return;
    const original = { root: "rounded", title: "text-sm" };
    fiber.memoizedProps!.classNames = original;
    const win = window as unknown as { __POTTERY_RENDERERS__?: unknown[] };
    win.__POTTERY_RENDERERS__ = [{ overrideProps: (f: Fiber, _path: string[], props: Fiber["memoizedProps"]) => { f.memoizedProps = props; } }];
    const edit = (props: Record<string, unknown>) => runtime.handle({ type: "pottery:override", src: "p.tsx:1:5", props });
    try {
      fiber.memoizedProps!.gap = "sm";
      edit({ gap: { base: "sm", lg: "xl" } });
      expect(fiber.memoizedProps!.gap).toEqual({ base: "sm", lg: "xl" });
      edit({});
      expect(fiber.memoizedProps!.gap).toBe("sm");
      edit({ "classNames.title": "text-lg", "classNames.footer": "p-0" });
      expect(fiber.memoizedProps!.classNames).toEqual({ root: "rounded", title: "text-lg", footer: "p-0" });
      edit({ "classNames.footer": "gap-0" });
      expect(fiber.memoizedProps!.classNames).toEqual({ ...original, footer: "gap-0" });
      edit({});
      expect(fiber.memoizedProps!.classNames).toEqual({ root: "rounded", title: "text-sm" });
    } finally {
      edit({});
      delete win.__POTTERY_RENDERERS__;
    }
  });

  it("resolves the hovered usage once per frame, not once per pointer move", () => {
    for (let i = 0; i < 100; i++) move(buttons[3]);
    frame();
    expect(count.resolves).toBe(1);
    // Still on the same element next frame: nothing to resolve or draw.
    for (let i = 0; i < 100; i++) move(buttons[3]);
    frame();
    expect(count.resolves).toBe(1);
    expect(hoverBox().left).toBe("300px");
  });

  it("draws the hover box once per frame while the pointer sweeps across usages", () => {
    for (let i = 0; i < 100; i++) move(buttons[i % 10]);
    frame();
    expect(count.rects).toBeLessThanOrEqual(1);
    expect(count.resolves).toBe(1);
    // The box follows where the pointer ended.
    expect(hoverBox().left).toBe("900px");
  });

  it("redraws a selection once per frame while the page scrolls", () => {
    runtime.handle({ type: "pottery:inspect", on: true, select: "p.tsx:5:5" });
    frame();
    reset();
    for (let i = 0; i < 50; i++) window.dispatchEvent(new Event("scroll"));
    frame();
    expect(count.walks).toBeLessThanOrEqual(1);
    expect(count.rects).toBeLessThanOrEqual(2);
  });

  it("reports the selection once per frame of commits, and only when it changed", async () => {
    runtime.handle({ type: "pottery:inspect", on: true, select: "p.tsx:6:5" });
    frame();
    await Promise.resolve();
    reset();
    const commit = (window as unknown as { __POTTERY_ON_COMMIT__: () => void }).__POTTERY_ON_COMMIT__;
    for (let i = 0; i < 20; i++) {
      commit();
      await Promise.resolve();
    }
    frame();
    await Promise.resolve();
    // The props did not change: nothing to tell the dashboard.
    expect(posted.filter((m) => m.type === "pottery:selection-props")).toHaveLength(0);
    // A hot update that changes a prop is reported once.
    reset();
    for (let i = 0; i < 20; i++) {
      commit();
      await Promise.resolve();
    }
    const fiber = (window as unknown as { __POTTERY_INSPECT__: { fibersBySrc: (s: string) => { memoizedProps: Record<string, unknown> }[] } }).__POTTERY_INSPECT__.fibersBySrc("p.tsx:6:5")[0];
    fiber.memoizedProps = { ...fiber.memoizedProps, size: "lg" };
    commit();
    await Promise.resolve();
    frame();
    await Promise.resolve();
    const reports = posted.filter((m) => m.type === "pottery:selection-props") as unknown as { selection: { props: { size: string } } }[];
    expect(reports).toHaveLength(1);
    expect(reports[0].selection.props.size).toBe("lg");
  });
});
