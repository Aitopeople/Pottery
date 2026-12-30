import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import { setLocale, withLocale } from "../i18n/index.js";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import { checkCss, type CheckContext } from "./css.js";
import { loadCheckEnvironment, runCheckWith } from "./engine.js";
import { emptyImmersiveIndex, immersiveScope, loadImmersiveIndex, type ImmersiveIndex } from "./immersive.js";
import { RECOMMENDED, resolveRules } from "./rules.js";
import { buildThemeIndex } from "./theme.js";
import { checkTsx } from "./tsx.js";
import type { RuleId } from "./types.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const theme = buildThemeIndex(generateTokens(readTokenSource(systemDir)));
const index: ImmersiveIndex = {
  effects: new Map([
    ["mesh-gradient", "T1"],
    ["grain", "T1"],
    ["plasma-volume", "T2"],
    ["liquid", "T2"],
    ["fluid", "T3"],
    ["ray-march", "T3"],
  ]),
  recipes: new Map([
    ["marquee", "marketing"],
    ["number-roll", "app"],
  ]),
};
const ctx = (extra: Partial<CheckContext> = {}): CheckContext => ({ file: "src/pages/landing.tsx", theme, rules: resolveRules(), spec: new Map(), localVars: new Set(), immersive: index, ...extra });
const found = (code: string, rule: RuleId, extra?: Partial<CheckContext>) => checkTsx(code, ctx(extra)).findings.filter((f) => f.rule === rule);
const texts = (code: string, rule: RuleId, extra?: Partial<CheckContext>) => found(code, rule, extra).map((f) => f.text);
const lines = (code: string, rule: RuleId, extra?: Partial<CheckContext>) => found(code, rule, extra).map((f) => f.line);
const css = (code: string, rule: RuleId, file = "src/styles/landing.css") => checkCss(code, ctx({ file })).findings.filter((f) => f.rule === rule).map((f) => f.text);

const EFFECTS = `
  import { EffectCanvas } from "@/lib/effects";
  import { MeshGradient } from "@/components/ui/effects/mesh-gradient";
  import { Grain } from "@/components/ui/effects/grain";
  import { PlasmaVolume } from "@/components/ui/effects/plasma-volume";
  import { Liquid } from "@/components/ui/effects/liquid";
  import { Fluid } from "@/components/ui/effects/fluid";
  import { RayMarch } from "@/components/ui/effects/ray-march";
`;

afterEach(() => setLocale("en"));

describe("severities", () => {
  it("errors for what breaks the page, warnings for cost and judgement", () => {
    const errors: RuleId[] = ["effect-remote-asset", "scroll-hidden-base", "animation-timeline-order", "non-passive-scroll-listener", "split-without-sr-text", "canvas-unlabeled", "cursor-hidden", "global-side-effect"];
    const warnings: RuleId[] = ["raw-webgl", "effect-color-literal", "effect-hidden-by-opacity", "effect-nesting", "effect-page-budget", "scene-in-app", "scroll-style-read", "motion-config-reduced", "scroll-linked-motion-value", "pointer-effect-ungated", "naive-text-split", "raf-without-cleanup"];
    for (const r of errors) expect(RECOMMENDED[r], r).toBe("error");
    for (const r of warnings) expect(RECOMMENDED[r], r).toBe("warn");
  });

  it("follows a rule turned off in drift-rules", () => {
    const rules = resolveRules({ severity: { "raw-webgl": "off" } });
    const code = `const gl = canvas.getContext("webgl2");`;
    expect(texts(code, "raw-webgl")).toHaveLength(1);
    expect(texts(code, "raw-webgl", { rules })).toEqual([]);
  });
});

describe("immersive-import", () => {
  const rules = resolveRules({ severity: { "immersive-import": "error" } });

  it("lets a product use an outside engine unless its team turns the rule on", () => {
    expect(RECOMMENDED["immersive-import"]).toBe("off");
    const code = `import * as THREE from "three";\nimport gsap from "gsap";\nimport Lenis from "lenis";`;
    expect(checkTsx(code, ctx()).findings).toEqual([]);
    expect(css(`@import "lenis/dist/lenis.css";`, "immersive-import")).toEqual([]);
    expect(texts(code, "immersive-import", { rules })).toEqual(["three", "gsap", "lenis"]);
  });

  it("flags the engines, however they are imported", () => {
    const code = `
      import * as THREE from "three";
      import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
      import { Canvas } from "@react-three/fiber";
      import { Renderer } from "ogl";
      import gsap from "gsap";
      import { ScrollTrigger } from "gsap/ScrollTrigger";
      import Lenis from "lenis";
      import { ReactLenis } from "lenis/react";
      import { MeshGradient } from "@paper-design/shaders-react";
      import { Shader } from "shaders/react";
      export { noise } from "lygia/generative/snoise";
      const later = () => import("three");
      const old = require("@studio-freight/lenis");
    `;
    expect(texts(code, "immersive-import", { rules })).toEqual([
      "three",
      "three/examples/jsm/controls/OrbitControls.js",
      "@react-three/fiber",
      "ogl",
      "gsap",
      "gsap/ScrollTrigger",
      "lenis",
      "lenis/react",
      "@paper-design/shaders-react",
      "shaders/react",
      "lygia/generative/snoise",
      "three",
      "@studio-freight/lenis",
    ]);
  });

  it("leaves look-alike names, local files, motion and type-only imports", () => {
    const code = `
      import { Dots } from "three-dots";
      import { threeColumns } from "./three";
      import { shadersFor } from "@/lib/shaders";
      import { motion } from "motion/react";
      import type { Mesh } from "three";
      import { EffectCanvas } from "@/lib/effects";
    `;
    expect(texts(code, "immersive-import", { rules })).toEqual([]);
  });

  it("flags a stylesheet imported from one", () => {
    expect(checkCss(`@import "lenis/dist/lenis.css";\n@import "./tokens.css";`, ctx({ file: "src/styles/landing.css", rules })).findings.map((f) => f.text)).toEqual(["lenis/dist/lenis.css"]);
  });
});

