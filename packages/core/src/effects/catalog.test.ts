import { rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { editJson, effectsSystem } from "../../test/effects-system.js";
import { NO_TOKENS, removeTemp } from "../../test/template-system.js";
import { loadCatalog, type PotteryContext } from "../find/catalog.js";
import { find } from "../find/search.js";
import { buildRegistry } from "../registry/build.js";

afterEach(removeTemp);

describe("find and the catalog with effects and recipes", () => {
  const context = (root: string): PotteryContext => ({ root, systemDir: root, inSystem: true, registryDir: join(root, "registry"), alias: "@/components/ui", implementation: "base-ui" });

  it("finds an effect by name, mood or Korean description, with what an agent needs to pick it", () => {
    const root = effectsSystem();
    buildRegistry(root);
    const catalog = loadCatalog(context(root), NO_TOKENS);
    const hit = find(catalog, "glow", { kind: "effect", locale: "en" }).hits[0];
    expect(hit).toEqual({
      kind: "effect",
      id: "glow",
      write: 'import { Glow } from "@/components/ui/effects/glow"',
      description: "A glow over the page",
      score: expect.any(Number),
      maturity: "experimental",
      effect: { kind: "generator", tier: "T1", mood: ["calm"], bindable: { amount: ["scroll"] } },
    });
    expect(find(catalog, "calm shader", { locale: "en" }).hits[0].id).toBe("glow");
    expect(find(catalog, "페이지 위의 glow", { locale: "ko" }).hits[0]).toMatchObject({ id: "glow", description: "페이지 위의 glow" });
    expect(find(catalog, "scroll progress", { kind: "recipe", locale: "en" }).hits[0]).toMatchObject({
      kind: "recipe",
      write: 'import { ScrollProgress } from "@/components/ui/recipes/scroll-progress"',
      recipe: { surface: "marketing", weight: "light", loops: false },
    });
  });

  it("reads effects and recipes from the sources when the index was built before them", () => {
    const root = effectsSystem();
    buildRegistry(root);
    editJson(join(root, "registry", "index.json"), (j) => {
      delete j.effects;
      delete j.recipes;
    });
    const catalog = loadCatalog(context(root), NO_TOKENS);
    expect(catalog.effects!.map((e) => [e.name, e.exports, e.effect.kind])).toEqual([
      ["glow", ["glow", "Glow"], "generator"],
      ["soft-light", ["softLight", "SoftLight"], "pointwise"],
    ]);
    expect(catalog.recipes!.map((r) => r.name)).toEqual(["scroll-progress"]);
    rmSync(join(root, "registry"), { recursive: true });
    expect(loadCatalog(context(root), NO_TOKENS).effects!.map((e) => e.name)).toEqual(["glow", "soft-light"]);
  });
});
