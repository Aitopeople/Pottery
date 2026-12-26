import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadCatalog, renderCatalog, SKILL_DIR } from "./effects-catalog";

/**
 * The catalog the `pottery-immersive` skill ships (`references/catalog.md` and `catalog.ko.md`) is generated
 * from the effects' `defineEffect` and the items' `registry-item.json`. A file that differs from what the
 * current effects and recipes render fails here; `node design-system/scripts/effects-catalog.mjs` (which runs
 * this file with POTTERY_WRITE_CATALOG=1) writes them.
 */

const catalog = await loadCatalog();

describe("the skill's catalog", () => {
  it.each([
    ["en", "references/catalog.md"],
    ["ko", "references/catalog.ko.md"],
  ] as const)("%s: %s is generated from the current effects and recipes", (lang, file) => {
    const rendered = renderCatalog(lang, catalog);
    if (process.env.POTTERY_WRITE_CATALOG) writeFileSync(join(SKILL_DIR, file), rendered);
    const onDisk = readFileSync(join(SKILL_DIR, file), "utf8").replace(/\r\n/g, "\n");
    expect(onDisk === rendered, `${file} is out of date: run node design-system/scripts/effects-catalog.mjs`).toBe(true);
  });

  it("lists every effect and recipe once, with what its schema declares", () => {
    const text = renderCatalog("en", catalog);
    for (const name of [...catalog.effects.map((e) => e.def.name), ...catalog.recipes.map((r) => r.name)]) expect(text.split(`| \`${name}\` |`).length - 1, name).toBe(1);
    for (const { def, item } of catalog.effects) {
      const row = text.split("\n").find((l) => l.startsWith(`| \`${def.name}\` | ${def.kind} | ${def.tier}`));
      expect(row, def.name).toBeDefined();
      const cells = row!.split("|").map((c) => c.trim());
      expect(cells[4]).toBe(String(item.meta.effect.passes));
      // The light-theme treatment and the lower budget tiers, as the effect and its item both declare them.
      expect(cells[5]).toBe(def.themes?.light ? `\`${def.themes.light}\`` : "—");
      expect(item.meta.effect.themes?.light).toBe(def.themes?.light);
      expect(item.meta.effect.budgetWhen ?? []).toEqual((def.budgetWhen ?? []).map((b) => ({ props: { ...b.props }, as: b.as })));
      for (const b of def.budgetWhen ?? []) expect(cells[3]).toContain(`${b.as} with`);
      for (const prop of Object.keys(def.props)) expect(text.split(`#### \`${def.name}\``)[1].split("####")[0], `${def.name}.${prop}`).toContain(`- \`${prop}\`:`);
    }
  });

  it("explains conditional controls and names all the clock inputs in both languages", () => {
    const en = renderCatalog("en", catalog);
    const ko = renderCatalog("ko", catalog);
    expect(en).toContain("shown when `mode` = `directional`");
    expect(ko).toContain("`mode` = `directional`일 때 표시");
    expect(en).toContain("Set all of `speed`, `twinkle` to 0");
    expect(ko).toContain("`speed`, `twinkle` 값을 모두 0으로");
  });

  it("says the same things in Korean", () => {
    const [en, ko] = (["en", "ko"] as const).map((lang) => renderCatalog(lang, catalog));
    const shape = (text: string) => text.split("\n").map((l) => (l.startsWith("#### ") || l.startsWith("- `") ? l.split(":")[0] : l.startsWith("| `") ? l.split("|")[1] : "")).filter(Boolean);
    expect(shape(ko)).toEqual(shape(en));
  });
});