describe("raw-webgl", () => {
  it("flags WebGL and WebGPU contexts outside the effects runtime", () => {
    const code = `
      const gl = canvas.getContext("webgl2");
      const old = ref.current?.getContext('webgl', { alpha: true });
      const gpu = c.getContext("webgpu");
      const legacy = c.getContext("experimental-webgl");
    `;
    expect(found(code, "raw-webgl")).toHaveLength(4);
    expect(found(code, "raw-webgl")[0].message).toContain("EffectCanvas");
  });

  it("leaves 2D and bitmap contexts, and a kind Drift cannot read", () => {
    const code = `
      const ctx = canvas.getContext("2d");
      const bmp = canvas.getContext("bitmaprenderer");
      const any = canvas.getContext(kind);
    `;
    expect(texts(code, "raw-webgl")).toEqual([]);
  });

  it("is the runtime's own job inside @/lib/effects and the design system's effects sources", () => {
    const code = `const gl = canvas.getContext("webgl2");`;
    for (const file of ["src/lib/effects/runtime/context.ts", "design-system/components/effects/runtime/context.ts", "components/effects/canvas.tsx"]) {
      expect(texts(code, "raw-webgl", { file }), file).toEqual([]);
    }
    // A catalog effect installed into the components folder is not the runtime.
    expect(texts(code, "raw-webgl", { file: "src/components/ui/effects/aurora.ts" })).toHaveLength(1);
    expect(texts(code, "raw-webgl", { file: "src/components/ui/recipes/scene-expand.tsx" })).toHaveLength(1);
  });
});

describe("effect-color-literal", () => {
  it("flags color literals in a layer's props, arrays and ramps", () => {
    const code = `${EFFECTS}
      const a = (
        <EffectCanvas>
          <MeshGradient colors={["#7c3aed", "--color-primary", "oklch(0.7 0.1 200)"]} />
          <PlasmaVolume color="white" ramp={[{ color: "rgb(0 0 0)", at: 0 }, { color: "--color-info", at: 1 }]} />
        </EffectCanvas>
      );
    `;
    expect(texts(code, "effect-color-literal")).toEqual(['colors="#7c3aed"', 'colors="oklch(0.7 0.1 200)"', 'color="white"', 'ramp="rgb(0 0 0)"']);
  });

  it("allows token variables, var(), enums and bindings", () => {
    const code = `${EFFECTS}
      const a = (
        <EffectCanvas>
          <MeshGradient colors={["--color-primary", "var(--color-info)"]} blend="screen" swirl={{ bind: "pointer", axis: "x", to: [0, 1] }} />
          <Grain amount={0.2} style="fine" />
        </EffectCanvas>
      );
      const notALayer = <Badge color="red" />;
    `;
    expect(texts(code, "effect-color-literal")).toEqual([]);
  });

  it("reads layers made in the file with layer(defineEffect(…))", () => {
    const code = `
      import { defineEffect, layer, EffectCanvas } from "@/lib/effects";
      const aurora = defineEffect({ name: "aurora", tier: "T1", kind: "generator" });
      const Aurora = layer(aurora);
      const a = <EffectCanvas><Aurora tint="#ff0000" /></EffectCanvas>;
    `;
    expect(texts(code, "effect-color-literal")).toEqual(['tint="#ff0000"']);
  });
});

describe("effect-remote-asset", () => {
  it("flags remote posters and remote sources on layers", () => {
    const code = `${EFFECTS}
      const a = <EffectCanvas poster={{ src: "https://cdn.example.com/hero.webp" }}><MeshGradient image="//cdn.example.com/n.png" /></EffectCanvas>;
      const b = <EffectCanvas poster="http://example.com/p.jpg" />;
    `;
    expect(texts(code, "effect-remote-asset")).toEqual(["https://cdn.example.com/hero.webp", "//cdn.example.com/n.png", "http://example.com/p.jpg"]);
  });

  it("allows local files, tokens and stills, and remote URLs elsewhere on the page", () => {
    const code = `${EFFECTS}
      const a = <EffectCanvas poster={{ src: "/images/hero.webp" }}><MeshGradient /></EffectCanvas>;
      const b = <EffectCanvas poster="still" />;
      const c = <img src="https://cdn.example.com/photo.jpg" alt="" />;
    `;
    expect(texts(code, "effect-remote-asset")).toEqual([]);
  });
});

describe("effect-hidden-by-opacity", () => {
  it("flags a layer hidden with opacity 0", () => {
    const code = `${EFFECTS} const a = <EffectCanvas><MeshGradient opacity={0} /><Grain opacity="0" /></EffectCanvas>;`;
    expect(found(code, "effect-hidden-by-opacity")).toHaveLength(2);
  });

  it("leaves visible={false}, partial opacity and opacity on other elements", () => {
    const code = `${EFFECTS} const a = <EffectCanvas><MeshGradient visible={false} /><Grain opacity={0.4} /></EffectCanvas>; const b = <div style={{ opacity: 0 }} />; const c = <Box opacity={0} />;`;
    expect(found(code, "effect-hidden-by-opacity")).toEqual([]);
  });
});

