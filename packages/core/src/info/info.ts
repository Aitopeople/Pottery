import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { applyRuleOverrides, loadDriftRules, severityOf } from "../drift/rules.js";
import type { RuleId, Severity, TokenCategory } from "../drift/types.js";
import { loadCatalog, readRegistryIndexIfBuilt, type PotteryContext } from "../find/catalog.js";
import { HIDDEN_NAMESPACES, NAMESPACE_USAGE, tokenTemplate } from "../find/usage.js";
import type { Locale } from "../i18n/index.js";
import { componentStatus } from "../registry/lock.js";
import { generateTokens } from "../tokens/generate.js";
import { readPageThemes } from "../tokens/page-themes.js";
import { readProjectTokens } from "../tokens/project.js";
import { readJson, toPosix } from "../util.js";
import { skillStatus, type SkillSource } from "../skills/install.js";
import { loadCopyRules, type CopyKo, type CopyTerm } from "../copy/copy.js";
import type { TemplateContextField } from "../templates/source.js";

/** Bumped when a field is removed or changes meaning; new fields do not bump it. */
export const INFO_SCHEMA = 1;

/** Packages whose installed version decides what code an agent may write. */
export const INFO_PACKAGES = ["react", "tailwindcss", "@base-ui/react", "vite", "motion"] as const;

export interface PotteryInfo {
  schema: number;
  /** Set by `--brief`: component entries are compact (see `components`) and commands carry only their names. */
  brief?: true;
  /** CLI version. */
  pottery: string;
  project: {
    root: string;
    packageManager: { name: string; version: string | null } | null;
    /** Installed versions, null when the package is not installed. */
    packages: Record<string, string | null>;
    /** The tsconfig `paths` entry the component alias goes through, e.g. `{ "@/*": ["./src/*"] }`. */
    pathAlias: Record<string, string[]> | null;
  };
  /** Null inside a design-system repository, which has no pottery config. */
  config: {
    file: string;
    components: { dir: string; alias: string };
    globalCss: string;
    previewSetup: string | null;
    drift: { include: string[] };
    /** Globs of the pages Drift checks as marketing pages (`surfaces.marketing`), when the project lists any. */
    surfaces?: { marketing: string[] };
    /** Languages story sample text is written in (`sample({ en, ko })`), when the utils item is installed. */
    locales?: Locale[];
  } | null;
  system: {
    /** `system.source` or `system.package` from the config; null inside the design system itself. */
    source: string | null;
    package: string | null;
    dir: string;
    name: string;
    /** Registry version (the design system's package version). */
    version: string;
    implementation: string;
  };
  components: {
    /**
     * With `brief`, an entry has only its name, plus `version` when it differs from the design system's,
     * and `modified` and `missing` when they are not empty. Maturity is on the `available` entry.
     */
    installed: { name: string; version?: string; maturity?: string | null; modified?: string[]; missing?: string[] }[];
    /** With `brief`, only name, maturity and exports; `pottery find` gives the rest. */
    available: { name: string; title?: string; description?: string; ko?: string | null; maturity: string | null; exports: string[] }[];
  };
  /**
   * Page templates (`pottery add <name>` installs one under the first preview.pages folder; `pottery build
   * "<idea>"` picks one). Entries have the shape of `components`; `available` also carries the question
   * each page answers, which is what tells two variants of a page apart.
   */
  templates: {
    installed: { name: string; version?: string; maturity?: string | null; modified?: string[]; missing?: string[] }[];
    /** With `brief`, only name, maturity and question. */
    available: { name: string; title?: string; description?: string; ko?: string | null; maturity: string | null; question: string; questionKo?: string | null; parts?: Record<string, string>; context?: TemplateContextField[] }[];
  };
  /**
   * Catalog effects: shader layers for `<EffectCanvas>` (`pottery add <name>` installs one to
   * `<components.dir>/effects/`; `pottery add effect <name> --as <new-name>` copies one to start a custom effect).
   */
  effects: {
    installed: { name: string; version?: string; maturity?: string | null; modified?: string[]; missing?: string[] }[];
    /** With `brief`, only name, maturity, kind and tier. */
    available: { name: string; title?: string; description?: string; ko?: string | null; maturity: string | null; kind: string; tier: string; mood?: string[]; bindable?: Record<string, string[]>; themes?: { light: string }; budgetWhen?: { props: Record<string, number | boolean | string>; as: string }[] }[];
  };
  /** Recipes: motion and interaction pieces that are not components (`pottery add <name>` installs one to `<components.dir>/recipes/`). */
  recipes: {
    installed: { name: string; version?: string; maturity?: string | null; modified?: string[]; missing?: string[] }[];
    /** With `brief`, only name, maturity, surface and weight. */
    available: { name: string; title?: string; description?: string; ko?: string | null; maturity: string | null; surface: string; weight: string; loops?: boolean }[];
  };
  tokens: {
    namespaces: {
      namespace: string;
      /** Forms to write; `{name}` is a name from `names`, `{var}` its CSS variable `--<namespace>-<name>`. */
      write: string[];
      names: string[];
      /**
       * Names whose usual form is not `write[0]`, by that form: `{ "text-{name}": ["fg", "on-primary"] }`.
       * Their role is in the name (text on a surface, a border), so the other forms are rarely right.
       */
      writeFor?: Record<string, string[]>;
      /** Only with `values`: light value, or `{ light, dark }` when the modes differ. */
      values?: Record<string, string | { light: string; dark: string }>;
    }[];
    deprecated: { path: string; replacement: string | null }[];
  };
  rules: {
    /** Token categories Drift requires tokens for, with their level and the CSS properties in each. */
    tokenRequired: { category: TokenCategory; severity: Severity; properties: string[] }[];
    severity: Record<RuleId, Severity>;
    /** Rules whose level the product's config changed, each with its reason. Left out when there are none. */
    overrides?: { rule: RuleId; from: Severity; to: Severity; reason: string }[];
    /** Raw elements that have a design-system component to use instead. */
    rawHtml: string[];
    /** Commands to run before finishing work. */
    verify: string[];
  };
  /**
   * The design system's voice with the product's overrides: Korean speech level and spelling choices, and
   * words not to use (`terms`, left out with `brief`; Drift's copy-terms reports them).
   */
  copy: { ko: CopyKo; source: "system" | "default"; termCount: number; terms?: Pick<CopyTerm, "find" | "pattern" | "use">[] };
  /** With `brief`, names only. */
  commands: { name: string; description?: string }[];
  /**
   * Agent skills recorded in pottery.lock, when the caller knows where the shipped ones are. `outdated`
   * means `pottery skills update` would change them.
   */
  skills?: { name: string; version: string; outdated: boolean; modified?: string[] }[];
}

