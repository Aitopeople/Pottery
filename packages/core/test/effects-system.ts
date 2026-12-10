import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { RegistryItem } from "../src/registry/build.js";
import { system, write } from "./template-system.js";

/**
 * Test helpers for the effect and recipe tests in src/effects: the template fixture system with the effects
 * runtime (`effects`, a registry:lib installed to src/lib/effects), two effects (`glow`, and `soft-light`, which
 * depends on glow) and a recipe (`scroll-progress`), written to the contracts in design-system/effects and
 * design-system/recipes.
 */

const EFFECT_TS = (name: string, kind: string, camel: string, pascal: string) => `import { defineEffect, layer } from "@/lib/effects";

/** <${pascal}> glows. A ${name} over the page. */
export const ${camel} = defineEffect({
  name: "${name}",
  kind: "${kind}",
  tier: "T1",
  description: { en: "A ${name} over the page", ko: "페이지 위의 ${name}" },
  glsl: /* glsl */ \`
vec4 effect(Ctx c) { return vec4(0.0); } // ${camel} ${pascal} "${name}"
\`,
});
export const ${pascal} = layer(${camel});
`;

export function effect(root: string, name: string, item: Record<string, unknown> = {}, meta: Record<string, unknown> = {}) {
  const camel = name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  const pascal = camel[0].toUpperCase() + camel.slice(1);
  const kind = (meta.kind as string) ?? "generator";
  write(join(root, "effects", name, `${name}.ts`), EFFECT_TS(name, kind, camel, pascal));
  write(join(root, "effects", name, `${name}.stories.tsx`), `import { EffectCanvas } from "@/lib/effects";\nimport { ${pascal} } from "./${name}";\n\nexport default { title: "Effects/${pascal}", tags: ["immersive"] };\nexport const Default = { render: () => <EffectCanvas><${pascal} /></EffectCanvas> };\n`);
  write(
    join(root, "effects", name, "registry-item.json"),
    JSON.stringify({
      name,
      title: pascal,
      description: `A ${name} over the page`,
      i18n: { ko: { description: `페이지 위의 ${name}` } },
      registryDependencies: ["effects"],
      files: [
        { path: `${name}.ts`, target: `effects/${name}.ts`, type: "registry:ui" },
        { path: `${name}.stories.tsx`, target: `effects/${name}.stories.tsx`, type: "registry:example" },
      ],
      meta: { owner: "@ds", maturity: { "base-ui": "experimental" }, effect: { kind, tier: "T1", passes: 1, mood: ["calm"], bindable: { amount: ["scroll"] }, uses: [], ...meta } },
      ...item,
    }),
  );
}

export function recipe(root: string, name: string, item: Record<string, unknown> = {}, meta: Record<string, unknown> = {}, code = 'import { cn } from "@/lib/utils";\n') {
  const pascal = name.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase());
  write(join(root, "recipes", name, `${name}.tsx`), `${code}\nexport function ${pascal}() { return <div className={cn("h-1")} />; }\n`);
  write(
    join(root, "recipes", name, "registry-item.json"),
    JSON.stringify({
      name,
      title: pascal,
      description: `The ${name} recipe`,
      i18n: { ko: { description: `${name} 레시피` } },
      registryDependencies: ["utils"],
      files: [{ path: `${name}.tsx`, target: `recipes/${name}.tsx`, type: "registry:ui" }],
      meta: { owner: "@ds", maturity: { "base-ui": "experimental" }, recipe: { surface: "marketing", weight: "light", loops: false, needs: [], ...meta } },
      ...item,
    }),
  );
}

/** The fixture design system with the effects runtime (`effects`, src/lib/effects), `glow`, `soft-light` and `scroll-progress`. */
export function effectsSystem(): string {
  const root = system();
  write(
    join(root, "components", "effects", "registry-item.json"),
    JSON.stringify({
      name: "effects",
      title: "Effects",
      description: "The effects runtime",
      registryDependencies: ["utils"],
      files: [
        { path: "index.ts", target: "effects/index.ts", type: "registry:lib" },
        { path: "define.ts", target: "effects/define.ts", type: "registry:lib" },
      ],
      meta: { owner: "@ds", maturity: { "base-ui": "experimental" }, exports: ["defineEffect", "layer", "EffectCanvas"] },
    }),
  );
  write(join(root, "components", "effects", "index.ts"), 'export { defineEffect, layer, EffectCanvas } from "./define";\n');
  write(join(root, "components", "effects", "define.ts"), "export const defineEffect = (x: unknown) => x;\nexport const layer = (x: unknown) => x;\nexport const EffectCanvas = () => null;\n");
  effect(root, "glow");
  effect(root, "soft-light", { registryDependencies: ["effects", "glow"] }, { kind: "pointwise" });
  recipe(root, "scroll-progress");
  return root;
}

export const builtItem = (root: string, name: string) => JSON.parse(readFileSync(join(root, "registry", "v1.0.0", "base-ui", `${name}.json`), "utf8")) as RegistryItem;
export const editJson = (file: string, edit: (json: Record<string, any>) => void) => {
  const json = JSON.parse(readFileSync(file, "utf8"));
  edit(json);
  writeFileSync(file, JSON.stringify(json));
};