describe("effect-nesting", () => {
  it("flags a layer that wraps the bottom of its stack", () => {
    const code = `${EFFECTS}
      const a = (
        <EffectCanvas>
          <Grain>
            <MeshGradient />
          </Grain>
        </EffectCanvas>
      );
    `;
    expect(texts(code, "effect-nesting")).toEqual(["<Grain>"]);
  });

  it("leaves nesting that scopes: a layer below, a blend, a mask, opacity or a transform", () => {
    const code = `${EFFECTS}
      const a = (
        <EffectCanvas>
          <PlasmaVolume />
          <Grain><MeshGradient /></Grain>
        </EffectCanvas>
      );
      const b = <EffectCanvas><Grain blend="screen"><MeshGradient /></Grain></EffectCanvas>;
      const c = <EffectCanvas><Grain mask="logo"><MeshGradient /></Grain></EffectCanvas>;
      const d = <EffectCanvas><Grain opacity={0.5}><MeshGradient /></Grain></EffectCanvas>;
      const e = <EffectCanvas><Grain transform={{ rotate: 10 }}><MeshGradient /></Grain></EffectCanvas>;
      const f = <EffectCanvas><Grain /><MeshGradient /></EffectCanvas>;
    `;
    expect(texts(code, "effect-nesting")).toEqual([]);
  });
});

describe("effect-page-budget", () => {
  it("flags two T2 layers in one canvas", () => {
    const code = `${EFFECTS} const a = <EffectCanvas><PlasmaVolume /><Liquid /></EffectCanvas>;`;
    expect(texts(code, "effect-page-budget")).toEqual(["<Liquid>"]);
  });

  it("flags a second T3 layer in the file, and layers that cost over 6 in one canvas", () => {
    const code = `${EFFECTS}
      const hero = <EffectCanvas><Fluid /><Grain /></EffectCanvas>;
      const footer = <EffectCanvas><RayMarch /></EffectCanvas>;
    `;
    // 6 in the first canvas and 5 in the second: each is within a canvas's 6, and whether both show at once is verify's to see.
    expect(found(code, "effect-page-budget").map((f) => f.message)).toEqual([expect.stringContaining("second T3")]);
    const stack = (n: number) => `${EFFECTS} const a = <EffectCanvas><Fluid />${"<Grain />".repeat(n)}</EffectCanvas>; const b = <EffectCanvas><PlasmaVolume /></EffectCanvas>;`;
    expect(found(stack(1), "effect-page-budget")).toEqual([]);
    expect(found(stack(3), "effect-page-budget").map((f) => f.message)).toEqual([expect.stringContaining("cost 7")]);
  });

  it("stays within budget: one T2 per canvas, a hidden layer, layers whose tier is unknown", () => {
    const code = `${EFFECTS}
      import { Aurora } from "@/components/ui/effects/aurora";
      const hero = <EffectCanvas><PlasmaVolume /><MeshGradient /><Grain /></EffectCanvas>;
      const lower = <EffectCanvas><Liquid /><Liquid visible={false} /></EffectCanvas>;
      const more = <EffectCanvas><Aurora /><Aurora /><Aurora /></EffectCanvas>;
    `;
    expect(texts(code, "effect-page-budget")).toEqual([]);
  });

  it("counts a configuration in budgetWhen as its lower tier, when the props are written as literals", () => {
    const withBudgets: ImmersiveIndex = { ...index, budgets: new Map([["liquid", [{ props: { levels: 1 }, as: "T1" }]]]) };
    const two = (props: string) => `${EFFECTS} const a = <EffectCanvas><PlasmaVolume /><Liquid ${props} /></EffectCanvas>;`;
    expect(texts(two("levels={1}"), "effect-page-budget", { immersive: withBudgets })).toEqual([]);
    // The full configuration, a computed value and a spread still count as T2.
    expect(texts(two("levels={2}"), "effect-page-budget", { immersive: withBudgets })).toEqual(["<Liquid>"]);
    expect(texts(two(""), "effect-page-budget", { immersive: withBudgets })).toEqual(["<Liquid>"]);
    expect(texts(two("levels={n}"), "effect-page-budget", { immersive: withBudgets })).toEqual(["<Liquid>"]);
    expect(texts(two("{...rest} levels={1}"), "effect-page-budget", { immersive: withBudgets })).toEqual(["<Liquid>"]);
    // The cost follows too: T3 + T2 is 8, over a canvas's 6; with the T2 counted as T1 it is 6.
    const page = (props: string) => `${EFFECTS} const a = <EffectCanvas><Fluid /><Liquid ${props} /></EffectCanvas>;`;
    expect(found(page("levels={2}"), "effect-page-budget", { immersive: withBudgets }).map((f) => f.message)).toEqual([expect.stringContaining("cost 8")]);
    expect(texts(page("levels={1}"), "effect-page-budget", { immersive: withBudgets })).toEqual([]);
  });

  it("is quiet without tiers in the registry index", () => {
    const code = `${EFFECTS} const a = <EffectCanvas><PlasmaVolume /><Liquid /></EffectCanvas>;`;
    expect(texts(code, "effect-page-budget", { immersive: emptyImmersiveIndex() })).toEqual([]);
  });
});

describe("scroll-hidden-base", () => {
  it("flags reveal elements hidden by base classes, Motion's initial state, or CSS", () => {
    const code = `
      const a = <section className="scroll-reveal opacity-0" />;
      const b = <div className={cn("translate-y-8", "[animation-timeline:view()]")} />;
      const c = <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} />;
      const d = <div className="scroll-reveal invisible" />;
    `;
    expect(texts(code, "scroll-hidden-base")).toEqual(["opacity-0", "translate-y-8", "initial={{ opacity: 0 }}", "invisible"]);
    expect(css(`.reveal { opacity: 0; animation: fade-up 1ms both; animation-timeline: view(); }`, "scroll-hidden-base")).toEqual(["opacity: 0"]);
  });

  it("leaves hiding in keyframes, behind a variant, in a condition, or on elements that do not reveal on scroll", () => {
    const code = `
      const a = <section className="scroll-reveal" />;
      const b = <div className="opacity-0 transition-opacity data-[open]:opacity-100" />;
      const c = <div className="scroll-reveal data-[hidden]:opacity-0" />;
      const d = <div className={cn("scroll-reveal", hidden && "opacity-0")} />;
      const e = <div className="scroll-reveal translate-y-0" />;
      const f = <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} />;
      const g = <motion.div initial={false} whileInView={{ opacity: 1 }} />;
    `;
    expect(texts(code, "scroll-hidden-base")).toEqual([]);
    expect(css(`@keyframes fade-up { from { opacity: 0; translate: 0 24px; } }\n.reveal { animation: fade-up 1ms both; animation-timeline: view(); }\n.menu { opacity: 0; }`, "scroll-hidden-base")).toEqual([]);
  });
});