export interface InfoOptions {
  version: string;
  commands: { name: string; description: string }[];
  /** Include token values. */
  values?: boolean;
  /**
   * Leave out what an agent can look up when it needs it: component titles and descriptions (about half
   * the output) and command descriptions. Meant for session start, where every byte stays in context.
   */
  brief?: boolean;
  /** The skills that ship with the CLI, to report installed ones against. */
  skills?: SkillSource;
}

/** `pnpm@12.26.0+sha512…` → { pnpm, 12.26.0 }; otherwise the lockfile names the manager. Searched up from `root`. */
export function detectPackageManager(root: string): PotteryInfo["project"]["packageManager"] {
  const locks: [string, string][] = [
    ["pnpm-lock.yaml", "pnpm"],
    ["yarn.lock", "yarn"],
    ["bun.lock", "bun"],
    ["bun.lockb", "bun"],
    ["package-lock.json", "npm"],
  ];
  for (let dir = root; ; dir = dirname(dir)) {
    const pkg = join(dir, "package.json");
    if (existsSync(pkg)) {
      const field = readJson<{ packageManager?: string }>(pkg).packageManager;
      const m = field ? /^([\w-]+)@([^+\s]+)/.exec(field) : null;
      if (m) return { name: m[1], version: m[2] };
    }
    const lock = locks.find(([file]) => existsSync(join(dir, file)));
    if (lock) return { name: lock[1], version: null };
    if (dirname(dir) === dir) return null;
  }
}

/** The version of `name` as Node would resolve it from `root`: the nearest node_modules up the tree. */
export function installedVersion(root: string, name: string): string | null {
  for (let dir = root; ; dir = dirname(dir)) {
    const file = join(dir, "node_modules", name, "package.json");
    if (existsSync(file)) return readJson<{ version?: string }>(file).version ?? null;
    if (dirname(dir) === dir) return null;
  }
}

/** JSON with comments and trailing commas, as tsconfig allows. */
function parseJsonc(text: string): unknown {
  const stripped = text.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, str: string | undefined) => str ?? "");
  return JSON.parse(stripped.replace(/,(\s*[}\]])/g, "$1"));
}

/**
 * What `@/` stands for when the tsconfig maps it somewhere other than src (an app without a src folder), else null.
 * Installed files go under src and import each other as `@/…`, so there they would not resolve.
 */
