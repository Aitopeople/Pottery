import {
  readContract, registryGuide, componentStatus, dependencyRoles, exportedNames, extractPropsSchema, generateTokens, getLocale,
  localized, parseSpecRules, readProjectTokens, readRegistryIndex, readRegistryItem, SPEC_SECTIONS,
  specSections, type PotteryContext,
} from "@ptry/core";
import { t } from "./messages.js";

const headings = {
  en: { ...SPEC_SECTIONS.en, decisions: "Caller decisions", examples: "Examples", motion: "Motion", narrow: "Narrow screens" },
  ko: { ...SPEC_SECTIONS.ko, decisions: "사용자가 정하는 내용", examples: "예시", motion: "모션", narrow: "좁은 화면" },
};
type Section = keyof typeof headings.en;

/** Use only authored sections. Examples, including values used in stories, never supply decisions. */
export function componentSpec(systemDir: string, name: string, kind: "effect" | "recipe" | "component" = "component") {
  const { locale, source } = registryGuide(systemDir, name, kind, getLocale());
  if (source === undefined) return null;
  const role = source.split(/^## +/m, 1)[0].replace(/^# +.*$/m, "").trim();
  const sections = specSections(source.replace(/```pottery-rules\s*\n[\s\S]*?```/g, ""));
  const content: Partial<Record<Section, string>> = {};
  for (const key of Object.keys(headings[locale]) as Section[]) {
    const title = headings[locale][key];
    const body = sections.get(title)?.trim();
    if (body) content[key] = body;
    sections.delete(title);
  }
  return { locale, role: role || null, ...content, rules: parseSpecRules(source),
    ...(sections.size ? { other: Object.fromEntries(sections) } : {}) };
}

function lookupItem({ registryDir, implementation }: PotteryContext, name: string) {
  const index = readRegistryIndex(registryDir);
  const match = [...index.items, ...index.effects ?? [], ...index.recipes ?? []]
    .find(entry => entry.name === name);
  if (!match || !Object.hasOwn(match.implementations, implementation)) throw Error(t().info.unknownItem(name));
  const item = readRegistryItem(registryDir, index.version, implementation, match.name);
  return { index, match, item };
}

/** Inspect the public surface without token generation, stories or verification payloads. */
export function itemApi(context: PotteryContext, name: string) {
  const { item, index, match } = lookupItem(context, name);
  const meta = item.meta.pottery;
  const parts = "uiModules" in match ? Object.entries(match.uiModules ?? {}) : [];
  const files = item.files.filter(f => f.type !== "registry:example" && /\.[jt]sx?$/.test(f.path));
  const props = Object.fromEntries(meta.exports.map(symbol => [symbol, files.flatMap(f =>
    extractPropsSchema(f.content, symbol, { declarations: true }).map(prop => prop.declaration ?? prop.name))]));
  return { schema: 1, name, version: index.version,
    description: localized(item.description, meta.i18n, "description") ?? item.description,
    ...(meta.roles?.length && { roles: meta.roles.map(role => {
      const part = parts.find(([, names]) => names.includes(role.export));
      return { export: role.export, when: role.when[getLocale()], ...(part && { from: context.alias + "/" + part[0] }) };
    }) }),
    ...(meta.features && { features: meta.features, installedFeatures: context.lock?.components[name]?.features ?? [] }),
    exports: meta.exports, props, capabilities: readContract(meta.contract)?.capabilities };
}

/** One registry contract, plus the project's ownership and effective token values. */
export function itemInfo(context: PotteryContext, name: string, options: { brief?: boolean; values?: boolean; spec?: boolean } = {}) {
  const { lock, implementation } = context;
  const { index, match, item } = lookupItem(context, name);
  const meta = item.meta.pottery;
  const contract = readContract(meta.contract);
  const topics = options.spec && index.discovery?.topics.filter(topic =>
    topic.links.some(id => contract?.capabilities.some(c => c.id === id)));
  const entry = lock && Object.hasOwn(lock.components, name) ? lock.components[name] : undefined;
  const status = lock && entry && componentStatus(context.root, { ...lock, components: { [name]: entry } })[0];
  const files = item.files.filter(f => f.type !== "registry:example" && /\.[jt]sx?$/.test(f.path));
  const props = Object.fromEntries(meta.exports.map(symbol =>
    [symbol, files.flatMap(file => extractPropsSchema(file.content, symbol, { declarations: options.spec }))]));
  const stories = item.files.filter(f => f.type === "registry:example" && /\.[cm]?[jt]sx?$/.test(f.path)).flatMap(f => exportedNames(f.content));
  const tokens = !meta.tokens.length ? [] : generateTokens(readProjectTokens(context.systemDir, context.config)).semantic
    .filter(token => meta.tokens.some(key => {
      const prefix = key.replace(/\.\*$/, "");
      return token.path === prefix || token.path.startsWith(prefix + ".");
    }))
    .map(({ path, cssVar, ref, editor, light, dark, overridden }) => options.brief ? path : {
      path, cssVar, ref, editor, overridden, ...(options.values ? { light, dark } : {}),
    });
  return {
    schema: 1, name, version: index.version, implementation,
    description: localized(item.description, meta.i18n, "description") ?? item.description,
    installed: status ? { version: status.entry.version, modified: status.modified, missing: status.missing,
      examples: status.entry.examples } : null,
    maturity: meta.maturity, designReview: meta.reviews?.design ?? null,
    ...(meta.features && { features: meta.features, installedFeatures: entry?.features ?? [] }),
    exports: meta.exports, registryProps: props, tokens, stories, dependencies: dependencyRoles(item),
    ...(contract ? { contract: options.brief && !options.spec ? {
      version: contract.version, capabilities: contract.capabilities,
      verificationCount: contract.verificationCases.length, exampleCount: contract.examples.length,
    } : contract } : {}),
    composition: meta.composition,
    ...(topics && topics.length && { guidance: topics.map(topic => ({
      kind: topic.kind, title: topic.title[getLocale()], text: topic.text[getLocale()], links: topic.links,
    })) }),
    ...(options.spec && meta.roles && { roles: meta.roles.map(role => ({
      export: role.export, phrases: role[getLocale()], when: role.when[getLocale()],
    })) }),
    ...(options.spec && { spec: componentSpec(context.systemDir, name, "kind" in match ? match.kind : "component"), classNameAccepts: meta.classNameAccepts }),
    preview: "pottery add " + name + " --dry-run",
  };
}

export function describeFeatures(info: Pick<ReturnType<typeof itemApi>, "features" | "installedFeatures" | "name">) {
  return Object.entries(info.features ?? {}).map(([id, feature]) => {
    const action = info.installedFeatures?.includes(id) ? (getLocale() === "ko" ? "설치됨" : "Installed") : `pottery add ${info.name} --with ${id}`;
    return `${id} · ${feature.files[0]} · ${feature.api.join(", ")} · ${feature.inputs?.join(", ") || "—"} · ${action}`;
  });
}

export function describeItem(info: ReturnType<typeof itemInfo>) {
  const spec = info.spec;
  const names = headings[getLocale()];
  return [
    info.name + " · " + info.version + " · " + info.maturity, info.description,
    ...Object.entries(info.registryProps).map(([name, props]) => name + "(" + props.map(prop => prop.declaration ?? prop.name).join(", ") + ")"),
    ...describeFeatures(info),
    ...(info.contract?.capabilities.map(c => c.mode + " · " + c.summary) ?? []),
    ...(spec === null ? [t().info.missingSpec] : []),
    ...(spec?.role ? [spec.role] : []),
    ...(info.guidance?.map(topic => topic.title + " · " + topic.text + " (" + topic.links.join(", ") + ")") ?? []),
    ...(info.roles?.map(role => role.export + " · " + role.when) ?? []),
    ...(Object.keys(names) as Section[]).flatMap(key => spec?.[key] ? [names[key], spec[key]] : []),
    ...Object.entries(spec?.other ?? {}).flat(),
    ...info.tokens.map(token => typeof token === "string" ? token :
      [token.path, token.editor?.kind, token.editor?.reason, token.light, token.dark].filter(Boolean).join(" · ")),
    info.preview,
  ].join("\n");
}
