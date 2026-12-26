import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { SectionToneShift } from "./section-tone-shift";

export default {
  title: "Recipes/Section tone shift",
  tags: ["immersive"],
};

/**
 * A soft field for these stories: two colors of the first palette and two of the next, mixed by `mix`, which
 * takes the tone shift's scroll binding. Written for this file only.
 */
const Field = layer(
  defineEffect({
    name: "section-tone-shift-story-field",
    kind: "generator",
    tier: "T1",
    description: { en: "A soft field that blends from one palette to another", ko: "한 팔레트에서 다른 팔레트로 섞이는 부드러운 필드" },
    props: {
      colors: { type: "colors", default: ["--color-surface", "--color-primary-subtle", "--palette-neutral-90", "--palette-primary-80"], min: 4, max: 4 },
      mix: { type: "number", default: 0, range: [0, 1], bindable: ["scroll"] },
    },
    uses: ["color.oklab", "noise.value2"],
    glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = c.uv * vec2(c.aspect, 1.0);
  float n = noise_value2(p * 1.5 + vec2(c.seed, 2.0));
  vec3 a = mix(p_colors[0].xyz, p_colors[1].xyz, n);
  vec3 b = mix(p_colors[2].xyz, p_colors[3].xyz, n);
  return vec4(color_oklabToLinear(mix(a, b, p_mix)), 1.0);
}
`,
  }),
);

const Section = (props: { title: string; body: string; link: string }) => (
  <section className="flex min-h-svh items-center justify-center p-xl">
    {/* Each section's text on its own surface: the backdrop is between two tones during the shift. */}
    <div className="flex flex-col items-center gap-sm rounded-lg bg-surface p-xl text-center shadow-md">
      <h2 className="text-display-md text-fg">{props.title}</h2>
      <p className="text-body-lg text-fg-subtle">{props.body}</p>
      <a tabIndex={0} href="#more" className="text-body-md text-primary underline">
        {props.link}
      </a>
    </div>
  </section>
);

const Scene = (props: { effect?: boolean }) => (
  <SectionToneShift
    id="tones"
    effect={
      props.effect
        ? (mix) => (
            <EffectCanvas scene="tones" className="absolute inset-0">
              <Field mix={mix} />
            </EffectCanvas>
          )
        : undefined
    }
    first={<Section title={sample({ en: "By day", ko: "낮에는" })} body={sample({ en: "Bright rooms, open doors.", ko: "밝은 방, 열린 문." })} link={sample({ en: "Day plans", ko: "낮 요금제" })} />}
    second={<Section title={sample({ en: "By night", ko: "밤에는" })} body={sample({ en: "The same place, lit low.", ko: "같은 곳, 낮은 조명." })} link={sample({ en: "Night plans", ko: "밤 요금제" })} />}
  />
);

export const Default = { render: () => <Scene /> };

/** With an effect behind both sections: its palette blends to the next section's at the boundary. */
export const WithEffect = { render: () => <Scene effect /> };

/** Scrolled through: the surface (and the effect's palette) shifts to the dark section's as the boundary passes. */
export const Scrolled = {
  render: () => <Scene effect />,
  flow: () => [
    { scroll: { to: { progress: 0 } } },
    { scroll: { to: { progress: 0.25 } } },
    { scroll: { to: { progress: 0.5 } } },
    { scroll: { to: { progress: 0.75 } } },
    { scroll: { to: { progress: 1 } } },
  ],
};

/** Tab from the first section's link to the next: native focus scrolling, nothing in the way. */
export const Keyboard = {
  render: () => <Scene effect />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "link", name: sample({ en: "Day plans", ko: "낮 요금제" }) } },
    { press: "Tab" }, { expectFocus: { role: "link", name: sample({ en: "Night plans", ko: "밤 요금제" }) } },
  ],
  flow: () => [{ press: "Tab" }, { press: "Tab" }],
};

/** Reduced motion: each section on its own surface, no crossfade and no backdrop. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Scene effect />
    </div>
  ),
};
