import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { SceneLayer, SceneStage, SceneStep, SceneSteps, ScrollScene } from "./scroll-scene";

export default {
  title: "Recipes/Scroll scene",
  tags: ["immersive"],
};

/**
 * A field for these stories only: three token colors in OKLab bands that slide with the scene's progress
 * (`Ctx.progress`). Static otherwise, so the scene moves only when the reader scrolls.
 */
const SceneField = layer(
  defineEffect({
    name: "scroll-scene-story-field",
    kind: "generator",
    tier: "T1",
    description: { en: "Token color bands that slide with the scene's progress", ko: "장면 진행도를 따라 미끄러지는 토큰 색 띠" },
    props: {
      colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary", "--color-info"], min: 3, max: 3 },
    },
    uses: ["color.oklab", "noise.value2"],
    glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = c.uv * vec2(c.aspect, 1.0);
  float n = noise_value2(p * 2.5 + vec2(c.seed, 0.0));
  float t = clamp(0.1 + 0.5 * (1.0 - c.uv.y) + 0.3 * n + 0.35 * c.progress - 0.1, 0.0, 1.0);
  vec3 lab = t < 0.5 ? mix(p_colors[0].xyz, p_colors[1].xyz, t * 2.0) : mix(p_colors[1].xyz, p_colors[2].xyz, t * 2.0 - 1.0);
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
  }),
);

const copy = {
  title: () => sample({ en: "Launch week", ko: "출시 주간" }),
  lead: () => sample({ en: "Everything new, one scroll at a time.", ko: "새로 나온 모든 것을 스크롤 한 번에 하나씩." }),
  steps: () => [
    { id: "plan", title: sample({ en: "Plan", ko: "계획" }), body: sample({ en: "Sketch the release with the people who ship it.", ko: "출시할 사람들과 함께 릴리스를 그린다." }), link: sample({ en: "Read the plan", ko: "계획 읽기" }) },
    { id: "build", title: sample({ en: "Build", ko: "만들기" }), body: sample({ en: "Every piece lands behind a flag first.", ko: "모든 조각은 먼저 플래그 뒤에 들어간다." }), link: sample({ en: "See the builds", ko: "빌드 보기" }) },
    { id: "ship", title: sample({ en: "Ship", ko: "출시" }), body: sample({ en: "Turn it on for everyone, then watch.", ko: "모두에게 켜고 지켜본다." }), link: sample({ en: "Ship notes", ko: "출시 노트" }) },
  ],
};

/**
 * A pinned stage (a field that follows `Ctx.progress`, a title that moves back) and three steps that scroll
 * past it. The steps sit on surface cards, so their text never lies on the effect.
 */
const Scene = (props: { onStep?: (id: string) => void }) => (
  <ScrollScene id="launch" onStep={props.onStep}>
    <SceneStage>
      <EffectCanvas scene="launch" poster="tokens" className="absolute inset-0">
        <SceneField />
      </EffectCanvas>
      <SceneLayer range={[0, 0.4]} from={{ y: 0, scale: 1 }} to={{ y: "-6vh", scale: 0.9 }} className="absolute inset-x-0 top-0 flex justify-center p-lg">
        <div className="flex flex-col items-center gap-xs rounded-lg bg-surface p-lg text-center shadow-md">
          <h2 className="text-display-md text-fg">{copy.title()}</h2>
          <p className="text-body-lg text-fg-subtle">{copy.lead()}</p>
        </div>
      </SceneLayer>
    </SceneStage>
    <SceneSteps>
      {copy.steps().map((s) => (
        <SceneStep key={s.id} id={s.id} className="px-lg">
          <article className="flex w-full flex-col gap-sm rounded-lg bg-surface p-lg shadow-md md:w-2/5">
            <h3 className="text-heading-md text-fg">{s.title}</h3>
            <p className="text-body-md text-fg-subtle">{s.body}</p>
            <a tabIndex={0} href={`#${s.id}`} className="text-body-md text-primary underline">
              {s.link}
            </a>
          </article>
        </SceneStep>
      ))}
    </SceneSteps>
  </ScrollScene>
);

export const Default = { render: () => <Scene /> };

/** Scrolled through: the field slides and darkens, the title moves back, each step becomes current in turn. */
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

/** Real wheel input: the page must move under it (a scene never takes the input). */
export const Wheel = {
  render: () => <Scene />,
  flow: () => [{ scroll: { to: { progress: 0.5 }, by: "wheel" } }, { scroll: { to: "top", by: "keyboard" } }],
};

/** Tab into the steps: each focused link brings its step to the stage's center. */
export const Keyboard = {
  render: () => <Scene />,
  keyboardFlow: () => copy.steps().flatMap(item => [
    { press: "Tab" }, { expectFocus: { role: "link", name: item.link } },
  ]),
  flow: () => [{ press: "Tab" }, { press: "Tab" }, { press: "Tab" }],
};

/** Reduced motion: no pinned stage; the title, the field's end and the steps one after another. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Scene />
    </div>
  ),
};