export function aliasOutsideSrc(root: string): string | null {
  const found = pathAlias(root, "@/components/ui");
  if (!found) return null;
  const targets = found.targets.map((t) => toPosix(join(found.baseUrl, t)));
  return targets.includes("src/*") ? null : (targets[0] ?? null);
}

/** The `paths` entry whose pattern covers `alias` (`@/*` for `@/components/ui`), from tsconfig.json or tsconfig.app.json. */
export function pathAliasFor(root: string, alias: string): Record<string, string[]> | null {
  const found = pathAlias(root, alias);
  return found && { [found.pattern]: found.targets };
}

function pathAlias(root: string, alias: string): { pattern: string; targets: string[]; baseUrl: string } | null {
  for (const name of ["tsconfig.json", "tsconfig.app.json"]) {
    const file = join(root, name);
    if (!existsSync(file)) continue;
    let options: { baseUrl?: string; paths?: Record<string, string[]> } | undefined;
    try {
      options = (parseJsonc(readFileSync(file, "utf8")) as { compilerOptions?: typeof options }).compilerOptions;
    } catch {
      continue;
    }
    for (const [pattern, targets] of Object.entries(options?.paths ?? {})) {
      const prefix = pattern.replace(/\*$/, "");
      if (pattern.endsWith("*") ? alias.startsWith(prefix) : alias === pattern) return { pattern, targets, baseUrl: options?.baseUrl ?? "." };
    }
  }
  return null;
}

