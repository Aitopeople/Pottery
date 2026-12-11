import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { defineEffect, layer, readLayers } from "./define";
import { EffectCompileError } from "./types";

const fx = defineEffect({
  name: "mesh-gradient",
  kind: "generator",
  tier: "T1",
  description: { en: "Soft color fields drifting into each other", ko: "부드러운 색면이 서로 흘러드는 그라디언트" },
  mood: ["calm", "premium"],
  props: {
    colors: { type: "colors", default: ["--color-brand-500", "--color-info-500"], min: 2, max: 4 },
    count: { type: "int", default: 5, range: [2, 8] },
    swirl: { type: "number", default: 0.3, range: [-1, 1], step: 0.01, bindable: ["pointer", "scroll"] },
    style: { type: "enum", options: ["soft", "hard"], default: "soft", compileTime: true },
    sharp: { type: "boolean", default: false },
  },
  uses: ["color.oklab"],
  glsl: "vec4 effect(Ctx c) { return vec4(0.0); }",
  still: { frame: 1200 },
  firstFrameOffset: 800,
  reveal: "alpha",
  themes: { light: "ink" },
});
const MeshGradient = layer(fx);

const spec = (more: Record<string, unknown>) => ({
  name: "x",
  kind: "generator" as const,
  tier: "T1" as const,
  description: { en: "x", ko: "x" },
  glsl: "vec4 effect(Ctx c) { return vec4(0.0); }",
  ...more,
});

