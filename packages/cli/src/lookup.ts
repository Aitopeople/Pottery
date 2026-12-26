import type { FindResult, PotteryInfo } from "@ptry/core";
import { t } from "./messages.js";

/** Terminal columns: Hangul and other wide characters take two. */
const width = (text: string) => [...text].reduce((n, ch) => n + (/[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(ch) ? 2 : 1), 0);
const pad = (text: string, columns: number) => text + " ".repeat(Math.max(0, columns - width(text)));
const row = (label: string, value: string) => `${pad(label, 16)} ${value}`;

const isFlat = (value: unknown): boolean =>
  Array.isArray(value) ? value.every((v) => v === null || typeof v !== "object") : Object.values(value as object).every((v) => v === null || typeof v !== "object" || (Array.isArray(v) && isFlat(v)));

/**
 * JSON indented like `JSON.stringify(_, null, 2)`, except that an object or array holding only plain
 * values (a component entry, a list of names) stays on one line. Same data, about 40% fewer bytes for
 * an agent to read, and still one record per line for people and diffs.
 */
export function formatJson(value: unknown, indent = ""): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (isFlat(value)) return JSON.stringify(value);
  const inner = `${indent}  `;
  if (Array.isArray(value)) return `[\n${value.map((v) => inner + formatJson(v, inner)).join(",\n")}\n${indent}]`;
  const entries = Object.entries(value).filter(([, v]) => v !== undefined);
  return `{\n${entries.map(([k, v]) => `${inner}${JSON.stringify(k)}: ${formatJson(v, inner)}`).join(",\n")}\n${indent}}`;
}

/** `pottery info` for people. Agents read `--json`. */
export function formatInfo(info: PotteryInfo): string {
  const m = t().info;
  const lines: string[] = [`Pottery ${info.pottery}`, ""];
  const { project, config, system, components, tokens, rules } = info;

  const pm = project.packageManager ? ` (${project.packageManager.name}${project.packageManager.version ? ` ${project.packageManager.version}` : ""})` : "";
  lines.push(row(m.project, `${project.root}${pm}${config ? "" : ` ${m.insideSystem}`}`));
  lines.push(row(m.packages, Object.entries(project.packages).map(([name, version]) => `${name} ${version ?? "—"}`).join(" · ")));
  if (config) {
    const alias = project.pathAlias ? Object.entries(project.pathAlias).map(([pattern, targets]) => ` (tsconfig ${pattern} → ${targets.join(", ")})`).join("") : "";
    lines.push(row(m.components, `${config.components.dir}, ${m.importedAs(config.components.alias)}${alias}`));
    lines.push(row(m.styles, [config.globalCss, ...(config.previewSetup ? [m.previewSetup(config.previewSetup)] : [])].join(" · ")));
    lines.push(row(m.driftScans, config.drift.include.join(", ")));
    if (config.locales) lines.push(row(m.sampleLocales, config.locales.join(", ")));
  }
  const source = system.source ?? system.package ?? system.dir;
  lines.push(row(m.system, `${source} · ${system.name} ${system.version} · ${system.implementation}`));

  if (config) {
    lines.push(row(m.installed, m.installedSummary(components.installed.length, components.available.length)));
    const modified = components.installed.filter((c) => c.modified?.length).map((c) => c.name);
    const missing = components.installed.filter((c) => c.missing?.length).map((c) => c.name);
    if (modified.length) lines.push(row("", m.modified(modified.join(", "))));
    if (missing.length) lines.push(row("", m.missing(missing.join(", "))));
  } else lines.push(row(m.components, String(components.available.length)));
  if (info.templates.available.length) {
    lines.push(row(m.templates, m.templatesSummary(info.templates.available.map((tpl) => tpl.name).join(", "), info.templates.installed.length)));
    const modified = info.templates.installed.filter((c) => c.modified?.length).map((c) => c.name);
    if (modified.length) lines.push(row("", m.modified(modified.join(", "))));
  }
  // Effects as "grain (pointwise T1)", recipes as "scroll-progress (marketing, light)".
  const groups = [
    { label: m.effects, installed: info.effects.installed, names: info.effects.available.map((e) => `${e.name} (${e.kind} ${e.tier})`) },
    { label: m.recipes, installed: info.recipes.installed, names: info.recipes.available.map((r) => `${r.name} (${r.surface}, ${r.weight})`) },
  ];
  for (const group of groups) {
    if (!group.names.length) continue;
    lines.push(row(group.label, m.catalogSummary(group.names.join(", "), group.installed.length)));
    const modified = group.installed.filter((c) => c.modified?.length).map((c) => c.name);
    if (modified.length) lines.push(row("", m.modified(modified.join(", "))));
  }

  lines.push(row(m.tokens, tokens.namespaces.map((n) => `${n.namespace} ${n.names.length}`).join(" · ")));
  lines.push(row(m.deprecated, tokens.deprecated.length ? tokens.deprecated.map((d) => (d.replacement ? `${d.path} → ${d.replacement}` : d.path)).join(", ") : m.none));

  const bySeverity = new Map<string, string[]>();
  for (const r of rules.tokenRequired) bySeverity.set(r.severity, [...(bySeverity.get(r.severity) ?? []), r.category]);
  lines.push(row(m.drift, [...bySeverity].map(([severity, categories]) => `${categories.join(", ")}: ${severity}`).join(" · ")));
  if (rules.overrides) lines.push(row("", m.changedRules(rules.overrides.map((o) => `${o.rule} ${o.from} → ${o.to} (${o.reason})`).join(", "))));
  if (rules.rawHtml.length && rules.severity["raw-html"] !== "off") lines.push(row(m.rawHtml, m.rawHtmlHint(rules.rawHtml.map((e) => `<${e}>`).join(" "))));
  lines.push(row(m.verify, rules.verify.join(" && ")));
  lines.push("", m.footer);
  return lines.join("\n");
}