describe("animation-timeline-order", () => {
  it("flags the shorthand after the timeline in CSS and style objects, and the pair as classes", () => {
    expect(css(`.reveal { animation-timeline: view(); animation: fade-up 1ms both; }`, "animation-timeline-order")).toEqual(["animation: fade-up 1ms both"]);
    const code = `
      const a = <div style={{ animationTimeline: "view()", animation: "fade 1ms both" }} />;
      const b = <div className="animate-fade-up [animation-timeline:view()]" />;
    `;
    expect(texts(code, "animation-timeline-order")).toEqual(["animation", "animate-fade-up [animation-timeline:view()]"]);
  });

  it("leaves the right order, separate rules and longhands", () => {
    expect(css(`.reveal { animation: fade-up 1ms both; animation-timeline: view(); animation-range: entry 0% entry 100%; }`, "animation-timeline-order")).toEqual([]);
    expect(css(`.a { animation-timeline: view(); }\n.b { animation: spin 1s; }\n.c { animation-timeline: view(); animation-name: fade; }`, "animation-timeline-order")).toEqual([]);
    expect(texts(`const a = <div className="animate-none [animation-timeline:view()]" />; const b = <div className="scroll-reveal animate-spin" />;`, "animation-timeline-order")).toEqual([]);
  });
});

describe("non-passive-scroll-listener", () => {
  it("flags non-passive wheel and touch listeners and handlers that cancel scrolling", () => {
    const code = `
      window.addEventListener("wheel", onWheel, { passive: false });
      el.addEventListener("touchmove", (e) => { e.preventDefault(); });
      function stop(e) { e.preventDefault(); }
      document.addEventListener("touchstart", stop);
      const a = <div onWheel={(e) => e.preventDefault()} />;
    `;
    expect(lines(code, "non-passive-scroll-listener")).toEqual([2, 3, 5, 6]);
    expect(found(code, "non-passive-scroll-listener")[0].message).toContain("passive: false");
  });

  it("leaves passive listeners, other events and handlers that do not cancel", () => {
    const code = `
      window.addEventListener("wheel", onWheel, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: false });
      el.addEventListener("keydown", (e) => e.preventDefault());
      el.addEventListener("touchmove", (e) => setY(e.touches[0].clientY), { passive: true });
      form.addEventListener("submit", (e) => e.preventDefault());
      const a = <div onWheel={(e) => setDelta(e.deltaY)} onClick={(e) => e.preventDefault()} />;
    `;
    expect(found(code, "non-passive-scroll-listener")).toEqual([]);
  });
});

describe("split-without-sr-text", () => {
  it("flags aria-hidden pieces with nothing for screen readers", () => {
    const code = `
      const a = <h1>{chars.map((c, i) => <span aria-hidden key={i}>{c}</span>)}</h1>;
      const b = <h2><span aria-hidden="true">Build</span> <span aria-hidden="true">faster</span></h2>;
      const c = <p><span aria-hidden>{words.map((w) => <span key={w}>{w}</span>)}</span></p>;
    `;
    expect(texts(code, "split-without-sr-text")).toEqual(["<h1>", "<h2>", "<p>"]);
  });

  it("distinguishes mapped logo geometry from hidden SVG lettering", () => {
    const code = `
      const logo = <Button><svg aria-hidden>{ys.map(y => <path d={wave(y)} />)}</svg>파도선</Button>;
      const mark = <div><svg aria-hidden="true">{points.map(p => <circle cx={p.x} />)}</svg>Studio</div>;
      const lost = <h1><svg aria-hidden>{chars.map(c => <text>{c}</text>)}</svg></h1>;
      const mixed = <p><svg aria-hidden>{chars.map(c => { if (c.label) return <text>{c.label}</text>; return <path /> })}</svg></p>;
    `;
    expect(texts(code, "split-without-sr-text")).toEqual(["<h1>", "<p>"]);
  });

  it("leaves pieces with an sr-only original, a label, a visible copy, or icons and separators", () => {
    const code = `
      const a = <h1><span className="sr-only">{title}</span>{chars.map((c) => <span aria-hidden key={c}>{c}</span>)}</h1>;
      const b = <h1 aria-label={title}>{chars.map((c) => <span aria-hidden key={c}>{c}</span>)}</h1>;
      const c = <div><ul>{items.map((i) => <li key={i}>{i}</li>)}</ul><ul aria-hidden>{items.map((i) => <li key={i}>{i}</li>)}</ul></div>;
      const d = <Button><Icon aria-hidden /><ChevronIcon aria-hidden /></Button>;
      const e = <nav><a href="/">Home</a><span aria-hidden>/</span><a href="/a">Orders</a><span aria-hidden>/</span></nav>;
      const f = <div aria-hidden>{chars.map((c) => <span aria-hidden key={c}>{c}</span>)}</div>;
      const g = <p><VisuallyHidden>{text}</VisuallyHidden><span aria-hidden>{a}</span><span aria-hidden>{b}</span></p>;
    `;
    expect(texts(code, "split-without-sr-text")).toEqual([]);
  });
});