describe("defineEffect", () => {

  it("takes a reveal on generators only, and known reveal and theme values", () => {
    expect(() => defineEffect(spec({ reveal: "radius" }))).not.toThrow();
    expect(() => defineEffect(spec({ kind: "pointwise", glsl: "vec4 effect(Ctx c, vec4 below) { return below; }", reveal: "none" }))).not.toThrow();
    expect(() => defineEffect(spec({ kind: "pointwise", glsl: "vec4 effect(Ctx c, vec4 below) { return below; }", reveal: "alpha" }))).toThrow(/reveals generators only/);
    expect(() => defineEffect(spec({ reveal: "fade" }))).toThrow(/unknown reveal/);
    expect(() => defineEffect(spec({ themes: { light: "own" } }))).not.toThrow();
    expect(() => defineEffect(spec({ themes: { light: "paper" } }))).toThrow(/unknown themes.light/);
  });

  it("takes input on a gather only, with known values", () => {
    const gather = (input: unknown) => spec({ kind: "gather", glsl: "vec4 effect(Ctx c, sampler2D below) { return texture(below, c.uv); }", input });
    expect(() => defineEffect(gather({ scale: 0.5, mipmaps: "nearest", sharp: "inline" }))).not.toThrow();
    expect(() => defineEffect(gather({}))).not.toThrow();
    expect(() => defineEffect(gather({ mipmaps: false }))).not.toThrow();
    expect(() => defineEffect(gather({ scale: 0.25 }))).toThrow(/input.scale must be 1, 0.5 or 0.35/);
    expect(() => defineEffect(gather({ mipmaps: "trilinear" }))).toThrow(/input.mipmaps must be false, "linear" or "nearest"/);
    expect(() => defineEffect(gather({ sharp: "both" }))).toThrow(/input.sharp must be "texture" or "inline"/);
    expect(() => defineEffect(spec({ input: { scale: 0.5 } }))).toThrow(/a generator takes none/);
  });

  it("checks budgetWhen: compile-time props, their values, and a tier below the effect's", () => {
    const props = { levels: { type: "int", default: 2, range: [1, 2], compileTime: true }, warp: { type: "number", default: 1, range: [0, 3] }, style: { type: "enum", options: ["soft", "hard"], default: "soft", compileTime: true } };
    const t2 = (budgetWhen: unknown) => spec({ tier: "T2", props, budgetWhen });
    expect(() => defineEffect(t2([{ props: { levels: 1 }, as: "T1" }, { props: { style: "hard", levels: 1 }, as: "T0" }]))).not.toThrow();
    expect(() => defineEffect(t2([{ props: { levels: 1 }, as: "T2" }]))).toThrow(/not lower than the effect's tier T2/);
    expect(() => defineEffect(t2([{ props: { warp: 0 }, as: "T1" }]))).toThrow(/not compileTime/);
    expect(() => defineEffect(t2([{ props: { depth: 1 }, as: "T1" }]))).toThrow(/no prop named "depth"/);
    expect(() => defineEffect(t2([{ props: { levels: 3 }, as: "T1" }]))).toThrow(/not a value of prop "levels"/);
    expect(() => defineEffect(t2([{ props: { style: "sharp" }, as: "T1" }]))).toThrow(/not a value of prop "style"/);
    expect(() => defineEffect(t2([{ props: {}, as: "T1" }]))).toThrow(/at least one prop/);
  });

  it("checks pointerWhen: the effect's own props and values they can take", () => {
    const props = { follow: { type: "boolean", default: false }, mode: { type: "enum", options: ["point", "front"], default: "point" }, amount: { type: "number", default: 0.5, range: [0, 1] } };
    const fx = (pointerWhen: unknown) => spec({ props, pointerWhen });
    expect(() => defineEffect(fx([{ props: { follow: true } }, { props: { mode: "front", amount: 1 } }]))).not.toThrow();
    expect(() => defineEffect(fx([{ props: { track: true } }]))).toThrow(/pointerWhen: no prop named "track"/);
    expect(() => defineEffect(fx([{ props: { follow: "yes" } }]))).toThrow(/not a value of prop "follow"/);
    expect(() => defineEffect(fx([{ props: { mode: "edge" } }]))).toThrow(/not a value of prop "mode"/);
    expect(() => defineEffect(fx([{ props: { amount: 2 } }]))).toThrow(/not a value of prop "amount"/);
    expect(() => defineEffect(fx([{ props: {} }]))).toThrow(/at least one prop/);
    expect(() => defineEffect(fx({ props: { follow: true } }))).toThrow(/pointerWhen is a list/);
  });

  it("returns the spec frozen, with its collections filled in", () => {
    expect(Object.isFrozen(fx)).toBe(true);
    expect(fx).toMatchObject({ name: "mesh-gradient", kind: "generator", tier: "T1", uses: ["color.oklab"], mood: ["calm", "premium"], extra: {} });
    const bare = defineEffect(spec({}));
    expect(bare).toMatchObject({ props: {}, uses: [], mood: [], extra: {} });
  });

  it.each([
    [{ name: "MeshGradient" }, "kebab-case"],
    [{ description: { en: "x" } }, "description needs en and ko"],
    [{ props: { speed: { type: "number", default: 1 } } }, "need a range"],
    [{ props: { speed: { type: "number", default: 3, range: [0, 2] } } }, "outside [0, 2]"],
    [{ props: { count: { type: "int", default: 2.5, range: [0, 8] } } }, "whole number"],
    [{ props: { speed: { type: "number", default: 1, range: [0, 2], compileTime: true, bindable: ["time"] } } }, "cannot be compileTime or recompile"],
    [{ props: { speed: { type: "number", default: 1, range: [0, 2], bindable: ["wind"] } } }, 'unknown binding "wind"'],
    [{ props: { look: { type: "enum", options: ["a", "b"], default: "c" } } }, "not one of its options"],
    [{ props: { tint: { type: "color", default: "#ff0000" } } }, "token variables"],
    [{ props: { colors: { type: "colors", default: ["--a"], min: 2 } } }, "allowed 2–8"],
    [{ props: { colors: { type: "colors", default: ["--a"], max: 9 } } }, "within 1–8"],
    [{ props: { my_speed: { type: "number", default: 1, range: [0, 2] } } }, "camelCase"],
    [{ extra: { anchors: { type: "vec2[]" } }, cpu: () => ({}) }, "an array needs a size"],
    [{ extra: { anchors: { type: "vec2" } } }, "need a cpu or preprocess step"],
  ])("rejects %j", (more, message) => {
    expect(() => defineEffect(spec(more) as never)).toThrow(EffectCompileError);
    expect(() => defineEffect(spec(more) as never)).toThrow(message);
  });
});

describe("layer()", () => {
  it("renders nothing and carries its effect", () => {
    expect(MeshGradient.effect).toBe(fx);
    expect(MeshGradient.displayName).toBe("MeshGradient");
    const { container } = render(<MeshGradient count={3} />);
    expect(container.innerHTML).toBe("");
  });

  it("reads children into layer nodes: props apart from common props, defaults filled, fragments flattened", () => {
    const nodes = readLayers(
      <>
        <MeshGradient id="bg" count={3} swirl={{ bind: "pointer", axis: "x", to: [-1, 1] }} />
        <>
          <MeshGradient blend="screen" opacity={0.5} mask="bg" maskMode="luma" transform={{ rotate: 10 }}>
            <MeshGradient visible={false} />
            text is skipped
          </MeshGradient>
        </>
        <div>not a layer</div>
      </>,
    );
    expect(nodes).toHaveLength(2);
    expect(nodes[0]).toEqual({
      id: "bg",
      effect: fx,
      props: { count: 3, swirl: { bind: "pointer", axis: "x", to: [-1, 1] } },
      common: { blend: "normal", opacity: 1, visible: true },
    });
    expect(nodes[1]).toMatchObject({
      id: "#1",
      props: {},
      common: { blend: "screen", opacity: 0.5, visible: true, mask: "bg", maskMode: "luma", transform: { rotate: 10 } },
      children: [{ id: "#1.0", common: { visible: false } }],
    });
  });
});

/** Not run: `tsc` checks that each marked line is a type error and the others are not. */
export function typeChecks() {
  const n = Math.random();
  return (
    <>
      <MeshGradient count={3} swirl={-0.5} colors={["--a", "--b"]} style="hard" sharp opacity={0.4} blend="soft-light" />
      <MeshGradient count={n} swirl={n} />
      <MeshGradient swirl={{ bind: "scroll", to: [0, 1] }} />
      {/* @ts-expect-error out of range */}
      <MeshGradient swirl={1.5} />
      {/* @ts-expect-error out of range */}
      <MeshGradient count={9} />
      {/* @ts-expect-error an int takes a whole number */}
      <MeshGradient count={2.5} />
      {/* @ts-expect-error not a prop of this effect */}
      <MeshGradient swirle={0.1} />
      {/* @ts-expect-error not one of the options */}
      <MeshGradient style="medium" />
      {/* @ts-expect-error a binding the prop does not list */}
      <MeshGradient swirl={{ bind: "time" }} />
      {/* @ts-expect-error compile-time props take no binding */}
      <MeshGradient style={{ bind: "time" }} />
      {/* @ts-expect-error opacity is 0–1 */}
      <MeshGradient opacity={2} />
      {/* @ts-expect-error colors are token variables */}
      <MeshGradient colors={["red", "blue"]} />
    </>
  );
}

/** Not run: a list longer than `max` is a type error when the component is called directly (JSX infers arrays wider). */
export function lengthCheck() {
  // @ts-expect-error at most 4 colors
  return MeshGradient({ colors: ["--a", "--b", "--c", "--d", "--e"] });
}

/** Not run: the spec itself is typed too. */
export function specChecks() {
  defineEffect({
    ...spec({}),
    // @ts-expect-error number props need a range
    props: { speed: { type: "number", default: 1 } },
  });
  defineEffect({
    ...spec({}),
    // @ts-expect-error a recompile prop cannot be bindable
    props: { speed: { type: "number", default: 1, range: [0, 2], recompile: { crosses: 0 }, bindable: ["time"] } },
  });
  defineEffect({
    ...spec({}),
    props: { count: { type: "int", default: 4, range: [1, 8] } },
    extra: { points: { type: "vec2[]", size: 8 } },
    cpu: (props) => {
      const c: number = props.count;
      // @ts-expect-error not a prop
      void props.missing;
      return { points: [c] };
    },
  });
}
