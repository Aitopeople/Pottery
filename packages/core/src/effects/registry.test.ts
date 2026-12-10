import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { builtItem, editJson, effect, effectsSystem, recipe } from "../../test/effects-system.js";
import { removeTemp, system, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { buildRegistry } from "../registry/build.js";
import { installComponents } from "../registry/install.js";
import { componentStatus, installedFiles, readLock } from "../registry/lock.js";
import { readProvenance, stripProvenance } from "../registry/provenance.js";
import { sha256 } from "../tokens/source.js";

afterEach(removeTemp);

describe("registry build with effects and recipes", () => {
  it("builds each as a registry:ui with its metadata and lists them apart from the components", () => {
    const root = effectsSystem();
    const { index } = buildRegistry(root);
    expect(index.items.map((i) => i.name)).toContain("effects");
    expect(index.items.map((i) => i.name)).not.toContain("glow");
    expect(index.items.map((i) => i.name)).not.toContain("scroll-progress");
    expect(index.effects).toEqual([
      {
        name: "glow",
        kind: "effect",
        title: "Glow",
        description: "A glow over the page",
        i18n: { ko: { description: "페이지 위의 glow" } },
        implementations: { "base-ui": "experimental" },
        registryDependencies: ["effects"],
        exports: ["glow", "Glow"],
        effect: { kind: "generator", tier: "T1", passes: 1, mood: ["calm"], bindable: { amount: ["scroll"] }, uses: [] },
      },
      expect.objectContaining({ name: "soft-light", registryDependencies: ["effects", "glow"], effect: expect.objectContaining({ kind: "pointwise" }) }),
    ]);
    expect(index.recipes).toEqual([
      expect.objectContaining({ name: "scroll-progress", kind: "recipe", exports: ["ScrollProgress"], recipe: { surface: "marketing", weight: "light", loops: false, needs: [] } }),
    ]);

    const glow = builtItem(root, "glow");
    expect(glow.type).toBe("registry:ui");
    expect(glow.meta.pottery.effect).toEqual(index.effects![0].effect);
    expect(glow.files.map((f) => [f.type, f.target])).toEqual([
      ["registry:ui", "effects/glow.ts"],
      ["registry:example", "effects/glow.stories.tsx"],
    ]);
    expect(builtItem(root, "scroll-progress").meta.pottery.recipe).toMatchObject({ surface: "marketing" });
  });

  it("carries themes and budgetWhen into the built item and the index when the effect declares them", () => {
    const root = effectsSystem();
    const file = join(root, "effects/glow/glow.ts");
    writeFileSync(file, readFileSync(file, "utf8").replace("  glsl:", '  themes: { light: "own" },\n  budgetWhen: [{ props: { levels: 1 }, as: "T0" }],\n  glsl:'));
    editJson(join(root, "effects/glow/registry-item.json"), (j) => Object.assign(j.meta.effect, { themes: { light: "own" }, budgetWhen: [{ props: { levels: 1 }, as: "T0" }] }));
    const { index } = buildRegistry(root);
    const want = { themes: { light: "own" }, budgetWhen: [{ props: { levels: 1 }, as: "T0" }] };
    expect(index.effects!.find((e) => e.name === "glow")!.effect).toMatchObject(want);
    expect(builtItem(root, "glow").meta.pottery.effect).toMatchObject(want);
    // An effect without them has neither key.
    expect(Object.keys(index.effects!.find((e) => e.name === "soft-light")!.effect)).toEqual(["kind", "tier", "passes", "mood", "bindable", "uses"]);
  });

  it("builds a design system without effects or recipes", () => {
    const { index } = buildRegistry(system());
    expect(index.effects).toEqual([]);
    expect(index.recipes).toEqual([]);
  });

  it("skips effects/std, effects/techniques and folders without an item", () => {
    const root = effectsSystem();
    write(join(root, "effects", "std", "REFERENCE.md"), "# Reference\n");
    write(join(root, "effects", "techniques", "domain-warp.md"), "# Domain warp\n");
    write(join(root, "effects", "draft", "draft.ts"), "export {};\n");
    expect(buildRegistry(root).index.effects!.map((e) => e.name)).toEqual(["glow", "soft-light"]);
  });

  it.each([
    ["an npm dependency", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.dependencies = ["three"])), /effects\/glow: an effect may not depend on npm packages \(three\)/],
    ["a component dependency", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.registryDependencies = ["effects", "table"])), /effects\/glow: an effect may depend only on "effects" and other effects, not table/],
    ["no runtime dependency", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.registryDependencies = [])), /registryDependencies must include "effects"/],
    ["an unknown kind", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.meta.effect.kind = "blur")), /meta\.effect\.kind must be one of/],
    ["metadata that disagrees with defineEffect", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.meta.effect.tier = "T2")), /defineEffect's tier is "T1", meta\.effect\.tier "T2"/],
    ["themes the source does not declare", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.meta.effect.themes = { light: "ink" })), /defineEffect's themes\.light is not set, meta\.effect\.themes\.light "ink"/],
    ["an unknown theme look", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.meta.effect.themes = { light: "paper" })), /meta\.effect\.themes\.light must be one of ink, own/],
    ["a budget the source does not declare", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.meta.effect.budgetWhen = [{ props: { levels: 1 }, as: "T0" }])), /must both have budgetWhen, or neither/],
    ["a budget that is not lower than its tier", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.meta.effect.budgetWhen = [{ props: { levels: 1 }, as: "T1" }])), /"as" must be a tier lower than T1/],
    ["an unknown binding", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.meta.effect.bindable = { amount: ["wind"] })), /unknown binding "wind"/],
    ["a target outside effects/", (r: string) => editJson(join(r, "effects/glow/registry-item.json"), (j) => (j.files[0].target = "glow.ts")), /the target must be under effects\//],
    ["a missing layer component", (r: string) => writeFileSync(join(r, "effects/glow/glow.ts"), readFileSync(join(r, "effects/glow/glow.ts"), "utf8").replace("export const Glow", "const Glow")), /must export the layer component Glow/],
  ])("refuses an effect with %s", (_, edit, message) => {
    const root = effectsSystem();
    edit(root);
    expect(() => buildRegistry(root)).toThrow(message);
    // Nothing is written when a check fails.
    expect(existsSync(join(root, "registry", "index.json"))).toBe(false);
  });

  it("lets a recipe need motion and nothing else", () => {
    const root = effectsSystem();
    recipe(root, "marquee", { dependencies: ["motion@^12.0.0"] }, { needs: ["motion"], loops: true, weight: "heavy" });
    expect(buildRegistry(root).index.recipes!.find((r) => r.name === "marquee")!.recipe).toEqual({ surface: "marketing", weight: "heavy", loops: true, needs: ["motion"] });

    recipe(root, "marquee", { dependencies: ["motion@^12.0.0"] }, { needs: [] });
    expect(() => buildRegistry(root)).toThrow(/recipes\/marquee: npm dependencies outside meta\.recipe\.needs: motion/);
    recipe(root, "marquee", { dependencies: ["gsap"] }, { needs: ["gsap"] });
    expect(() => buildRegistry(root)).toThrow(/meta\.recipe\.needs allows only \[\] or \["motion"\]/);
  });

  it("checks a recipe's imports of effects and the runtime against its registryDependencies", () => {
    const root = effectsSystem();
    recipe(root, "glow-hero", {}, {}, 'import { cn } from "@/lib/utils";\nimport { EffectCanvas } from "@/lib/effects";\nimport { Glow } from "@/components/ui/effects/glow";\n');
    expect(() => buildRegistry(root)).toThrow(/glow-hero: imports effects, glow without listing them in registryDependencies/);
    editJson(join(root, "recipes/glow-hero/registry-item.json"), (j) => (j.registryDependencies = ["utils", "glow"]));
    // glow installs the runtime with it.
    expect(buildRegistry(root).index.recipes!.find((r) => r.name === "glow-hero")!.registryDependencies).toEqual(["utils", "glow"]);
  });

  it("checks an effect's story imports too", () => {
    const root = effectsSystem();
    writeFileSync(join(root, "effects/glow/glow.stories.tsx"), 'import { Table } from "@/components/ui/table";\nexport default {};\n');
    expect(() => buildRegistry(root)).toThrow(/glow: imports table without listing it/);
  });

  it.each([
    ["a component", "table", /effects\/table: the component table has the same name/],
    ["a template", "record-list", /effects\/record-list: the template record-list has the same name/],
  ])("refuses an effect named like %s", (_, name, message) => {
    const root = effectsSystem();
    effect(root, name);
    expect(() => buildRegistry(root)).toThrow(message);
  });

  it("refuses a recipe named like an effect", () => {
    const root = effectsSystem();
    recipe(root, "glow");
    expect(() => buildRegistry(root)).toThrow(/recipes\/glow: the effect effects\/glow has the same name/);
  });
});

