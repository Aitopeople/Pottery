import { defineEffect, layer } from "@/lib/effects";
import { SceneLayer } from "@/components/ui/recipes/scroll-scene";
import { sample } from "@/lib/sample";
import { sceneBinding, ShaderScene } from "./scene-shader";

export default {
  title: "Recipes/Scene: shader",
  tags: ["immersive"],
};

/**
 * Rays for these stories: light fanning from above the stage over a two-color ramp. `intensity` and the
 * ramp's `offset` take scroll bindings. Written for this file only.
 */
const Rays = layer(
  defineEffect({
    name: "scene-shader-story-rays",
    kind: "generator",
    tier: "T1",
    description: { en: "Rays from above over a two-color ramp", ko: "두 색 램프 위로 위에서 퍼지는 빛줄기" },
    props: {
      colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary", "--color-info"], min: 3, max: 3 },
      intensity: { type: "number", default: 1, range: [0, 1], bindable: ["scroll"] },
      offset: { type: "number", default: 0, range: [0, 1], bindable: ["scroll"] },
    },
    uses: ["color.oklab"],
    glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = (c.uv - vec2(0.5, 1.15)) * vec2(c.aspect, 1.0);
  float a = atan(p.x, -p.y);
  float rays = 0.5 + 0.5 * cos(a * 14.0 + p_offset * 3.1415927);
  float light = clamp(rays * exp(-length(p) * 1.2) * p_intensity * 1.4, 0.0, 1.0);
  vec3 base = mix(p_colors[0].xyz, p_colors[1].xyz, clamp(0.25 + 0.5 * p_offset - 0.3 * c.uv.y, 0.0, 1.0));
  return vec4(color_oklabToLinear(mix(base, p_colors[2].xyz, light)), 1.0);
}
`,
  }),
);

const Scene = (props: { grain?: number }) => (
  <ShaderScene id="glow" grain={props.grain} layers={<Rays intensity={sceneBinding("glow", [0.1, 1], [0, 0.8], "out")} offset={sceneBinding("glow", [0, 1])} />}>
    <SceneLayer range={[0, 0.6]} from={{ y: 0 }} to={{ y: "-6vh" }} className="absolute inset-x-0 bottom-0 flex justify-center p-lg">
      <div className="flex flex-col items-center gap-xs rounded-lg bg-surface p-lg text-center shadow-md">
        <h2 className="text-display-md text-fg">{sample({ en: "Morning light", ko: "아침 햇살" })}</h2>
        <p className="text-body-lg text-fg-subtle">{sample({ en: "The rays strengthen as you scroll.", ko: "스크롤할수록 빛줄기가 강해진다." })}</p>
        <a href="#light" className="text-body-md text-primary underline">
          {sample({ en: "See the series", ko: "연작 보기" })}
        </a>
      </div>
    </SceneLayer>
  </ShaderScene>
);

export const Default = { render: () => <Scene /> };

/** Scrolled through: the rays strengthen and the ramp shifts with the scene's progress. */
export const Scrolled = {
  render: () => <Scene />,
  flow: () => [
    { scroll: { to: { progress: 0 } } },
    { scroll: { to: { progress: 0.25 } } },
    { scroll: { to: { progress: 0.5 } } },
    { scroll: { to: { progress: 0.75 } } },
    { scroll: { to: { progress: 1 } } },
  ],
};

/** With grain over the rays: it moves on its own, so the canvas shows a pause control. */
export const WithGrain = { render: () => <Scene grain={0.05} /> };

/** Keyboard scrolling drives the shader; Tab reaches the link and the pause control. */
export const Keyboard = {
  render: () => <Scene grain={0.05} />,
  flow: () => [{ scroll: { to: { progress: 0.5 }, by: "keyboard" } }, { press: "Tab" }, { press: "Tab" }],
};

/** Reduced motion: no pinned stage; the canvas on its end still. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Scene grain={0.05} />
    </div>
  ),
};