describe("canvas-unlabeled", () => {
  it("recognizes named, described keyboard maps while leaving incomplete maps actionable", () => {
    const map = '<canvas tabIndex={0} aria-label="Island" aria-describedby="keys" onKeyDown={pan} />';
    expect(found(map, "canvas-unlabeled")).toEqual([]);
    expect(found(map.replace("<canvas", '<canvas role="region"'), "canvas-unlabeled")).toEqual([]);
    for (const token of ['tabIndex={0}', 'aria-label="Island"', 'aria-describedby="keys"', "onKeyDown={pan}"]) {
      expect(found(map.replace(token, ""), "canvas-unlabeled")).toMatchObject([{ severity: "error" }]);
    }
    expect(found(map.replace("{pan}", "{null}"), "canvas-unlabeled")).toHaveLength(1);
    expect(found(map.replace("{0}", "{-1}"), "canvas-unlabeled")).toHaveLength(1);
    expect(found('<canvas aria-label="Ambiguous image" />', "canvas-unlabeled")).toHaveLength(1);
  });

  it("flags a canvas with no name and no aria-hidden", () => {
    const code = `const a = <canvas ref={ref} />; const b = <canvas role="img" />; const c = <canvas role="img" aria-label="" />;`;
    expect(found(code, "canvas-unlabeled")).toHaveLength(3);
  });

  it("leaves decorative and labelled canvases, spreads and components", () => {
    const code = `
      const a = <canvas aria-hidden />;
      const b = <canvas aria-hidden="true" />;
      const c = <canvas role="img" aria-label="Sales by region" />;
      const d = <canvas role="presentation" />;
      const e = <canvas {...props} />;
      const f = <Canvas />;
      const g = <canvas role="img" aria-labelledby="chart-title" />;
    `;
    expect(found(code, "canvas-unlabeled")).toEqual([]);
  });
});

it("allows modified zoom, a named interactive canvas and visible drag cursors", () => {
  const code = `const c = <canvas role="application" aria-label="Editor" onWheel={e => {if(e.ctrlKey)e.preventDefault()}}/>;
    document.body.style.cursor = "grab";
    document.body.style.setProperty("cursor", "grabbing");`;
  for (const rule of ["cursor-hidden", "canvas-unlabeled", "non-passive-scroll-listener"] as const) {
    expect(found(code, rule)).toEqual([]);
  }
  expect(found('const c = <canvas role="application" />', "canvas-unlabeled")).toHaveLength(1);
  expect(found('const c = <div onWheel={e => {if(e.ctrlKey)e.preventDefault(); e.preventDefault()}}/>', "non-passive-scroll-listener")).toHaveLength(1);
});

describe("cursor-hidden", () => {
  it("flags cursor-none, cursor: none and writing the body's cursor", () => {
    const code = `
      const a = <div className="md:cursor-none" />;
      const b = <div style={{ cursor: "none" }} />;
      document.body.style.cursor = "none";
      document.body.style.setProperty("cursor", "none");
    `;
    expect(found(code, "cursor-hidden")).toHaveLength(4);
    expect(css(`.stage { cursor: none; }`, "cursor-hidden")).toEqual(["cursor: none"]);
  });

  it("leaves other cursors, reading the body's cursor and restoring it", () => {
    const code = `
      const a = <div className="cursor-pointer cursor-grab" />;
      const b = <div style={{ cursor: "not-allowed" }} />;
      const now = document.body.style.cursor;
      el.style.cursor = "grabbing";
      document.body.style.cursor = "";
    `;
    expect(found(code, "cursor-hidden")).toEqual([]);
    expect(css(`.drag { cursor: grabbing; }`, "cursor-hidden")).toEqual([]);
  });
});

describe("global-side-effect", () => {
  it("flags global handlers and writes to the body's style", () => {
    const code = `
      window.onscroll = () => setY(window.scrollY);
      document.onmousemove = track;
      document.body.style.overflow = "hidden";
      Object.assign(document.body.style, { overflow: "hidden" });
      document.body.style.setProperty("background", "black");
    `;
    expect(texts(code, "global-side-effect")).toEqual(["window.onscroll", "document.onmousemove", "document.body.style.overflow", "Object.assign(document.body.style, …)", `document.body.style.setProperty("background", "black")`]);
  });

  it("leaves listeners, element styles, restores and the cursor (cursor-hidden reports it)", () => {
    const code = `
      window.addEventListener("scroll", onScroll, { passive: true });
      el.style.overflow = "hidden";
      ref.current.onclick = handler;
      document.body.style.overflow = prevOverflow;
      document.body.style.overflow = "";
      document.body.style.cursor = "none";
      const v = document.body.style.overflow;
    `;
    expect(texts(code, "global-side-effect")).toEqual([]);
  });
});

describe("scene-in-app", () => {
  const scene = `
    import { ScrollScene, SceneStage } from "@/components/ui/recipes/scroll-scene";
    import { Marquee } from "@/components/ui/recipes/marquee";
    import { NumberRoll } from "@/components/ui/recipes/number-roll";
    import { SceneExpand } from "@/components/ui/recipes/scene-expand";
    export const Page = () => <ScrollScene id="a" length="300vh"><SceneStage /></ScrollScene>;
  `;

  it("flags scenes and marketing recipes on a configured app path", () => {
    expect(texts(scene, "scene-in-app", { appScreen: true })).toEqual(["@/components/ui/recipes/marquee", "@/components/ui/recipes/scene-expand", "<ScrollScene>"]);
  });

  it("reports a rendered scene once, whether or not the index knows its recipe", () => {
    const known: ImmersiveIndex = { ...index, recipes: new Map([...index.recipes, ["scroll-scene", "marketing"]]) };
    expect(texts(scene, "scene-in-app", { appScreen: true, immersive: known })).toEqual(["@/components/ui/recipes/marquee", "@/components/ui/recipes/scene-expand", "<ScrollScene>"]);
    // Imported and not rendered here (passed on, wrapped): the import is what there is to report.
    const passed = `
      import { ScrollScene } from "@/components/ui/recipes/scroll-scene";
      export const scenes = [ScrollScene];
    `;
    expect(texts(passed, "scene-in-app", { appScreen: true, immersive: known })).toEqual(["@/components/ui/recipes/scroll-scene"]);
    // Two scenes from one import are two findings, at the elements.
    const twice = `
      import { ScrollScene } from "@/components/ui/recipes/scroll-scene";
      export const Page = () => <><ScrollScene id="a" length="200vh" /><ScrollScene id="b" length="200vh" /></>;
    `;
    expect(texts(twice, "scene-in-app", { appScreen: true, immersive: known })).toEqual(["<ScrollScene>", "<ScrollScene>"]);
  });

  it("leaves pages outside configured app paths alone", () => {
    expect(texts(scene, "scene-in-app")).toEqual([]);
  });
});

