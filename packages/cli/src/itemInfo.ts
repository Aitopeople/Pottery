import {
  componentStatus, dependencyRoles, exportedNames, extractPropsSchema, generateTokens, getLocale,
  localized, readProjectTokens, readRegistryIndex, readRegistryItem, type PotteryContext,
} from "@ptry/core";
import { t } from "./messages.js";

/** One registry contract, plus the project's ownership and effective token values. */
export function itemInfo(context: PotteryContext, name: string, options: { brief?: boolean; values?: boolean } = {}) {
  const { registryDir, implementation, lock } = context;
  const index = readRegistryIndex(registryDir);
  const match = [...index.items, ...index.templates ?? [], ...index.effects ?? [], ...index.recipes ?? []]
    .find(entry => entry.name === name);
  if (!match || !Object.hasOwn(match.implementations, implementation)) throw Error(t().info.unknownItem(name));
  const item = readRegistryItem(registryDir, index.version, implementation, match.name);
  const meta = item.meta.pottery;
  const entry = lock && Object.hasOwn(lock.components, name) ? lock.components[name] : undefined;
  const status = lock && entry && componentStatus(context.root, { ...lock, components: { [name]: entry } })[0];
  const files = item.files.filter(f => f.type !== "registry:example" && /\.[jt]sx?$/.test(f.path));
  const props = Object.fromEntries(meta.exports.map(symbol =>
    [symbol, files.flatMap(file => extractPropsSchema(file.content, symbol))]));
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
    ...(template && { template: { question: template.question, parts: template.parts, notFor: template.notFor,
      context: template.context, workflow: workflow && { ...workflow[getLocale()], stories: workflow.stories } } }),
    preview: "pottery add " + name + " --dry-run",
  };
}

export function describeItem(info: ReturnType<typeof itemInfo>) {
  const flow = info.template?.workflow;
  return [
    info.name + " · " + info.version + " · " + info.maturity, info.description,
    ...Object.entries(info.registryProps).map(([name, props]) => name + "(" + props.map(prop => prop.name).join(", ") + ")"),
    ...flow ? [flow.task + " → " + flow.success, flow.recovery, flow.stories.join(" · ")] : [],
    ...info.tokens.map(token => typeof token === "string" ? token :
      [token.path, token.editor?.kind, token.editor?.reason, token.light, token.dark].filter(Boolean).join(" · ")),
    info.preview,
  ].join("\n");
}
