import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { planTree, type LayerNode } from "@/lib/effects";
import { loadCatalog, pascal, SKILL_DIR } from "./effects-catalog";

/**
 * What the `pottery-immersive` skill writes by hand about the catalog has to be what the catalog is
 * (its generated catalog is checked in effects-catalog.test.ts):
 *
 * - `references/looks.md`: every block it names is a catalog effect, every prop it sets is one the effect has,
 *   and the tier, passes and cost it states are what the compiler plans for that stack. A look that needs a
 *   block the catalog lacks is listed apart, and moves up once the block exists.
 * - SKILL.md: the layers in its example are catalog effects with props they have.
 */

const read = (file: string) => readFileSync(join(SKILL_DIR, file), "utf8").replace(/\r\n/g, "\n");
const catalog = await loadCatalog();
const byName = new Map(catalog.effects.map((e) => [e.def.name, e.def]));
const recipeNames = new Set(catalog.recipes.map((r) => r.name));

// --- The look table -------------------------------------------------------------------------------

const COMMON = new Set(["id", "blend", "opacity", "visible", "mask", "maskMode"]);

interface LookLayer {
  name: string;
  props: Record<string, unknown>;
}
interface Look {
  look: string;
  layers: LookLayer[];
  cells: string[];
}

/** Rows of the first table under a `## <heading>`, as cells. */
function table(markdown: string, heading: string): string[][] {
  const section = markdown.split(/^## /m).find((s) => s.startsWith(`${heading}\n`));
  if (!section) throw new Error(`no "## ${heading}" section`);
  return section
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .slice(2)
    .map((l) => l.replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim()));
}

/**
 * A layers cell: `` `flow-field` (`levels={2}`), `gradient-map`, `grain` ``. Each layer is an effect name in
 * backticks, then its props in one more pair when it sets any: `name={json}` or `name="text"`.
 */
function parseLayers(cell: string): LookLayer[] {
  return [...cell.matchAll(/`([a-z][a-z0-9-]*)`(?:\s*\(`([^`]*)`\))?/g)].map((m) => ({
    name: m[1],
    props: Object.fromEntries([...(m[2] ?? "").matchAll(/(\w+)=(?:\{([^}]*)\}|"([^"]*)")/g)].map((p) => [p[1], p[2] !== undefined ? JSON.parse(p[2]) : p[3]])),
  }));
}

function looks(file: string, heading: string, layersColumn: number): Look[] {
  return table(read(file), heading).map((cells) => ({ look: cells[0], layers: parseLayers(cells[layersColumn]), cells }));
}

/** The stack as the canvas would hand it to the compiler: bottom to top, common props apart from the effect's own. */
function tree(layers: LookLayer[]): LayerNode[] {
  return layers.map((layer, i) => {
    const props = Object.fromEntries(Object.entries(layer.props).filter(([k]) => !COMMON.has(k)));
    const c = layer.props;
    return {
      id: typeof c.id === "string" ? c.id : `l${i}`,
      effect: byName.get(layer.name)!,
      props,
      common: { blend: (c.blend as LayerNode["common"]["blend"]) ?? "normal", opacity: (c.opacity as number) ?? 1, visible: c.visible !== false, mask: c.mask as string | undefined },
    };
  });
}

function expectKnown(layers: LookLayer[], where: string) {
  for (const layer of layers) {
    const def = byName.get(layer.name);
    expect(def, `${where}: \`${layer.name}\` is not a catalog effect`).toBeDefined();
    for (const prop of Object.keys(layer.props)) {
      if (!COMMON.has(prop)) expect(Object.keys(def!.props), `${where}: \`${layer.name}\` has no prop \`${prop}\``).toContain(prop);
    }
  }
}