describe("scroll-style-read", () => {
  it("flags layout reads in requestAnimationFrame callbacks and scroll handlers", () => {
    const code = `
      function tick() {
        const r = el.getBoundingClientRect();
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(function step() { const s = getComputedStyle(el); requestAnimationFrame(step); });
      window.addEventListener("scroll", () => requestAnimationFrame(() => { const r = card.getBoundingClientRect(); }), { passive: true });
      const a = <div onScroll={() => window.getComputedStyle(box)} />;
    `;
    expect(lines(code, "scroll-style-read")).toEqual([3, 6, 7, 8]);
  });

  it("leaves reads on resize, in observers and in click handlers", () => {
    const code = `
      const ro = new ResizeObserver(() => { rect = el.getBoundingClientRect(); });
      window.addEventListener("resize", () => { rect = el.getBoundingClientRect(); });
      const a = <button onClick={() => el.getBoundingClientRect()} />;
      requestAnimationFrame(() => { el.style.transform = \`translateY(\${y}px)\`; });
      useEffect(() => { requestAnimationFrame(() => setRect(el.getBoundingClientRect())); }, []);
    `;
    expect(found(code, "scroll-style-read")).toEqual([]);
  });
});

describe("scroll-linked-motion-value", () => {
  it("flags a scroll-driven transform with no reduced-motion branch", () => {
    const code = `
      import { motion, useScroll, useTransform } from "motion/react";
      export function Parallax() {
        const { scrollYProgress } = useScroll();
        const y = useTransform(scrollYProgress, [0, 1], [0, -200]);
        const rotate = useTransform(y, [0, -200], [0, 8]);
        return <motion.div style={{ y, rotate, opacity: y }} />;
      }
    `;
    expect(texts(code, "scroll-linked-motion-value")).toEqual(["y: y", "rotate: rotate"]);
  });

  it("leaves a reduced-motion branch, opacity, a progress bar and pointer-driven values", () => {
    const code = `
      import { motion, useScroll, useTransform, useSpring, useMotionValue } from "motion/react";
      import { useReducedMotionPreference } from "@/lib/motion";
      export function Guarded() {
        const reduce = useReducedMotionPreference();
        const { scrollYProgress } = useScroll();
        const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -200]);
        return <motion.div style={{ y }} />;
      }
      export function Fade() {
        const { scrollYProgress } = useScroll();
        const opacity = useTransform(scrollYProgress, [0, 1], [1, 0]);
        return <motion.div style={{ opacity }} />;
      }
      export function Progress() {
        const { scrollYProgress } = useScroll();
        const scaleX = useSpring(scrollYProgress);
        return <motion.div style={{ scaleX }} />;
      }
      export function Pointer() {
        const mx = useMotionValue(0);
        const x = useTransform(mx, [0, 1], [0, 10]);
        return <motion.div style={{ x }} />;
      }
    `;
    expect(texts(code, "scroll-linked-motion-value")).toEqual([]);
  });
});

describe("pointer-effect-ungated", () => {
  it("flags pointer-move handlers that move things with no fine-pointer gate", () => {
    const code = `
      const onMove = (e) => { card.style.setProperty("--x", e.clientX + "px"); };
      const a = <div onPointerMove={onMove} />;
      const b = <div onMouseMove={(e) => { ref.current.style.transform = \`rotateX(\${e.clientY}deg)\`; }} />;
      window.addEventListener("pointermove", (e) => { glow.style.left = e.clientX + "px"; });
      const x = useMotionValue(0);
      const c = <div onPointerMove={(e) => x.set(e.clientX)} />;
    `;
    expect(texts(code, "pointer-effect-ungated")).toEqual(["onPointerMove", "onMouseMove", "pointermove", "onPointerMove"]);
  });

  it("leaves gated handlers and handlers that only read the pointer", () => {
    const gated = `
      const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const a = <div onPointerMove={(e) => { if (!fine) return; card.style.setProperty("--x", e.clientX + "px"); }} />;
    `;
    const byType = `const a = <div onPointerMove={(e) => { if (e.pointerType !== "mouse") return; el.style.transform = "none"; }} />;`;
    const reads = `const a = <Slider onPointerMove={(e) => setValue(e.clientX)} />; el.addEventListener("pointermove", (e) => log(e.clientX));`;
    for (const code of [gated, byType, reads]) expect(texts(code, "pointer-effect-ungated")).toEqual([]);
  });
});

