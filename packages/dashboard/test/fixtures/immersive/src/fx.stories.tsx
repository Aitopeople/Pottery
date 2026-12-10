// Stories for verify.slow.test.ts: one good scene and one per broken contract. Tagged immersive, so verify
// runs its effect checks, the immersive conditions and the filmstrip on them.
import { createElement as h } from "react";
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
/** Declares T0 (drawn once) and keeps a frame loop. */
export const MovingT0 = { render: () => h(Scene, { tier: "T0" }) };
/** Immersive without the effects runtime (a CSS scroll scene): the probe checks skip it. */
export const NoProbe = { render: () => h("main", { style: { minHeight: "200vh", padding: 48 } }, h("h1", null, "Scroll down")) };
