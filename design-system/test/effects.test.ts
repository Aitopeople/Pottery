import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerComponent } from "@/lib/effects";

/**
 * Every catalog effect (design-system/effects/<name>) compiles on its own with the real standard chunks, and
 * its registry-item.json says what its `defineEffect` says: `find`, `info` and the skill read the item's
 * `meta.effect` without the source, so the two must not drift apart.
 */

interface EffectItem {
  name: string;
  files: { path: string; type: string }[];
  meta: {
    effect: { kind: string; tier: string; passes: number; mood?: string[]; bindable?: Record<string, string[]>; uses?: string[]; themes?: { light: string }; budgetWhen?: { props: Record<string, unknown>; as: string }[] };
  };
}

const effectsDir = resolve(import.meta.dirname, "../effects");
const sources = import.meta.glob<Record<string, unknown>>(["../effects/*/*.ts", "!../effects/*/*.test.ts"]);
const items = existsSync(effectsDir)
  ? readdirSync(effectsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(effectsDir, d.name, "registry-item.json")))
      .map((d) => JSON.parse(readFileSync(join(effectsDir, d.name, "registry-item.json"), "utf8")) as EffectItem)
  : [];
const pascal = (name: string) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
const sorted = (list: readonly string[] = []) => [...list].sort();

describe.each(items.map((item) => [item.name, item] as const))("effect %s", (name, item) => {
  const load = async () => {
    const main = item.files.find((f) => f.type === "registry:ui")!;
    const mod = await sources[`../effects/${name}/${main.path}`]();
    const Layer = mod[pascal(name)] as LayerComponent | undefined;
    if (!Layer?.effect) throw new Error(`${main.path} does not export the layer component ${pascal(name)}`);
    return Layer.effect as unknown as EffectDefinition;
  };

  it("compiles alone with the standard chunks, into the passes its item declares", async () => {
    const effect = await load();
    const plan = planTree([{ id: "a", effect, props: {}, common: { blend: "normal", opacity: 1, visible: true } }], { coarse: false, floatTargets: true });
    expect(plan.passes).toHaveLength(item.meta.effect.passes);
    expect(plan.tier).toBe(item.meta.effect.tier);
    expect(plan.warnings).toEqual([]);
  });

  it("has the metadata of its defineEffect in registry-item.json", async () => {
    const effect = await load();
    const bindable = Object.fromEntries(
      Object.entries(effect.props)
        .filter(([, spec]) => (spec as { bindable?: string[] }).bindable?.length)
        .map(([prop, spec]) => [prop, sorted((spec as { bindable: string[] }).bindable)]),
    );
    const meta = item.meta.effect;
    expect({ name: effect.name, kind: effect.kind, tier: effect.tier, mood: sorted(effect.mood), uses: sorted(effect.uses), bindable, themes: effect.themes, budgetWhen: effect.budgetWhen }).toEqual({
      name: item.name,
      kind: meta.kind,
      tier: meta.tier,
      mood: sorted(meta.mood),
      uses: sorted(meta.uses),
      bindable: Object.fromEntries(Object.entries(meta.bindable ?? {}).map(([prop, list]) => [prop, sorted(list)])),
      themes: meta.themes,
      budgetWhen: meta.budgetWhen,
    });
  });
});