describe("naive-text-split", () => {
  it("flags text cut by UTF-16 unit and rendered piece by piece", () => {
    const code = `
      const a = <h1>{title.split("").map((c, i) => <span key={i}>{c}</span>)}</h1>;
      const chars = [...headline];
      const b = <h2>{chars.map((c, i) => <span key={i}>{c}</span>)}</h2>;
      const c = <p>{Array.from(props.text).map((c, i) => <span key={i}>{c}</span>)}</p>;
    `;
    expect(texts(code, "naive-text-split")).toEqual(['title.split("")', "[...headline]", "Array.from(props.text)"]);
  });

  it("leaves Intl.Segmenter, arrays copied before rendering and splits that are not rendered", () => {
    const code = `
      const seg = [...new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(title)];
      const a = <h1>{seg.map((s, i) => <span key={i}>{s.segment}</span>)}</h1>;
      const b = <ul>{[...items].sort().map((i) => <li key={i}>{i}</li>)}</ul>;
      const c = <ul>{Array.from(rows).map((r) => <li key={r.id}>{r.name}</li>)}</ul>;
      const letters = word.split("").length;
      const d = <p>{text.split(" ").map((w) => <span key={w}>{w}</span>)}</p>;
    `;
    expect(texts(code, "naive-text-split")).toEqual([]);
  });
});

describe("raf-without-cleanup", () => {
  it("flags an effect that starts a loop and never cancels it", () => {
    const code = `
      useEffect(() => {
        function tick() { draw(); requestAnimationFrame(tick); }
        requestAnimationFrame(tick);
      }, []);
      const loop = () => { step(); requestAnimationFrame(loop); };
      React.useLayoutEffect(() => { loop(); }, []);
    `;
    expect(lines(code, "raf-without-cleanup")).toEqual([2, 7]);
  });

  it("leaves loops cancelled or stopped by a flag in the cleanup, and one-shot frames", () => {
    const code = `
      useEffect(() => {
        let id = 0;
        const tick = () => { draw(); id = requestAnimationFrame(tick); };
        id = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(id);
      }, []);
      useEffect(() => {
        let alive = true;
        const frame = () => { if (!alive) return; draw(); requestAnimationFrame(frame); };
        requestAnimationFrame(frame);
        return () => { alive = false; };
      }, []);
      useEffect(() => { requestAnimationFrame(() => setShown(true)); }, []);
      const onClick = () => requestAnimationFrame(() => el.focus());
    `;
    expect(found(code, "raf-without-cleanup")).toEqual([]);
  });
});

describe("motion-config-reduced (per file)", () => {
  it("reports each Motion import until the project renders the config", () => {
    expect(texts(`import { motion } from "motion/react";`, "motion-config-reduced")).toEqual(["motion/react"]);
    expect(texts(`import { motion } from "framer-motion";`, "motion-config-reduced")).toEqual(["framer-motion"]);
  });

  it("leaves a file that renders the config, type-only imports and recipes", () => {
    const root = `import { motion } from "motion/react"; import { PotteryMotionConfig } from "@/lib/motion"; export const App = () => <PotteryMotionConfig><motion.div /></PotteryMotionConfig>;`;
    const plain = `import { MotionConfig, motion } from "motion/react"; export const App = () => <MotionConfig reducedMotion="user"><motion.div /></MotionConfig>;`;
    expect(texts(root, "motion-config-reduced")).toEqual([]);
    expect(texts(plain, "motion-config-reduced")).toEqual([]);
    expect(texts(`import type { Variants } from "motion/react";`, "motion-config-reduced")).toEqual([]);
    expect(texts(`import { motion } from "motion/react";`, "motion-config-reduced", { file: "src/components/ui/recipes/split-text.tsx" })).toEqual([]);
  });
});

describe("scope", () => {
  it("tells the runtime and recipes apart from catalog effects and pages", () => {
    expect(immersiveScope("src/lib/effects/runtime/mount.ts")).toBe("runtime");
    expect(immersiveScope("src/lib/motion/index.tsx")).toBe("runtime");
    expect(immersiveScope("components/effects/std/noise.ts")).toBe("runtime");
    expect(immersiveScope("design-system/components/effects/define.ts")).toBe("runtime");
    expect(immersiveScope("src/components/ui/recipes/scroll-scene.tsx")).toBe("recipe");
    expect(immersiveScope("design-system/recipes/marquee/marquee.tsx")).toBe("recipe");
    expect(immersiveScope("src/components/ui/effects/mesh-gradient.ts")).toBeUndefined();
    expect(immersiveScope("src/pages/landing.tsx")).toBeUndefined();
  });

  it("checks nothing in the runtime, where the rules' subjects are the implementation", () => {
    const code = `
      import * as THREE from "three";
      const gl = canvas.getContext("webgl2");
      function tick() { el.getBoundingClientRect(); requestAnimationFrame(tick); }
      window.addEventListener("pointermove", (e) => { el.style.transform = "x"; });
    `;
    expect(checkTsx(code, ctx({ file: "src/lib/effects/runtime/mount.ts" })).findings.filter((f) => /webgl|immersive|scroll-style|pointer/.test(f.rule))).toEqual([]);
  });

  it("has every message in Korean", () => {
    setLocale("ko");
    const [f] = found(`const gl = canvas.getContext("webgl2");`, "raw-webgl");
    expect(f.message).toContain("@/lib/effects 밖의");
  });
});

