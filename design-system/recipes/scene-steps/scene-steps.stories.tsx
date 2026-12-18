import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { SceneStep } from "@/components/ui/recipes/scroll-scene";
import { sample } from "@/lib/sample";
import { StepCard, StepScene, useStepBinding } from "./scene-steps";

export default {
  title: "Recipes/Scene: steps",
  tags: ["immersive"],
};

/**
 * The visual for these stories: rings of three token colors whose spacing (`rings`) and blend (`mix`) take
 * scroll bindings. Written for this file only.
 */
const Rings = layer(
  defineEffect({
    name: "scene-steps-story-rings",
    kind: "generator",
    tier: "T1",
    description: { en: "Rings of token colors with a bindable spacing and blend", ko: "간격과 섞임을 바인딩할 수 있는 토큰 색 고리" },
    props: {
      colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary", "--color-info"], min: 3, max: 3 },
      rings: { type: "number", default: 4, range: [1, 12], bindable: ["scroll"] },
      mix: { type: "number", default: 0, range: [0, 1], bindable: ["scroll"] },
    },
    uses: ["color.oklab"],
    glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = (c.uv - 0.5) * vec2(c.aspect, 1.0);
  float r = length(p);
  float band = 0.5 + 0.5 * cos(r * p_rings * 6.2831853);
  vec3 accent = mix(p_colors[1].xyz, p_colors[2].xyz, p_mix);
  vec3 lab = mix(p_colors[0].xyz, accent, band * (1.0 - 0.6 * r));
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
  }),
);

/** The visual reads its presets inside the scene: one value per step, interpolated by scroll. */
function Visual() {
  return (
    <EffectCanvas scene="how" className="absolute inset-0">
      <Rings rings={useStepBinding([2, 6, 10])} mix={useStepBinding([0, 1, 0.3])} />
    </EffectCanvas>
  );
}

const linkName = (title: string) => sample({ en: `How it works · ${title}`, ko: `작동 방식 · ${title}` });

const steps = () => [
  { id: "connect", title: sample({ en: "Connect", ko: "연결" }), body: sample({ en: "Link the accounts you already use.", ko: "이미 쓰는 계정을 연결한다." }) },
  { id: "sort", title: sample({ en: "Sort", ko: "정리" }), body: sample({ en: "Rules file every receipt where it belongs.", ko: "규칙이 영수증을 제자리에 넣는다." }) },
  { id: "close", title: sample({ en: "Close", ko: "마감" }), body: sample({ en: "The month closes itself; you sign.", ko: "월말은 저절로 마감되고, 서명만 한다." }) },
];

const Scene = () => (
  <StepScene id="how" visual={<Visual />}>
    {steps().map((s) => (
      <SceneStep key={s.id} id={s.id}>
        <StepCard>
          <h3 className="text-heading-lg text-fg">{s.title}</h3>
          <p className="text-body-lg text-fg-subtle">{s.body}</p>
          <a tabIndex={0} aria-label={linkName(s.title)} href={`#${s.id}`} className="text-body-md text-primary underline">
            {sample({ en: "How it works", ko: "작동 방식" })}
          </a>
        </StepCard>
      </SceneStep>
    ))}
  </StepScene>
);

export const Default = { render: () => <Scene /> };

/** Scrolled through: the rings tighten and change color from one step's preset to the next. */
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

/** Tab through the steps' links: each focused step is brought to the stage's center and selects its preset. */
export const Keyboard = {
  render: () => <Scene />,
  keyboardFlow: () => steps().flatMap(item => [
    { press: "Tab" }, { expectFocus: { role: "link", name: linkName(item.title) } },
  ]),
  flow: () => [{ press: "Tab" }, { press: "Tab" }, { press: "Tab" }],
};

/** Reduced motion: the visual on the last step's preset, the steps as a list after it. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Scene />
    </div>
  ),
};
