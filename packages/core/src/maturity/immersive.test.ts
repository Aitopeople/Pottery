import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { withLocale } from "../i18n/index.js";
import { checkMaturity, formatMaturityReport } from "./gates.js";
import { storyBlocks } from "./immersive.js";

// Effects and recipes are tested against fixtures written the way design-system/effects/README.md and
// design-system/recipes/README.md describe their folders.

const realSystem = resolve(import.meta.dirname, "../../../../design-system");
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const SPEC_EN = `# Thing

What it draws.

## Props

- \`speed\` 0–2.

## When not to use

- Behind long body text.
`;
const SPEC_KO = SPEC_EN.replace("## Props", "## 속성").replace("## When not to use", "## 쓰지 않을 때");

const STORIES = `export default { title: "Effects/Thing", tags: ["immersive"] };

export const Default = { render: () => null };

export const ReducedMotion = {
  render: () => <div data-motion="reduce"><Thing /></div>,
};
`;
const SCROLL_STORY = `
export const Scrolled = {
  render: () => null,
  flow: [{ scroll: { to: { progress: 0.5 } } }],
};
`;

interface Parts {
  maturity?: string;
  spec?: string | null;
  specKo?: string | null;
  stories?: string | null;
  source?: string;
  tier?: unknown;
  /** `meta.recipe.scroll`. */
  scroll?: boolean;
}

/** A design system with no components and one effect and/or one recipe built from the given parts. */
function system(items: { effect?: Parts; recipe?: Parts }) {
  const root = mkdtempSync(join(tmpdir(), "pottery-immersive-"));
  dirs.push(root);
  mkdirSync(join(root, "components"));
  cpSync(join(realSystem, "tokens"), join(root, "tokens"), { recursive: true });
  for (const kind of ["effect", "recipe"] as const) {
    const parts = items[kind];
    if (!parts) continue;
    const name = kind === "effect" ? "mesh-gradient" : "scroll-reveal";
    const ext = kind === "effect" ? "ts" : "tsx";
    const dir = join(root, `${kind}s`, name);
    mkdirSync(dir, { recursive: true });
    const meta =
      kind === "effect"
        ? { effect: { kind: "generator", ...(parts.tier === undefined ? { tier: "T1" } : parts.tier === null ? {} : { tier: parts.tier }), passes: 1 } }
        : { recipe: { surface: "marketing", weight: "light", loops: false, needs: [], ...(parts.scroll === undefined ? {} : { scroll: parts.scroll }) } };
    writeFileSync(
      join(dir, "registry-item.json"),
      JSON.stringify({
        name,
        registryDependencies: kind === "effect" ? ["effects"] : ["motion-base"],
        files: [
          { path: `${name}.${ext}`, target: `${kind}s/${name}.${ext}`, type: "registry:ui" },
          { path: `${name}.stories.tsx`, target: `${kind}s/${name}.stories.tsx`, type: "registry:example" },
        ],
        meta: { owner: "@ds", maturity: { "base-ui": parts.maturity ?? "beta" }, ...meta },
      }),
    );
    const source =
      parts.source ??
      (kind === "effect"
        ? `export const meshGradient = defineEffect({ name: "mesh-gradient", kind: "generator", tier: "T1", props: {} });\n`
        : `export function ScrollReveal() { return <div className="opacity-(--motion-reveal-opacity)" />; }\n`);
    writeFileSync(join(dir, `${name}.${ext}`), source);
    if (parts.stories !== null) writeFileSync(join(dir, `${name}.stories.tsx`), parts.stories ?? STORIES);
    if (parts.spec !== null) writeFileSync(join(dir, `${kind}.md`), parts.spec ?? SPEC_EN);
    if (parts.specKo !== null) writeFileSync(join(dir, `${kind}.ko.md`), parts.specKo ?? SPEC_KO);
  }
  return root;
}

const check = async (root: string) => {
  const report = await withLocale("en", () => checkMaturity(root));
  const problems = (kind: string) =>
    report.immersive.filter((i) => i.kind === kind).flatMap((i) => i.gates.flatMap((g) => g.problems.map((p) => `${g.gate}: ${p}`)));
  return { report, effect: report.immersive.find((i) => i.kind === "effect"), recipe: report.immersive.find((i) => i.kind === "recipe"), problems };
};

