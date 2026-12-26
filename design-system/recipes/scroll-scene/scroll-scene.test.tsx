import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sceneProgress } from "@/lib/effects";
import { currentStepIndex, SceneLayer, sceneLayerVars, sceneSpan, SceneStage, SceneStep, SceneSteps, sceneTimelineName, ScrollScene } from "./scroll-scene";

describe("step logic", () => {
  it("is the last step whose center has crossed the stage's center, the first before any has", () => {
    const lines = [100, 900, 1700];
    expect(currentStepIndex(lines, 0)).toBe(0);
    expect(currentStepIndex(lines, 100)).toBe(0);
    expect(currentStepIndex(lines, 899)).toBe(0);
    expect(currentStepIndex(lines, 900)).toBe(1);
    expect(currentStepIndex(lines, 5000)).toBe(2);
    // Scrolling back: the same answer at the same position, whatever the direction.
    expect(currentStepIndex(lines, 1200)).toBe(1);
    expect(currentStepIndex([], 300)).toBe(0);
  });

  it("maps a scene's span like the effects runtime: pinned from top to bottom, passing from entering to leaving", () => {
    expect(sceneSpan("pin", 500, 3000, 800)).toEqual({ start: 500, end: 2700 });
    expect(sceneSpan("pass", 500, 600, 800)).toEqual({ start: -300, end: 1100 });
  });
});

describe("layer values", () => {
  it("animates only the groups either end names, over the range as timeline percentages", () => {
    const { style, animates } = sceneLayerVars([0.25, 0.5], { opacity: 0 }, { opacity: 1 });
    expect(animates).toBe("opacity");
    expect(style["--layer-animations"]).toBe("pottery-scene-opacity");
    expect(style["--layer-from-pct"]).toBe("25%");
    expect(style["--layer-to-pct"]).toBe("50%");
    expect(style["--layer-start"]).toBe("0.25");
    expect(style["--layer-span"]).toBe("0.25");
  });

  it("writes lengths in px or as given, identity for what an end leaves out, and the resting state", () => {
    const { style, animates } = sceneLayerVars([0.6, 0.2], { y: 40, blur: 4 }, { y: "-8vh", scale: 0.9 }, "from");
    expect(animates).toBe("transform filter");
    expect(style["--from-y"]).toBe("40px");
    expect(style["--to-y"]).toBe("-8vh");
    expect(style["--from-scale"]).toBe("1");
    expect(style["--to-scale"]).toBe("0.9");
    expect(style["--to-blur"]).toBe("0px");
    expect(style["--layer-rest"]).toBe("0");
    // A reversed range is sorted.
    expect(style["--layer-from-pct"]).toBe("20%");
  });

  it("names the view timeline after the scene", () => {
    expect(sceneTimelineName("launch week!")).toBe("--scene-launch-week-");
  });
});

// jsdom has no layout: each test places the scene and its steps by hand.
const STEP = 800;
let scrollY = 0;
function place(sceneHeight = 3 * STEP) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const el = this as HTMLElement;
    const step = el.dataset.stepId;
    const index = step ? ["plan", "build", "ship"].indexOf(step) : -1;
    const top = (index >= 0 ? index * STEP : 0) - scrollY;
    const height = index >= 0 ? STEP : sceneHeight;
    return { top, bottom: top + height, left: 0, right: 1024, width: 1024, height, x: 0, y: top, toJSON() {} } as DOMRect;
  });
}
async function scrollTo(y: number) {
  scrollY = y;
  Object.defineProperty(window, "scrollY", { configurable: true, value: y });
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
  });
}

function Scene(props: { onStep?: (id: string, index: number) => void; reduce?: boolean }) {
  return (
    <div data-motion={props.reduce ? "reduce" : undefined}>
      <ScrollScene id="test" onStep={props.onStep}>
        <SceneStage>
          <SceneLayer range={[0, 0.5]} from={{ opacity: 1 }} to={{ opacity: 0.5 }}>
            <h2>Title</h2>
          </SceneLayer>
          <SceneLayer rest="from" from={{ scale: 1 }} to={{ scale: 0.9 }}>
            <p>Card</p>
          </SceneLayer>
        </SceneStage>
        <SceneSteps>
          {["plan", "build", "ship"].map((id) => (
            <SceneStep key={id} id={id}>
              <a href={`#${id}`}>{id}</a>
            </SceneStep>
          ))}
        </SceneSteps>
      </ScrollScene>
    </div>
  );
}

