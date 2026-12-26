import { defineEffect, layer } from "@/lib/effects";
import { SceneLayer } from "@/components/ui/recipes/scroll-scene";
import { sample } from "@/lib/sample";
import { sceneBinding, ShaderScene } from "./scene-shader";

export default {
  title: "Recipes/Scene: shader",
  tags: ["immersive"],
};

/** One pass. Scroll raises the sun and shifts the three ridgelines at different rates. */
const Rays = layer(
  defineEffect({
    name: "scene-shader-story-rays",
    kind: "generator",
    tier: "T1",
    themes: { light: "own" },
    description: { en: "First light over the hills", ko: "산등성이 위로 비치는 첫 햇살" },
    props: {
      colors: { type: "colors", default: ["--color-decor-1-soft", "--color-decor-glow", "--color-decor-3-soft", "--color-surface", "--color-surface-inverse"], min: 5, max: 5 },
      intensity: { type: "number", default: 1, range: [0, 1], bindable: ["scroll"] },
      offset: { type: "number", default: 0, range: [0, 1], bindable: ["scroll"] },
    },
    uses: ["color.oklab"],
    glsl: /* glsl */ `
float ridge(float x) {
  return 0.057 * sin(x * 4.7) + 0.024 * cos(x * 11.0) + 0.009 * sin(x * 25.0);
}

vec4 effect(Ctx c) {
  vec2 p = vec2((c.uv.x - 0.5) * c.aspect, c.uv.y);
  float aa = 1.5 / max(c.res.y, 1.0);
  vec3 light = mix(p_colors[3].xyz, p_colors[4].xyz, c.dark);
  vec3 shade = mix(p_colors[4].xyz, p_colors[3].xyz, c.dark);
  vec3 ink = mix(shade, p_colors[1].xyz, 0.45);
  vec3 sky = mix(p_colors[2].xyz, p_colors[0].xyz, smoothstep(0.45, 0.95, p.y));
  vec2 sun = p - vec2(0.07 * c.aspect, 0.56 + p_offset * 0.21);
  float d = length(sun);
  float radius = min(0.094, c.aspect * 0.16);
  float halo = exp(-max(0.0, d - radius) * 5.5);
  vec3 col = mix(sky, light, halo * (0.36 + 0.28 * p_intensity));
  col = mix(col, light, 1.0 - smoothstep(radius - aa, radius + aa, d));
  for (int i = 0; i < 3; ++i) {
    float k = float(i);
    float edge = 0.55 - 0.104 * k + ridge(p.x + k * 2.1 + (0.028 + 0.035 * k) * p_offset);
    vec3 hill = mix(ink, sky, 0.49 - k * 0.18 + 0.17 * smoothstep(edge - 0.18, edge, p.y));
    col = mix(col, hill, 1.0 - smoothstep(edge - aa, edge + aa, p.y));
  }
  return vec4(color_oklabToLinear(col), 1.0);
}
`,
  }),
);

const Scene = (props: { grain?: number }) => (
  <>
    <ShaderScene id="glow" grain={props.grain} layers={<Rays intensity={sceneBinding("glow", [0.1, 1], [0, 0.8], "out")} offset={sceneBinding("glow", [0, 1])} />}>
      <SceneLayer range={[0, 1]} from={{ y: 0 }} to={{ y: "-3svh" }} className={props.grain ? "absolute inset-x-0 bottom-0 flex justify-center px-xs pb-3xl md:px-md" : "absolute inset-x-0 bottom-0 flex justify-center px-xs pb-lg md:px-md md:pb-3xl"}>
        <div className="flex max-w-full flex-col items-center gap-sm rounded-xl bg-surface px-sm py-md md:px-lg text-center text-balance [overflow-wrap:anywhere]">
          <h2 className="text-heading-lg md:text-display-md font-semibold text-fg">{sample({ en: "First light", ko: "아침 햇살" })}</h2>
          <p className="text-body-md text-fg-subtle">{sample({ en: "The sun rises over three ridges.", ko: "세 겹의 산등성이 위로 해가 떠오릅니다." })}</p>
          <a tabIndex={0} href="#light" className="text-body-md text-primary-fg underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            {sample({ en: "Skip to the series", ko: "장면 건너뛰고 연작 보기" })}
          </a>
        </div>
      </SceneLayer>
    </ShaderScene>
    <h2 id="light" tabIndex={-1} className="py-xl text-heading-lg [overflow-wrap:anywhere] md:text-display-md font-semibold text-fg">{sample({ en: "Mountain studies", ko: "산의 빛 연작" })}</h2>
  </>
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
  keyboardFlow: () => [
    { waitFor: { role: "button", name: sample({ en: "Pause animation", ko: "애니메이션 일시정지" }) } },
    { press: "Tab" }, { expectFocus: { role: "button", name: sample({ en: "Pause animation", ko: "애니메이션 일시정지" }) } },
    { press: "Tab" }, { expectFocus: { role: "link", name: sample({ en: "Skip to the series", ko: "장면 건너뛰고 연작 보기" }) } },
  ],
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