/** Everything an agent needs to know before writing UI code in this project. Read-only; no network. */
export async function collectInfo(context: PotteryContext, options: InfoOptions): Promise<PotteryInfo> {
  const { config, systemDir } = context;
  const tokenSet = generateTokens(readProjectTokens(systemDir, config));
  const catalog = loadCatalog(context, tokenSet, { specs: false });
  const rules = applyRuleOverrides(await loadDriftRules(systemDir), config?.drift.rules);
  const systemPkg = existsSync(join(systemDir, "package.json")) ? readJson<{ name?: string; version?: string }>(join(systemDir, "package.json")) : {};
  const index = readRegistryIndexIfBuilt(context.registryDir);
  const posix = (p: string) => toPosix(relative(context.root, p)) || ".";

  const namespaces = new Map<string, PotteryInfo["tokens"]["namespaces"][number]>();
  for (const token of tokenSet.semantic) {
    if (HIDDEN_NAMESPACES.has(token.namespace) || token.deprecated) continue;
    let entry = namespaces.get(token.namespace);
    if (!entry) {
      entry = { namespace: token.namespace, write: NAMESPACE_USAGE[token.namespace]?.write ?? ["var({var})"], names: [] };
      namespaces.set(token.namespace, entry);
    }
    entry.names.push(token.name);
    const own = tokenTemplate(token);
    if (own !== entry.write[0]) ((entry.writeFor ??= {})[own] ??= []).push(token.name);
    if (options.values) (entry.values ??= {})[token.name] = token.dark === token.light ? token.light : { light: token.light, dark: token.dark };
  }

  const byCategory = new Map<TokenCategory, string[]>();
  for (const t of rules.tokenRequired) byCategory.set(t.category, [...(byCategory.get(t.category) ?? []), t.prop]);

  const lock = context.lock;
  const copy = loadCopyRules(systemDir, config?.raw.copy);
  const systemVersion = index?.version ?? systemPkg.version ?? "";
  const utilsFiles = Object.keys(lock?.components.utils?.files ?? {});
  const statuses = lock ? componentStatus(context.root, lock) : [];
  const installedEntry = (s: (typeof statuses)[number]) =>
    options.brief
      ? {
          name: s.name,
          ...(s.entry.version !== systemVersion ? { version: s.entry.version } : {}),
          ...(s.modified.length ? { modified: s.modified } : {}),
          ...(s.missing.length ? { missing: s.missing } : {}),
        }
      : { name: s.name, version: s.entry.version, maturity: s.entry.maturity ?? null, modified: s.modified, missing: s.missing };
  return {
    schema: INFO_SCHEMA,
    ...(options.brief ? { brief: true as const } : {}),
    pottery: options.version,
    project: {
      root: context.root,
      packageManager: detectPackageManager(context.root),
      packages: Object.fromEntries(INFO_PACKAGES.map((name) => [name, installedVersion(context.root, name)])),
      pathAlias: config ? pathAliasFor(context.root, config.components.alias) : null,
    },
    config: config
      ? {
          file: posix(config.configFile ?? ""),
          components: { dir: config.components.dir, alias: config.components.alias },
          globalCss: config.styles.global,
          previewSetup: config.preview.setup ?? null,
          drift: { include: config.drift.include },
          ...(config.surfaces.marketing.length ? { surfaces: config.surfaces } : {}),
          ...(utilsFiles.some((f) => f.endsWith("/sample.ts")) ? { locales: ["en", "ko"] as Locale[] } : {}),
        }
      : null,
    system: {
      source: config?.raw.system.source ?? null,
      package: config?.raw.system.package ?? null,
      dir: posix(systemDir),
      name: index?.name ?? systemPkg.name ?? "",
      version: systemVersion,
      implementation: context.implementation,
    },
    components: {
      installed: statuses.filter((s) => !s.entry.kind).map(installedEntry),
      available: catalog.components.map((c) =>
        options.brief
          ? { name: c.name, maturity: c.maturity ?? null, exports: c.exports }
          : { name: c.name, title: c.title, description: c.description, ko: c.i18n?.ko?.description ?? null, maturity: c.maturity ?? null, exports: c.exports },
      ),
    },
    templates: {
      installed: statuses.filter((s) => s.entry.kind === "template").map(installedEntry),
      available: (catalog.templates ?? []).map((t) =>
        options.brief
          ? { name: t.name, maturity: t.maturity ?? null, question: t.question }
          : {
              name: t.name,
              title: t.title,
              description: t.description,
              ko: t.i18n?.ko?.description ?? null,
              maturity: t.maturity ?? null,
              question: t.question,
              questionKo: t.i18n?.ko?.question ?? null,
              parts: t.parts,
              context: t.context,
            },
      ),
    },
    effects: {
      installed: statuses.filter((s) => s.entry.kind === "effect").map(installedEntry),
      available: (catalog.effects ?? []).map((e) =>
        options.brief
          ? { name: e.name, maturity: e.maturity ?? null, kind: e.effect.kind, tier: e.effect.tier }
          : {
              name: e.name,
              title: e.title,
              description: e.description,
              ko: e.i18n?.ko?.description ?? null,
              maturity: e.maturity ?? null,
              kind: e.effect.kind,
              tier: e.effect.tier,
              mood: e.effect.mood,
              bindable: e.effect.bindable,
              ...(e.effect.themes ? { themes: e.effect.themes } : {}),
              ...(e.effect.budgetWhen ? { budgetWhen: e.effect.budgetWhen } : {}),
            },
      ),
    },
    recipes: {
      installed: statuses.filter((s) => s.entry.kind === "recipe").map(installedEntry),
      available: (catalog.recipes ?? []).map((r) =>
        options.brief
          ? { name: r.name, maturity: r.maturity ?? null, surface: r.recipe.surface, weight: r.recipe.weight }
          : {
              name: r.name,
              title: r.title,
              description: r.description,
              ko: r.i18n?.ko?.description ?? null,
              maturity: r.maturity ?? null,
              surface: r.recipe.surface,
              weight: r.recipe.weight,
              loops: r.recipe.loops,
            },
      ),
    },
    tokens: {
      namespaces: [...namespaces.values()],
      deprecated: tokenSet.semantic.filter((t) => t.deprecated).map((t) => ({ path: t.path, replacement: t.replacement ?? null })),
    },
    rules: {
      tokenRequired: [...byCategory].map(([category, properties]) => ({ category, severity: severityOf(rules, "hardcoded", category), properties })),
      severity: rules.severity,
      ...(rules.overrides.length ? { overrides: rules.overrides } : {}),
      rawHtml: [...rules.rawHtml],
      verify: context.inSystem ? ["pottery tokens build", "pottery registry build", "pottery maturity"] : ["pottery check", ...(readPageThemes(context.root).length ? ["pottery tokens check"] : [])],
    },
    copy: {
      ko: copy.ko,
      source: copy.source,
      termCount: copy.terms.length,
      ...(options.brief ? {} : { terms: copy.terms.map(({ find, pattern, use }) => ({ ...(find ? { find } : { pattern }), use })) }),
    },
    commands: options.brief ? options.commands.map((c) => ({ name: c.name })) : options.commands,
    ...(options.skills && lock?.skills
      ? { skills: skillStatus(context.root, options.skills).map((s) => ({ name: s.name, version: s.version, outdated: s.outdated, ...(s.modified.length ? { modified: s.modified } : {}) })) }
      : {}),
  };
}