describe("ScrollScene", () => {
  beforeEach(() => {
    scrollY = 0;
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    // One frame per call, at once: the scene schedules at most one per scroll burst.
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(performance.now());
      return 1;
    });
    place();
  });
  afterEach(() => vi.restoreAllMocks());

  it("unpins a clipped stage on a short viewport and pins again after rotation", () => {
    let available = 250;
    vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => available);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => 420);
    const { container } = render(<ScrollScene id="short"><SceneStage><p>Long copy</p></SceneStage></ScrollScene>);
    const scene = container.querySelector<HTMLElement>('[data-slot="scroll-scene"]')!;
    expect(scene.dataset.unpinned).toBe("overflow");
    expect(scene.dataset.layout).toBe("list");
    available = 650;
    act(() => { window.dispatchEvent(new Event("resize")); });
    expect(scene.dataset.layout).toBe("scene");
  });

  it("stays pinned when a layer starts outside a wrapper that clips it", () => {
    vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => 400);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => 400);
    // The layer itself fits; a wrapper's scroll height also counts the part waiting below.
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) { return this.getAttribute("data-slot") === "scene-layer" ? 400 : 800; });
    const layout = (id: string, children: React.ReactNode) => render(<ScrollScene id={id}><SceneStage>{children}</SceneStage></ScrollScene>)
      .container.querySelector<HTMLElement>('[data-slot="scroll-scene"]')!.dataset.layout;
    const layer = <SceneLayer from={{ y: "100%" }} to={{ y: 0 }}>Water</SceneLayer>;
    expect(layout("clipped-layer", <div style={{ overflowY: "clip" }}>{layer}</div>)).toBe("scene");
    expect(layout("open-layer", <div>{layer}</div>)).toBe("list");
    expect(layout("clipped-text", <div style={{ overflowY: "clip" }}>Long copy</div>)).toBe("list");
  });

  it("registers with the effects runtime under its id while mounted, so <EffectCanvas scene> gets progress", () => {
    const { unmount } = render(<Scene />);
    // Pinned: 0 at the scene's top, 1 when its bottom meets the viewport's bottom.
    const end = 3 * STEP - window.innerHeight;
    expect(sceneProgress("test", 0)).toBe(0);
    expect(sceneProgress("test", end / 2)).toBeCloseTo(0.5);
    expect(sceneProgress("test", end)).toBe(1);
    unmount();
    expect(sceneProgress("test", 0)).toBeNull();
  });

  it("marks the current step on the scene and calls onStep when the reader scrolls to another", async () => {
    const onStep = vi.fn();
    const { container } = render(<Scene onStep={onStep} />);
    const scene = container.querySelector('[data-slot="scroll-scene"]') as HTMLElement;
    expect(scene.dataset.layout).toBe("scene");
    expect(scene.dataset.step).toBe("plan");
    expect(onStep).not.toHaveBeenCalled();

    // Step 2's center (1200) meets the viewport's center at 1200 - innerHeight / 2.
    await scrollTo(1200 - window.innerHeight / 2 - 1);
    expect(scene.dataset.step).toBe("plan");
    await scrollTo(1200 - window.innerHeight / 2);
    expect(scene.dataset.step).toBe("build");
    expect(onStep).toHaveBeenLastCalledWith("build", 1);
    expect(container.querySelector('[data-step-id="build"]')).toHaveProperty("dataset.current", "");

    await scrollTo(0);
    expect(scene.dataset.step).toBe("plan");
    expect(onStep).toHaveBeenLastCalledWith("plan", 0);
  });

  it("writes --scene-progress once per frame where CSS has no scroll timelines", async () => {
    vi.spyOn(CSS, "supports").mockReturnValue(false);
    const { container } = render(<Scene />);
    const scene = container.querySelector('[data-slot="scroll-scene"]') as HTMLElement;
    const end = 3 * STEP - window.innerHeight;
    await scrollTo(end / 4);
    expect(Number(scene.style.getPropertyValue("--scene-progress"))).toBeCloseTo(0.25);
  });

  it("leaves the DOM to CSS where scroll timelines exist", async () => {
    vi.spyOn(CSS, "supports").mockReturnValue(true);
    const { container } = render(<Scene />);
    await scrollTo(400);
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).style.getPropertyValue("--scene-progress")).toBe("");
  });

  it("is a list in its final state under reduced motion: last step current, layers at rest, no frame loop", async () => {
    const raf = vi.mocked(window.requestAnimationFrame);
    const { container } = render(<Scene reduce />);
    const scene = container.querySelector('[data-slot="scroll-scene"]') as HTMLElement;
    expect(scene.dataset.layout).toBe("list");
    expect(scene.dataset.step).toBe("ship");
    const [title, card] = [...container.querySelectorAll<HTMLElement>('[data-slot="scene-layer"]')];
    expect(title!.style.getPropertyValue("--layer-rest")).toBe("1");
    expect(card!.style.getPropertyValue("--layer-rest")).toBe("0");
    raf.mockClear();
    await scrollTo(1200);
    expect(raf).not.toHaveBeenCalled();
    expect(scene.style.getPropertyValue("--scene-progress")).toBe("");
    expect(scene.dataset.step).toBe("ship");
  });

  it("reveals a partially obscured stage control without moving to a step", async () => {
    const user = userEvent.setup();
    const scroll = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    const { getByRole } = render(
      <ScrollScene id="controls">
        <SceneStage><button>Pause</button></SceneStage>
      </ScrollScene>,
    );
    const pause = getByRole("button");
    vi.spyOn(pause, "getBoundingClientRect").mockReturnValue(new DOMRect(0, window.innerHeight - 24, 36, 36));
    await user.tab();
    expect(scroll).toHaveBeenCalledWith({ top: 16, behavior: "instant" });
  });

  it("brings a step to the stage's center when the keyboard focuses something inside it", async () => {
    const user = userEvent.setup();
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<Scene />);
    await user.tab();
    await user.tab();
    // The second link is in step 2, whose center is at 1200.
    expect(scrollToSpy).toHaveBeenLastCalledWith({ top: 1200 - window.innerHeight / 2 + 1, behavior: "instant" });
  });

  it("takes no input: no wheel, touch or key listener, and the scroll listener is passive", () => {
    const add = vi.spyOn(window, "addEventListener");
    const addDoc = vi.spyOn(document, "addEventListener");
    render(<Scene />);
    const events = [...add.mock.calls, ...addDoc.mock.calls].map((c) => c[0]);
    expect(events.filter((e) => /wheel|touch|key|pointer/.test(String(e)))).toEqual([]);
    for (const call of add.mock.calls.filter((c) => c[0] === "scroll")) expect(call[2]).toMatchObject({ passive: true });
  });
});
