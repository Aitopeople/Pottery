// Stories for verify.slow.test.ts: one good scene and one per broken contract. Tagged immersive, so verify
// runs its effect checks, the immersive conditions and the filmstrip on them.
import { createElement as h, useEffect, useRef, useState } from "react";
import { Scene } from "./fx";

export default { title: "Fixture/Effects", tags: ["immersive"] };

export const Good = { render: () => h(Scene, {}) };
export const Blank = { render: () => h(Scene, { variant: "blank" }) };
export const ThreeContexts = { render: () => h(Scene, { count: 3 }) };
export const NeverRestores = { render: () => h(Scene, { variant: "never-restores" }) };
export const LowContrast = { render: () => h(Scene, { textColor: "#3b3b5c" }) };
export const ThirdParty = { render: () => h(Scene, { beacon: true }) };
export const WheelHijack = { render: () => h(Scene, { hijack: true }), flow: [{ scroll: { to: "bottom", by: "wheel" } }] };
export const CompileError = { render: () => h(Scene, { variant: "compile-error" }) };
export const IgnoresReduce = { render: () => h(Scene, { variant: "ignores-reduce" }) };
export const NeverIdle = { render: () => h(Scene, { variant: "never-idle" }) };
export const NeedsGpu = { render: () => h(Scene, { variant: "needs-gpu" }) };
export const Heavy = { render: () => h(Scene, { variant: "heavy" }) };
/** A sheet drawn once, with nothing over it; when its context is lost, a poster of one flat color shows. */
export const Paper = { render: () => h(Scene, { variant: "paper", tier: "T0", poster: "flat", bare: true }) };
/** The same sheet without a poster: its area is empty while the context is lost. */
export const PaperNoPoster = { render: () => h(Scene, { variant: "paper", tier: "T0", poster: "none", bare: true }) };
/** A light under the pointer: drawn when it moves, off under reduced motion and on a touch screen. */
export const PointerLight = { render: () => h(Scene, { variant: "pointer" }) };
/** Says it reads the pointer and draws the same picture wherever it is. */
export const PointerDead = { render: () => h(Scene, { variant: "pointer-dead" }) };
/** Follows the pointer under reduced motion and on a touch screen too. */
export const PointerUngated = { render: () => h(Scene, { variant: "pointer-ungated" }) };
/** A light so strong that the heading over it cannot be read while the pointer is near. */
export const PointerGlare = { render: () => h(Scene, { variant: "pointer-glare" }) };
/** Never sleeps again once the pointer has moved. */
export const PointerRestless = { render: () => h(Scene, { variant: "pointer-restless" }) };
/** Declares T0 (drawn once) and keeps a frame loop. */
export const MovingT0 = { render: () => h(Scene, { tier: "T0" }) };
function DevicePixelBox() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.devicePixelContentBoxSize[0].inlineSize));
    observer.observe(box.current!, { box: "device-pixel-content-box" });
    return () => observer.disconnect();
  }, []);
  return h("main", { style: { padding: 48 } }, h("h1", null, `100 px is ${width} device pixels`), h("div", { ref: box, style: { width: 100, height: 100 } }));
}
/** What a canvas is sized by: an emulated device scale leaves it at 100, a browser started at 2× gives 200. */
export const DevicePixels = { render: () => h(DevicePixelBox), flow: [{ waitFor: { role: "heading", name: "100 px is 200 device pixels" } }] };
/** Immersive without the effects runtime (a CSS scroll scene): the probe checks skip it. */
export const NoProbe = { render: () => h("main", { style: { minHeight: "200vh", padding: 48 } }, h("h1", null, "Scroll down")) };
