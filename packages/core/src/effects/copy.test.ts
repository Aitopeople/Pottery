import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { effectsSystem } from "../../test/effects-system.js";
import { removeTemp, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { setLocale } from "../i18n/locale.js";
import { buildRegistry } from "../registry/build.js";
import { readLock } from "../registry/lock.js";
import { readCopyProvenance, readProvenance } from "../registry/provenance.js";
import { copyEffect, renameEffect } from "./copy.js";
import { exportedNames } from "./source.js";

// The messages compared below are the English ones, whatever the system language.
beforeEach(() => setLocale("en"));
afterEach(removeTemp);

describe("pottery add effect <name> --as <new-name>", () => {
  function project() {
    const systemDir = effectsSystem();
    buildRegistry(systemDir);
    return resolveConfig(temp("pottery-product-"), { system: { source: systemDir } });
  }

  it("copies the effect under the new name, with the runtime, outside pottery.lock", () => {
    const config = project();
    const result = copyEffect(config, "glow", "soft-glow");
    expect(result.files).toEqual(["src/components/ui/effects/soft-glow.ts", "src/components/ui/effects/soft-glow.stories.tsx"]);
    expect(result.dependencies.installed.map((i) => i.name).sort()).toEqual(["effects", "utils"]);

    const code = readFileSync(join(config.root, "src/components/ui/effects/soft-glow.ts"), "utf8");
    expect(readCopyProvenance(code)).toEqual({ name: "soft-glow", from: "glow", version: "1.0.0", implementation: "base-ui" });
    expect(readProvenance(code)).toBeUndefined();
    expect(code).toContain('name: "soft-glow"');
    expect(code).toContain("export const softGlow = defineEffect({");
    expect(code).toContain("export const SoftGlow = layer(softGlow);");
    expect(code).toContain("/** <SoftGlow> glows. A glow over the page. */");
    // Prose and the shader are left as they were: the author rewrites them.
    expect(code).toContain('description: { en: "A glow over the page"');
    expect(code).toContain('// glow Glow "glow"');
    expect(exportedNames(code)).toEqual(["softGlow", "SoftGlow"]);

    const story = readFileSync(join(config.root, "src/components/ui/effects/soft-glow.stories.tsx"), "utf8");
    expect(story).toContain('import { SoftGlow } from "./soft-glow";');
    expect(story).toContain('title: "Effects/SoftGlow"');
    expect(story).toContain("<SoftGlow />");

    const lock = readLock(config.root)!;
    expect(Object.keys(lock.components).sort()).toEqual(["effects", "utils"]);
    expect(existsSync(join(config.root, "src/components/ui/effects/glow.ts"))).toBe(false);
  });

  it.each([
    ["an effect that is not in the catalog", "sparkles", "my-sparkles", /"sparkles" is not a catalog effect\. Effects: glow, soft-light/],
    ["a name that is not kebab-case", "glow", "SoftGlow", /must be kebab-case/],
    ["the same name", "glow", "glow", /--as needs a new name/],
    ["a name a registry item has", "glow", "table", /"table" is already the name of a registry item/],
  ])("refuses %s", (_, from, as, message) => {
    expect(() => copyEffect(project(), from, as)).toThrow(message);
  });

  it("leaves a file in the way, and the runtime uninstalled, unless asked to overwrite", () => {
    const config = project();
    write(join(config.root, "src/components/ui/effects/soft-glow.ts"), "// mine\n");
    expect(() => copyEffect(config, "glow", "soft-glow")).toThrow(/soft-glow\.ts already exists/);
    expect(readFileSync(join(config.root, "src/components/ui/effects/soft-glow.ts"), "utf8")).toBe("// mine\n");
    expect(readLock(config.root)).toBeUndefined();
    copyEffect(config, "glow", "soft-glow", { overwrite: true });
    expect(readFileSync(join(config.root, "src/components/ui/effects/soft-glow.ts"), "utf8")).toContain("export const SoftGlow");
  });

  it("renames identifiers in code, the name in strings and paths, the component in comments, and nothing in template literals", () => {
    const source = [
      '// The grain effect: <Grain> over grainy things. grain stays prose.',
      'import { grain as g, Grain } from "./grain";',
      'const story = { title: "effects/grain", label: "Film grain", other: "./grain.stories", grainy: "grain-ish" };',
      "const glsl = `float grain = 1.0; // Grain`;",
      "export const Grainy = Grain; const x = grain.name; const y = 'grain';",
    ].join("\n");
    expect(renameEffect(source, "grain", "film-grain").split("\n")).toEqual([
      "// The grain effect: <FilmGrain> over grainy things. grain stays prose.",
      'import { filmGrain as g, FilmGrain } from "./film-grain";',
      'const story = { title: "effects/film-grain", label: "Film grain", other: "./film-grain.stories", grainy: "grain-ish" };',
      "const glsl = `float grain = 1.0; // Grain`;",
      "export const Grainy = FilmGrain; const x = filmGrain.name; const y = 'film-grain';",
    ]);
  });
});