describe("storyBlocks", () => {
  it("splits a stories file into one block per export", () => {
    const blocks = storyBlocks(STORIES + SCROLL_STORY);
    expect([...blocks.keys()]).toEqual(["Default", "ReducedMotion", "Scrolled"]);
    expect(blocks.get("Scrolled")).toContain("flow");
    expect(blocks.get("Default")).not.toContain("flow");
  });
});

describe("effect and recipe gates", () => {
  it("passes a complete beta effect and a complete beta recipe", async () => {
    const { report, effect, recipe, problems } = await check(system({ effect: {}, recipe: {} }));
    expect(problems("effect")).toEqual([]);
    expect(problems("recipe")).toEqual([]);
    expect(effect).toMatchObject({ name: "mesh-gradient", maturity: "beta", ready: true, blocking: false });
    expect(effect!.gates.map((g) => g.gate)).toEqual(["spec", "immersive-story", "reduced-motion-story", "when-not-to-use", "tier"]);
    expect(recipe).toMatchObject({ name: "scroll-reveal", readsScroll: false, ready: true });
    expect(recipe!.gates.map((g) => g.gate)).toEqual(["spec", "immersive-story", "reduced-motion-story", "scroll-story", "when-not-to-use"]);
    expect(report.summary.immersive).toEqual({ total: 2, ready: 2, blocking: 0 });
    expect(report.summary.blocking).toBe(0);
  });

  it("blocks an experimental effect without its spec pair, immersive tag or reduced-motion story", async () => {
    const stories = `export default { title: "Effects/Thing" };\nexport const Default = {};\n`;
    const { effect, problems, report } = await check(system({ effect: { maturity: "experimental", specKo: null, stories } }));
    expect(problems("effect")).toEqual([
      "spec: effect.ko.md is missing",
      'immersive-story: mesh-gradient.stories.tsx: no story is tagged "immersive" (tags: ["immersive"] on the default export)',
      "reduced-motion-story: mesh-gradient.stories.tsx: no reduced-motion story (an export named ReducedMotion)",
    ]);
    expect(effect!.blocking).toBe(true);
    expect(report.summary.blocking).toBe(1);
  });

  it("asks the reduced-motion story to render under data-motion=reduce", async () => {
    const stories = STORIES.replace('<div data-motion="reduce">', "<div>");
    expect((await check(system({ effect: { maturity: "experimental", stories } }))).problems("effect")).toEqual([
      'reduced-motion-story: mesh-gradient.stories.tsx: the ReducedMotion story does not render under data-motion="reduce"',
    ]);
    // A decorator or a JSX spread with the attribute counts too.
    const spread = STORIES.replace('<div data-motion="reduce">', '<div {...{ "data-motion": "reduce" }}>');
    expect((await check(system({ effect: { maturity: "experimental", stories: spread } }))).problems("effect")).toEqual([]);
  });

  it("reports beta gates on an experimental item without blocking it", async () => {
    const spec = SPEC_EN.replace(/## When not to use[\s\S]*/, "");
    const { effect, problems } = await check(system({ effect: { maturity: "experimental", spec } }));
    expect(problems("effect")).toEqual(['when-not-to-use: effect.md: no "## When not to use" section']);
    expect(effect).toMatchObject({ ready: false, blocking: false });
  });

  it("blocks a beta item without a when-not-to-use section in either language", async () => {
    const specKo = SPEC_KO.replace("## 쓰지 않을 때", "## 참고");
    const { recipe, problems } = await check(system({ recipe: { specKo } }));
    expect(problems("recipe")).toEqual(['when-not-to-use: recipe.ko.md: no "## 쓰지 않을 때" section']);
    expect(recipe!.blocking).toBe(true);
    // Other wordings of the heading count.
    const wordings = await check(system({ recipe: { spec: SPEC_EN.replace("When not to use", "When not to use it"), specKo: SPEC_KO.replace("쓰지 않을 때", "사용하지 않을 때") } }));
    expect(wordings.problems("recipe")).toEqual([]);
  });

  it("asks a beta recipe that reads scroll for a story with a scroll flow step", async () => {
    const source = `export function ScrollReveal() { return <ScrollScene id="a" length="200vh" />; }\n`;
    const { recipe, problems } = await check(system({ recipe: { source } }));
    expect(recipe!.readsScroll).toBe(true);
    expect(problems("recipe")).toEqual(["scroll-story: scroll-reveal.stories.tsx: the recipe reads scroll, but no story has a flow with a { scroll: … } step"]);
    expect(recipe!.blocking).toBe(true);
    expect((await check(system({ recipe: { source, stories: STORIES + SCROLL_STORY } }))).problems("recipe")).toEqual([]);
    // Still only reported while experimental.
    expect((await check(system({ recipe: { source, maturity: "experimental" } }))).recipe!.blocking).toBe(false);
  });

  it("finds scroll reading in timelines, Motion's scroll hooks, scroll events and scroll bindings", async () => {
    for (const source of [
      `const s = { animationTimeline: "view()" }; const c = "[animation-timeline:view()]";`,
      `const { scrollYProgress } = useScroll();`,
      `<motion.div whileInView={{ opacity: 1 }} />`,
      `window.addEventListener("scroll", onScroll, { passive: true });`,
      `<Reveal progress={{ bind: "scroll", to: [0, 1] }} />`,
    ]) {
      expect((await check(system({ recipe: { source } }))).recipe!.readsScroll, source).toBe(true);
    }
    const plain = `import { usePlayback } from "@/lib/motion";\nexport const Marquee = () => null;\n`;
    expect((await check(system({ recipe: { source: plain } }))).recipe!.readsScroll).toBe(false);
  });

  it("takes meta.recipe.scroll over the source when the item declares it", async () => {
    expect((await check(system({ recipe: { source: "export const Marquee = () => null;\n", scroll: true } }))).recipe!.readsScroll).toBe(true);
    expect((await check(system({ recipe: { source: "const { scrollYProgress } = useScroll();\n", scroll: false } }))).recipe!.readsScroll).toBe(false);
  });

  it("asks a beta effect for a tier in its source that matches the metadata", async () => {
    const mismatch = await check(system({ effect: { tier: "T2" } }));
    expect(mismatch.problems("effect")).toEqual(["tier: mesh-gradient.ts declares tier T1, but meta.effect.tier is T2"]);
    expect(mismatch.effect!.blocking).toBe(true);
    expect((await check(system({ effect: { tier: null } }))).problems("effect")).toEqual(["tier: registry-item.json: meta.effect.tier is missing or not one of T0, T1, T2, T3"]);
    expect((await check(system({ effect: { tier: "T9" } }))).problems("effect")).toEqual(["tier: registry-item.json: meta.effect.tier is missing or not one of T0, T1, T2, T3"]);
    const noTier = `export const meshGradient = defineEffect({ name: "mesh-gradient", kind: "generator" });\n`;
    expect((await check(system({ effect: { source: noTier } }))).problems("effect")).toEqual(["tier: mesh-gradient.ts: defineEffect declares no tier"]);
  });

  it("reports missing stories under every story gate", async () => {
    const source = `const { scrollY } = useScroll();\n`;
    expect((await check(system({ recipe: { stories: null, source } }))).problems("recipe")).toEqual([
      "immersive-story: no stories file",
      "reduced-motion-story: no stories file",
      "scroll-story: no stories file",
    ]);
  });

  it("does not block a deprecated item", async () => {
    const { effect } = await check(system({ effect: { maturity: "deprecated", spec: null, specKo: null, stories: null } }));
    expect(effect).toMatchObject({ ready: false, blocking: false });
  });

  it("selects effects and recipes by folder name, and lists them in the text report", async () => {
    const root = system({ effect: { maturity: "experimental", specKo: null }, recipe: {} });
    const only = await withLocale("en", () => checkMaturity(root, { only: ["scroll-reveal"] }));
    expect(only.immersive.map((i) => i.name)).toEqual(["scroll-reveal"]);
    await expect(withLocale("en", () => checkMaturity(root, { only: ["nope"] }))).rejects.toThrow("nope");

    const report = await withLocale("en", () => checkMaturity(root));
    const text = await withLocale("en", () => formatMaturityReport(report, { all: true }));
    expect(text).toContain("✗ effect mesh-gradient (experimental) — spec");
    expect(text).toContain("    spec (experimental): effect.ko.md is missing");
    expect(text).toContain("✓ recipe scroll-reveal (beta)");
    expect(text).toMatch(/beta\/stable failing 0 · design review pending 0\n2 effects and recipes · passing every gate 1 · failing their level 1$/);
  });
});