describe("the look table", () => {
  const made = looks("references/looks.md", "Looks", 1);
  const missing = looks("references/looks.md", "Looks the catalog does not make yet", 2);

  it("has looks to check", () => {
    expect(made.length).toBeGreaterThan(10);
    for (const row of [...made, ...missing]) expect(row.layers.length, row.look).toBeGreaterThan(0);
  });

  it.each(made.map((row) => [row.look, row] as const))("%s: names catalog effects and states what the compiler plans", (_, row) => {
    expectKnown(row.layers, row.look);
    const plan = planTree(tree(row.layers), { coarse: false, floatTargets: true });
    // A layer counts as its tier, or as the lower one a budgetWhen entry names for its configuration.
    const budgetTier = (l: LookLayer) => {
      const def = byName.get(l.name)!;
      const value = (prop: string) => l.props[prop] ?? (def.props[prop] as { default?: unknown }).default;
      return def.budgetWhen?.find((b) => Object.entries(b.props).every(([prop, v]) => value(prop) === v))?.as ?? def.tier;
    };
    const t2 = row.layers.filter((l) => budgetTier(l) === "T2" && l.props.visible !== false).length;
    const [, , tier, passes, cost, budget] = row.cells;
    expect({ tier, passes, cost }).toEqual({ tier: plan.tier, passes: String(plan.passes.length), cost: String(plan.cost) });
    // README, Budgets: 3 passes per canvas, one T2 layer per viewport. A row over either says so.
    const over = [...(plan.passes.length > 3 ? ["passes"] : []), ...(t2 > 1 ? ["T2"] : [])];
    if (over.length) for (const word of over) expect(budget, `${row.look} is over the ${word} budget and must say so`).toContain(word);
    else expect(budget, `${row.look} is within budget`).toBe("ok");
  });

  it.each(missing.map((row) => [row.look, row] as const))("%s: its closest stack is in the catalog, and what it lacks is not", (_, row) => {
    expectKnown(row.layers, row.look);
    planTree(tree(row.layers), { coarse: false, floatTargets: true });
    // The "missing" cell names what the look needs and the catalog lacks; once an effect of that name exists, the row moves up.
    for (const m of row.cells[1].matchAll(/`([a-z][a-z0-9-]*)`/g)) expect(byName.has(m[1]) || recipeNames.has(m[1]), `\`${m[1]}\` is in the catalog now: move "${row.look}" to the Looks table`).toBe(false);
  });

  it("has the same rows in Korean", () => {
    const names = (rows: Look[]) => rows.map((r) => r.layers.map((l) => `${l.name}${JSON.stringify(l.props)}`).join(" > "));
    const numbers = (rows: Look[]) => rows.map((r) => r.cells.slice(2, 5).join(" "));
    const ko = looks("references/looks.ko.md", "룩", 1);
    expect(names(ko)).toEqual(names(made));
    expect(numbers(ko)).toEqual(numbers(made));
    expect(names(looks("references/looks.ko.md", "카탈로그로 아직 만들지 못하는 룩", 2))).toEqual(names(missing));
  });
});

// --- The skill's own text -------------------------------------------------------------------------

/** Components in the skill's examples that are not effects: the runtime's and the scroll scene's. */
const NOT_LAYERS = new Set(["EffectCanvas", "ScrollScene", "SceneStage", "SceneLayer", "SceneSteps", "SceneStep"]);

describe.each(["SKILL.md", "SKILL.ko.md"])("%s", (file) => {
  const text = read(file);

  it("uses only catalog layers, with props they have, in its examples", () => {
    const byComponent = new Map([...byName.values()].map((def) => [pascal(def.name), def]));
    const tags = [...text.matchAll(/<([A-Z]\w*)((?:\s+\w+=(?:"[^"]*"|\{(?:[^{}]|\{[^{}]*\})*\}))*)\s*\/?>/g)];
    expect(tags.length).toBeGreaterThan(2);
    for (const [, tag, attrs] of tags) {
      if (NOT_LAYERS.has(tag)) continue;
      const def = byComponent.get(tag);
      expect(def, `<${tag}> is not a catalog effect`).toBeDefined();
      for (const [, prop] of attrs.matchAll(/\s(\w+)=/g)) if (!COMMON.has(prop)) expect(Object.keys(def!.props), `<${tag}> has no prop ${prop}`).toContain(prop);
    }
  });

  it("names effects and recipes that exist where it marks them as such", () => {
    // `name` effect / `name` recipe, and the Korean `name` 효과 / `name` 레시피.
    for (const m of text.matchAll(/`([a-z][a-z0-9-]*)` (effect\b|recipe\b|효과|레시피)/g)) {
      const known = m[2] === "effect" || m[2] === "효과" ? byName.has(m[1]) : recipeNames.has(m[1]);
      expect(known, `\`${m[1]}\` is not a catalog ${m[2]}`).toBe(true);
    }
  });

  it("links the references that ship with it", () => {
    for (const ref of ["references/catalog.md", "references/looks.md"]) expect(read("SKILL.md")).toContain(`(${ref})`);
  });
});