describe("registry index", () => {
  it("reads tiers and surfaces wherever the build puts them, and is empty without them", () => {
    const dir = mkdtempSync(join(tmpdir(), "pottery-immersive-index-"));
    try {
      mkdirSync(join(dir, "registry"));
      const items = [
        { name: "mesh-gradient", meta: { pottery: { effect: { tier: "T1" } } } },
        { name: "plasma-volume", effect: { tier: "T2" } },
        { name: "scene-expand", meta: { recipe: { surface: "marketing" } } },
        { name: "button" },
        { name: "bad", effect: { tier: "T9" } },
      ];
      writeFileSync(join(dir, "registry", "index.json"), JSON.stringify({ items }));
      const loaded = loadImmersiveIndex(dir);
      expect([...loaded.effects]).toEqual([
        ["mesh-gradient", "T1"],
        ["plasma-volume", "T2"],
      ]);
      expect([...loaded.recipes]).toEqual([["scene-expand", "marketing"]]);
      // The shape the registry build writes: effects and recipes in their own lists.
      writeFileSync(
        join(dir, "registry", "index.json"),
        JSON.stringify({ items: [], effects: [{ name: "grain", kind: "effect", effect: { kind: "pointwise", tier: "T1" } }], recipes: [{ name: "scroll-progress", kind: "recipe", recipe: { surface: "marketing" } }] }),
      );
      const built = loadImmersiveIndex(dir);
      expect([...built.effects]).toEqual([["grain", "T1"]]);
      expect(built.budgets).toBeUndefined();
      writeFileSync(
        join(dir, "registry", "index.json"),
        JSON.stringify({ items: [], effects: [{ name: "flow-field", kind: "effect", effect: { kind: "generator", tier: "T2", budgetWhen: [{ props: { levels: 1 }, as: "T1" }, { props: {}, as: "T9" }] } }] }),
      );
      expect([...loadImmersiveIndex(dir).budgets!]).toEqual([["flow-field", [{ props: { levels: 1 }, as: "T1" }]]]);
      expect([...built.recipes]).toEqual([["scroll-progress", "marketing"]]);
      expect(loadImmersiveIndex(systemDir).effects.size).toBeGreaterThanOrEqual(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("drift: immersive rules in a product", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });
  async function check(files: Record<string, string>, drift: { appPaths?: string[]; observation?: "legacy" } = {}) {
    const root = mkdtempSync(join(tmpdir(), "pottery-immersive-"));
    dirs.push(root);
    for (const [rel, text] of Object.entries(files)) {
      mkdirSync(join(root, rel, ".."), { recursive: true });
      writeFileSync(join(root, rel), text);
    }
    const config = resolveConfig(root, { system: { source: systemDir }, drift: { include: ["src/**/*.{ts,tsx,css}"], ...drift } });
    return withLocale("en", async () => runCheckWith(await loadCheckEnvironment(root, config)));
  }
  const rulesOf = (report: Awaited<ReturnType<typeof check>>) => report.findings.map((f) => `${f.file} ${f.rule}`);

  it("reports motion-config-reduced only while no file renders the config", async () => {
    const page = `import { motion } from "motion/react";\nexport const Hero = () => <motion.h1 animate={{ y: 0 }}>Hi</motion.h1>;\n`;
    expect(rulesOf(await check({ "src/pages/home.tsx": page }))).toEqual(["src/pages/home.tsx motion-config-reduced"]);
    const app = `import { PotteryMotionConfig } from "@/lib/motion";\nexport const App = ({ children }) => <PotteryMotionConfig>{children}</PotteryMotionConfig>;\n`;
    expect(rulesOf(await check({ "src/pages/home.tsx": page, "src/app.tsx": app }))).toEqual([]);
    // The motion base defines the provider; defining it is not rendering it around the app.
    const base = `import { MotionConfig } from "motion/react";\nexport const PotteryMotionConfig = ({ children }) => <MotionConfig reducedMotion="user">{children}</MotionConfig>;\n`;
    expect(rulesOf(await check({ "src/pages/home.tsx": page, "src/lib/motion/config.tsx": base }))).toEqual(["src/pages/home.tsx motion-config-reduced"]);
  });

  it("treats drift.appPaths as app screens for scene-in-app", async () => {
    const page = `import { ScrollScene } from "@/components/ui/recipes/scroll-scene";\nexport const P = () => <ScrollScene id="x" length="200vh" />;\n`;
    expect(rulesOf(await check({ "src/admin/report.tsx": page, "src/pages/launch.tsx": page }, { appPaths: ["src/admin/**"], observation: "legacy" }))).toEqual(["src/admin/report.tsx scene-in-app"]);
  });

  it("honours a pottery-ignore comment with a reason", async () => {
    const code = `// pottery-ignore drift non-passive-scroll-listener: map canvas zooms on ctrl+wheel\nel.addEventListener("wheel", zoom, { passive: false });\n`;
    const report = await check({ "src/map.ts": code });
    expect(report.findings.map((f) => [f.rule, f.exception?.valid])).toEqual([["non-passive-scroll-listener", true]]);
    expect(report.summary.errors).toBe(0);
  });
});

it("keeps decorative reveals and labelled pointer surfaces in review while protecting ordinary content", () => {
  const reveal = 'initial={{ opacity: 0 }} whileInView={{ opacity: 1 }}';
  const code = '<><motion.div aria-hidden="true" ' + reveal + '/><motion.div ' + reveal + '>Content</motion.div></>';
  expect(found(code, "scroll-hidden-base")).toMatchObject([{ severity: "warn", designReview: true }, { severity: "error" }]);
  const pointer = '<div role="application" aria-label="Sketch" onPointerMove={move} className="cursor-none"/>';
  expect(found(pointer, "cursor-hidden")).toMatchObject([{ severity: "warn", designReview: true }]);
  const rules = resolveRules({ severity: { "cursor-hidden": "error", "scroll-hidden-base": "error" } });
  expect(found(pointer, "cursor-hidden", { rules })[0].severity).toBe("error");
  expect(found(code, "scroll-hidden-base", { rules }).map(f => f.severity)).toEqual(["error", "error"]);
  expect(found(pointer.replace("onPointerMove", "data-test"), "cursor-hidden")[0].severity).toBe("error");
});

it("only accepts exact approved effect origins", () => {
  const effectOrigins = ["https://cdn.example.com"];
  const code = EFFECTS + '<EffectCanvas poster="https://cdn.example.com/image.png" />';
  expect(texts(code, "effect-remote-asset", { effectOrigins })).toEqual([]);
  expect(texts(code.replace(".com/", ".com.evil/"), "effect-remote-asset", { effectOrigins })).toHaveLength(1);
  for (const value of ["*", "https://cdn.example.com/path", "file:///"]) {
    expect(() => resolveConfig(".", { system: { source: "." }, effectOrigins: [value] })).toThrow("effectOrigins");
  }
});