describe("pottery add <effect | recipe>", () => {
  function project() {
    const systemDir = effectsSystem();
    buildRegistry(systemDir);
    return resolveConfig(temp("pottery-product-"), { system: { source: systemDir } });
  }

  it("installs an effect to <components.dir>/effects with the runtime in src/lib/effects, and locks it as an effect", () => {
    const config = project();
    const result = installComponents(config, ["soft-light"]);
    expect(result.installed.find((i) => i.name === "soft-light")).toEqual({ name: "soft-light", kind: "effect", files: ["src/components/ui/effects/soft-light.ts", "src/components/ui/effects/soft-light.stories.tsx"] });
    expect(result.installed.map((i) => i.name).sort()).toEqual(["effects", "glow", "soft-light", "utils"]);
    expect(existsSync(join(config.root, "src/lib/effects/index.ts"))).toBe(true);
    expect(existsSync(join(config.root, "src/components/ui/effects/glow.ts"))).toBe(true);

    const lock = readLock(config.root)!;
    expect(lock.components["soft-light"]).toMatchObject({ version: "1.0.0", implementation: "base-ui", maturity: "experimental", kind: "effect" });
    expect(lock.components.effects.kind).toBeUndefined();
    // Installed effects are design-system code, as components are.
    expect(installedFiles(lock).has("src/components/ui/effects/soft-light.ts")).toBe(true);
  });

  it("heads each effect and recipe file with where it came from, and locks the hash the line names", () => {
    const config = project();
    installComponents(config, ["glow", "scroll-progress"]);
    const lock = readLock(config.root)!;
    expect(lock.components["scroll-progress"]).toMatchObject({ kind: "recipe", files: { "src/components/ui/recipes/scroll-progress.tsx": expect.any(String) } });
    for (const name of ["glow", "scroll-progress"]) {
      for (const [rel, hash] of Object.entries(lock.components[name].files)) {
        const text = readFileSync(join(config.root, rel), "utf8");
        expect(readProvenance(text)).toEqual({ name, version: "1.0.0", implementation: "base-ui", hash: hash.slice(0, 12) });
        expect(sha256(stripProvenance(text))).toBe(hash);
      }
    }
    expect(readFileSync(join(config.root, "src/lib/effects/index.ts"), "utf8")).not.toContain("// pottery:");
    expect(componentStatus(config.root, readLock(config.root)!).every((s) => !s.modified.length && !s.missing.length)).toBe(true);
    expect(installComponents(config, ["glow"]).skipped).toEqual([]);
  });

  it("names effects and recipes when the name is unknown", () => {
    expect(() => installComponents(project(), ["sparkles"])).toThrow(/effects: glow, soft-light; recipes: scroll-progress/);
  });
});