/** `pottery find` for people. */
export function formatFind(result: FindResult): string {
  const m = t().find;
  if (!result.hits.length) return m.noHits;
  const lines: string[] = [];
  if (result.ambiguous) {
    const ids = result.alternatives.join(", ");
    const message =
      result.value === undefined ? m.ambiguous(ids) : result.hits[0].match === "exact" ? m.ambiguousValue(ids, result.value) : m.ambiguousNearest(ids, result.value);
    lines.push(message, "");
  }
  const idWidth = Math.max(...result.hits.map((h) => h.id.length));
  result.hits.forEach((hit, i) => {
    const notes: string[] = [];
    if (hit.kind === "component") {
      if (hit.role) notes.push(hit.role.when);
      if (hit.installed !== undefined) notes.push(hit.installed ? m.installed : m.notInstalled(hit.id));
      if (hit.maturity) notes.push(hit.maturity);
    } else if (hit.kind === "template") {
      // `write` already is the add command, so only say when it is installed.
      if (hit.question) notes.push(hit.question);
      if (hit.installed) notes.push(m.installed);
      if (hit.maturity) notes.push(hit.maturity);
    } else if (hit.kind === "effect" || hit.kind === "recipe") {
      if (hit.effect) {
        notes.push(`${hit.effect.kind} ${hit.effect.tier}`);
        if (hit.effect.mood.length) notes.push(`${m.mood} ${hit.effect.mood.join(", ")}`);
        const bindable = Object.entries(hit.effect.bindable).map(([prop, bindings]) => `${prop} (${bindings.join(", ")})`);
        if (bindable.length) notes.push(`${m.bindable} ${bindable.join(", ")}`);
      }
      if (hit.recipe) {
        notes.push(m.surface(hit.recipe.surface), m.weight(hit.recipe.weight));
        if (hit.recipe.loops) notes.push(m.loops);
      }
      if (hit.installed !== undefined) notes.push(hit.installed ? m.installed : m.notInstalled(hit.id));
      if (hit.maturity) notes.push(hit.maturity);
    } else if (hit.kind === "chunk") {
      if (hit.also) notes.push(`${m.call} ${hit.also.join("; ")}`);
    } else {
      if (hit.match === "exact") notes.push(m.exact);
      if (hit.match === "nearest" && hit.distance) notes.push(m.nearest(hit.distance));
      if (hit.mode) notes.push(hit.mode === "dark" ? m.darkOnly : m.lightOnly);
      notes.push(hit.dark ? `${hit.value} / ${hit.dark}` : (hit.value ?? ""));
    }
    if (hit.deprecated) notes.push(m.deprecated(hit.replacement));
    const also = hit.also?.length && hit.kind === "token" ? `  (${m.also} ${hit.also.join(", ")})` : "";
    const n = `${i + 1}.`.padEnd(3);
    lines.push(`${n} ${hit.kind.padEnd(9)} ${hit.id.padEnd(idWidth)}  ${hit.write}${also}`);
    const detail = [hit.description, ...notes.filter(Boolean), `${m.score} ${hit.score}`].filter(Boolean).join(" · ");
    lines.push(`${" ".repeat(14)}${detail}`);
  });
  return lines.join("\n");
}
