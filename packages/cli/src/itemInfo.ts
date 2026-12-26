import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  componentStatus, dependencyRoles, exportedNames, extractPropsSchema, generateTokens, getLocale,
  localized, parseSpecRules, readProjectTokens, readRegistryIndex, readRegistryItem, SPEC_SECTIONS,
  specSections, type Locale, type PotteryContext,
} from "@ptry/core";
import { t } from "./messages.js";

const headings = {
  en: { ...SPEC_SECTIONS.en, decisions: "Caller decisions", examples: "Examples", motion: "Motion", narrow: "Narrow screens" },
  ko: { ...SPEC_SECTIONS.ko, decisions: "사용자가 정하는 내용", examples: "예시", motion: "모션", narrow: "좁은 화면" },
};
type Section = keyof typeof headings.en;

/** Use only authored sections. Examples, including values used in stories, never supply decisions. */
export function componentSpec(systemDir: string, name: string) {
  const dir = join(systemDir, "components", name);
  const locale: Locale = getLocale() === "ko" && existsSync(join(dir, "spec.ko.md")) ? "ko" : "en";
  const file = join(dir, locale === "ko" ? "spec.ko.md" : "spec.md");
  if (!existsSync(file)) return null;
  const source = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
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

/** One registry contract, plus the project's ownership and effective token values. */
export function itemInfo(context: PotteryContext, name: string, options: { brief?: boolean; values?: boolean; spec?: boolean } = {}) {
  const { registryDir, implementation, lock } = context;
  const index = readRegistryIndex(registryDir);
  const match = [...index.items, ...index.templates ?? [], ...index.effects ?? [], ...index.recipes ?? []]
    .find(entry => entry.name === name);
  if (!match || !Object.hasOwn(match.implementations, implementation)) throw Error(t().info.unknownItem(name));
  if (options.spec && "kind" in match) throw Error(t().info.specComponent);
  const item = readRegistryItem(registryDir, index.version, implementation, match.name);
  const meta = item.meta.pottery;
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
  const template = meta.template;
  const workflow = template?.workflow;
  return {
    schema: 1, name, version: index.version, implementation,
    description: localized(item.description, meta.i18n, "description") ?? item.description,
    installed: status ? { version: status.entry.version, modified: status.modified, missing: status.missing,
      examples: status.entry.examples } : null,
    maturity: meta.maturity, designReview: meta.reviews?.design ?? null,
    exports: meta.exports, registryProps: props, tokens, stories, dependencies: dependencyRoles(item),
    composition: meta.composition,
    ...(options.spec && meta.roles && { roles: meta.roles.map(role => ({
      export: role.export, phrases: role[getLocale()], when: role.when[getLocale()],
    })) }),
    ...(options.spec && { spec: componentSpec(context.systemDir, name), classNameAccepts: meta.classNameAccepts }),
    ...(template && { template: { question: template.question, notFor: template.notFor,
      sections: Object.keys(template.parts).map(part => ({ name: part, install: `pottery add ${name} --part ${part}` })),
      context: template.context, workflow: workflow && { ...workflow[getLocale()], stories: workflow.stories } } }),
    ...(!template && { preview: "pottery add " + name + " --dry-run" }),
  };
}

export function describeItem(info: ReturnType<typeof itemInfo>) {
  const flow = info.template?.workflow;
  const spec = info.spec;
  const names = headings[spec?.locale ?? getLocale()];
  return [
    info.name + " · " + info.version + " · " + info.maturity, info.description,
    ...Object.entries(info.registryProps).map(([name, props]) => name + "(" + props.map(prop => prop.declaration ?? prop.name).join(", ") + ")"),
    ...(spec === null ? [t().info.missingSpec] : []),
    ...(spec?.role ? [spec.role] : []),
    ...(info.roles?.map(role => role.export + " · " + role.when) ?? []),
    ...(Object.keys(names) as Section[]).flatMap(key => spec?.[key] ? [names[key], spec[key]] : []),
    ...Object.entries(spec?.other ?? {}).flat(),
    ...flow ? [flow.task + " → " + flow.success, flow.recovery, flow.stories.join(" · ")] : [],
    ...info.tokens.map(token => typeof token === "string" ? token :
      [token.path, token.editor?.kind, token.editor?.reason, token.light, token.dark].filter(Boolean).join(" · ")),
    ...(info.template ? [t().build.sections, ...info.template.sections.map(s => s.install)] : [info.preview]),
  ].join("\n");
}
