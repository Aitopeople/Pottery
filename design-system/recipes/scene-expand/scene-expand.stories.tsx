import { defineEffect, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { SceneExpand } from "./scene-expand";

export default {
  title: "Recipes/Scene: expand",
  tags: ["immersive"],
};

/** The media for these stories: a still field of three token colors, written for this file only. */
const Media = layer(
  defineEffect({
    name: "scene-expand-story-media",
    kind: "generator",
    tier: "T1",
    description: { en: "A still field of three token colors", ko: "세 토큰 색의 멈춘 필드" },
    props: {
      colors: { type: "colors", default: ["--color-primary", "--color-info", "--color-surface-inverse"], min: 3, max: 3 },
    },
    uses: ["color.oklab", "noise.value2"],
    glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = c.uv * vec2(c.aspect, 1.0);
  float n = noise_value2(p * 2.0 + vec2(3.0, c.seed));
  float t = clamp(0.7 * c.uv.x + 0.5 * n - 0.15, 0.0, 1.0);
  vec3 lab = t < 0.5 ? mix(p_colors[0].xyz, p_colors[1].xyz, t * 2.0) : mix(p_colors[1].xyz, p_colors[2].xyz, t * 2.0 - 1.0);
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
  }),
);

const Title = () => (
  <>
    <h2 className="text-display-md text-fg">{sample({ en: "Studio, full screen", ko: "스튜디오, 전체 화면으로" })}</h2>
    <p className="text-body-lg text-fg-subtle">{sample({ en: "Scroll to open the canvas.", ko: "스크롤하면 캔버스가 열린다." })}</p>
    <a tabIndex={0} href="#studio" className="text-body-md text-primary underline">
      {sample({ en: "Open the studio", ko: "스튜디오 열기" })}
    </a>
  </>
);

const Scene = () => (
  <SceneExpand id="studio" title={<Title />} label={sample({ en: "Studio preview", ko: "스튜디오 미리보기" })}>
    <Media />
  </SceneExpand>
);

export const Default = { render: () => <Scene /> };

/** Scrolled through: the card grows to the whole stage while the title moves back. */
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

/** Tab reaches the title's link at once: it never leaves the stage. Keyboard scrolling moves the scene. */
export const Keyboard = {
  render: () => <Scene />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "link", name: sample({ en: "Open the studio", ko: "스튜디오 열기" }) } },
  ],
  flow: () => [{ press: "Tab" }, { scroll: { to: "bottom", by: "keyboard" } }],
};

/** Reduced motion: no pinned stage; the media full-stage and the title above it. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Scene />
    </div>
  ),
};
