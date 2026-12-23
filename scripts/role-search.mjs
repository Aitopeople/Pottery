import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const locales = ["ko", "en"];
const key = text => text.normalize("NFC").toLowerCase().replace(/[\s_-]+/g, "");

export function evaluateSearch(cases, catalog, find) {
  const aliases = new Set();
  const names = new Set();
  for (const component of catalog.components) {
    names.add(component.name);
    for (const name of [component.name, component.title, ...component.exports]) {
      if (name) aliases.add(key(name));
    }
    for (const role of component.roles ?? []) {
      for (const locale of locales) for (const phrase of role[locale]) aliases.add(key(phrase));
    }
  }
  const ids = new Set();
  const seen = new Set();
  const summary = {};
  const rows = [];
  if (!cases.length) throw new Error("Empty role search sample");
  for (const { id, expected, ...queries } of cases) {
    if (!id || ids.has(id)) throw new Error(`Missing or duplicate case id: ${id}`);
    ids.add(id);
    if (!Array.isArray(expected) || expected.length !== new Set(expected).size || expected.some(name => !names.has(name))) {
      throw new Error(`Invalid expected components: ${id}`);
    }
    for (const locale of locales) {
      const query = queries[locale];
      if (typeof query !== "string" || !key(query) || seen.has(key(query)) || aliases.has(key(query))) {
        throw new Error(`Missing, repeated or literal query: ${locale}/${id}`);
      }
      seen.add(key(query));
    }
  }
  for (const locale of locales) {
    const counts = {
      single: 0, top1: 0, top3: 0, missing: 0, confidentWrong: 0,
      ambiguous: 0, resolvedAmbiguity: 0, outside: 0, rejected: 0,
    };
    summary[locale] = counts;
    for (const item of cases) {
      const { id, expected } = item;
      const query = item[locale];
      const { hits, ambiguous, alternatives } = find(catalog, query, { kind: "component", locale, limit: 3 });
      const top = hits.map(hit => hit.id);
      const decisive = top.length > 0 && !ambiguous;
      let passed;
      if (expected.length === 1) {
        counts.single++;
        passed = top[0] === expected[0];
        if (passed) counts.top1++;
        if (top.includes(expected[0])) counts.top3++;
        if (!top.length) counts.missing++;
      } else if (expected.length > 1) {
        counts.ambiguous++;
        passed = ambiguous && expected.filter(name => alternatives.includes(name)).length >= 2;
        if (passed) counts.resolvedAmbiguity++;
      } else {
        counts.outside++;
        passed = top.length === 0;
        if (passed) counts.rejected++;
      }
      const confidentWrong = !passed && decisive;
      if (confidentWrong) counts.confidentWrong++;
      rows.push({ id, locale, expected, top, ambiguous, alternatives, passed, confidentWrong });
    }
  }
  return { summary, rows };
}

if (import.meta.main) {
  const { find, loadCatalog, loadContext } = await import("../packages/core/dist/index.js");
  const context = await loadContext(resolve(import.meta.dirname, "../design-system"));
  if (!context) throw new Error("Pottery design system not found");
  const cases = JSON.parse(readFileSync(new URL("./role-search-cases.json", import.meta.url), "utf8"));
  const report = evaluateSearch(cases, loadCatalog(context), find);
  console.log(JSON.stringify(report, null, 2));
}
