import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { t } from "./messages.js";
import { installSessionHook, printSkillsResult, skillSource, SETTINGS_FILE } from "./skills.js";
import {
  aliasOutsideSrc,
  buildRegistry,
  buildTokens,
  copyComponent,
  copyEffect,
  findConfigFile,
  findFiles,
  DEFAULT_SKILLS_DIR,
  installComponents,
  planInstall,
  installSkills,
  isNextProject,
  loadConfig,
  readRegistryIndex,
  resolveConfig,
  toPosix,
  type InstallResult,
  type InstallPlan,
  type InstallOptions,
  type Upgrade,
  type PotteryConfig,
} from "@ptry/core";

/** Before a first config is written: everything installed goes under src and is imported through `@/`. */
function requireSourceAlias(root: string): void {
  const target = aliasOutsideSrc(root);
  if (target) throw new Error(t().init.aliasOutsideSrc(target));
}

/** The type comes from @ptry/cli: the product installs that package itself, and pnpm does not expose @ptry/core to it. */
function configSource(config: PotteryConfig, minimal: boolean): string {
  const system = config.system.source ? `{ source: ${JSON.stringify(config.system.source)} }` : `{ package: ${JSON.stringify(config.system.package)} }`;
  const lines = [
    'import type { PotteryConfig } from "@ptry/cli";',
    "",
    "export default {",
    `  system: ${system},`,
    '  components: { dir: "src/components/ui", alias: "@/components/ui", primitives: "base-ui" },',
    ...(config.rsc ? ["  rsc: true,"] : []),
  ];
  if (!minimal) {
    lines.push(
      '  styles: { global: "src/styles/global.css" },',
      '  drift: { include: ["src/**/*.{ts,tsx,css}"] },',
      '  preview: { setup: ".pottery/preview.tsx" },',
      `  inspect: { url: "http://localhost:${config.rsc ? 3000 : 5173}" },`,
    );
  }
  lines.push("} satisfies PotteryConfig;", "");
  return lines.join("\n");
}

function writeIfMissing(file: string, content: string, created: string[]): void {
  if (existsSync(file)) return;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  created.push(file);
}

/** The dashboard keeps its change history and caches in .pottery/cache; they are per checkout, never committed. */
function ignoreCache(root: string, created: string[]): void {
  const file = join(root, ".gitignore");
  const line = ".pottery/cache/";
  if (existsSync(file)) {
    const text = readFileSync(file, "utf8");
    const covered = [".pottery", ".pottery/", "/.pottery", "/.pottery/", ".pottery/cache", ".pottery/cache/", "/.pottery/cache", "/.pottery/cache/", "**/.pottery/cache/", "**/.pottery/"];
    if (text.split(/\r?\n/).some((l) => covered.includes(l.trim()))) return;
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    appendFileSync(file, `${text.endsWith("\n") || !text ? "" : eol}${line}${eol}`);
  } else {
    writeFileSync(file, `${line}\n`);
    created.push(file);
  }
}

function ensureSystemBuilt(systemDir: string): void {
  if (!existsSync(join(systemDir, "dist/tokens.css"))) buildTokens(systemDir);
  if (!existsSync(join(systemDir, "registry/index.json"))) buildRegistry(systemDir);
}

function reportUpgrade(upgrade: Upgrade) {
  const m = t().add;
  console.log(`    ${m.resolutions[upgrade.resolution]}`);
  let clipped = false;
  for (const { from, to, lines, api } of upgrade.comparisons) {
    if (!lines.length) continue;
    console.log(`    ${m.versions[from]} → ${m.versions[to]}`);
    const changes = [...api.added.map(key => "+" + key), ...api.removed.map(key => "-" + key), ...api.changed.map(key => "~" + key)];
    if (changes.length || api.uncertain) console.log(`      API  ${changes.join(", ")}${api.uncertain ? " · " + m.uncertain : ""}`);
    for (const line of lines.slice(0, 32)) {
      const text = line.text.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, "");
      console.log(`      ${line.type}${line.line}  ${text.slice(0, 200)}${text.length > 200 ? "…" : ""}`);
      clipped ||= text.length > 200;
    }
    clipped ||= lines.length > 32;
  }
  if (upgrade.callers.length) console.log(`    ${m.callers} (${upgrade.callers.length})`);
  for (const site of upgrade.callers.slice(0, 12)) {
    const props = site.props?.length ? " (" + site.props.join(", ") + ")" : "";
    console.log(`      ${m.versions[site.source]}  ${site.file}:${site.line}  ${site.imported}${props}${site.uncertain ? " · " + m.uncertain : ""}`);
  }
  if (clipped || upgrade.callers.length > 12) console.log(`    ${m.more}`);
}

/** Read the final file decisions. A kept companion and an overwrite have very different consequences. */
function installChecks(plan: InstallPlan) {
  const checks: Record<keyof ReturnType<typeof t>["add"]["checks"], Set<string>> = {
    preserveLocal: new Set(), compareLocal: new Set(), checkDependency: new Set(), checkApi: new Set(), inspectCallers: new Set(),
  };
  for (const item of plan.items) {
    for (const { action, file, local, upgrade } of item.files) {
      if (action === "change" && (local === "edited" || local === "untracked")) checks.preserveLocal.add(file);
      if (action === "review" && file) {
        checks.compareLocal.add(file);
        if (item.paths.some(path => path.length > 1)) checks.checkDependency.add(file);
      }
      if (!upgrade || action === "keep" || local === "companion") continue;
      if (upgrade.comparisons.some(({ api, lines }) => lines.length && (api.removed.length || api.changed.length || api.added.length || api.uncertain))) {
        checks.checkApi.add(file);
      }
      for (const site of upgrade.callers) if (site.uncertain) checks.inspectCallers.add(site.file);
    }
  }
  for (const site of plan.review) checks.inspectCallers.add(site.file);
  return (Object.keys(checks) as (keyof typeof checks)[]).flatMap(action =>
    checks[action].size ? [{ action, files: [...checks[action]] }] : []);
}

function reportPlan(plan: InstallPlan, trial: boolean, checks: ReturnType<typeof installChecks>, global: string) {
  const m = t().add;
  console.log(`${m.dryTitle} · v${plan.version}`);
  if (!trial) console.log(`  --expect ${plan.revision}`);
  for (const { action, files } of checks) console.log(`  ${m.checks[action]}\n    ${files.join(", ")}`);
  if (trial) console.log(`  ${m.actions.add}  pottery.config.ts`);
  for (const item of plan.items) {
    const version = item.hold && item.previous ? ` · v${item.previous}` :
      item.previous && item.previous !== plan.version ? ` · v${item.previous} → v${plan.version}` : "";
    console.log(`\n${item.requested ? m.requested : m.dependency}  ${item.paths.map(path => path.join(" → ")).join(" · ")}${version}`);
    for (const [key, sources] of Object.entries(item.featureSources ?? {})) console.log(`  + ${key} ← ${sources.join(", ")}`);
    if (item.hold) console.log(`  ! ${item.hold}`);
    if (item.dependencies) {
      for (const role of ["implementation", "shared", "examples"] as const) {
        const deps = [...item.dependencies.registry[role], ...item.dependencies.packages[role].map(name => "npm/" + name)];
        if (deps.length) console.log(`  ${m.roles[role]}  ${deps.join(", ")}`);
      }
    }
    for (const file of item.files) {
      const reason = item.hold && file.local === "companion" ? "" : file.reason ?? (file.local ? m.localOverwrite : "");
      console.log(`  ${m.actions[file.action]}  ${file.file}${reason ? " · " + reason : ""}`);
      if (file.upgrade) reportUpgrade(file.upgrade);
    }
  }
  for (const site of plan.review) console.log(`  ${m.uncertain}  ${site.file}${site.line ? ":" + site.line : ""} · ${m.review[site.reason]}`);
  if (plan.items.some(item => item.files.some(file => file.upgrade))) console.log(`\n${m.verify}`);
  if (plan.items.some(item => !item.hold && item.files.some(file => file.action === "omit"))) console.log(m.restore(plan.items.filter(i => i.requested && !i.hold).map(i => i.name).join(" ")));
  if (plan.result.generated) console.log(m.generated(plan.result.generated.join(", ")));
  if (plan.result.manualImport) console.log(t().tokens.manualImport(global, plan.result.manualImport));
  if (plan.result.dependencies.length) console.log(m.dependencies(plan.result.dependencies.join(" ")));
}

function report(root: string, result: InstallResult, global: string): void {
  for (const c of result.installed) console.log(`  + ${c.name}${c.files.length ? `  (${c.files.join(", ")})` : ""}`);
  for (const s of result.skipped) console.log(`  ! ${s.name}${s.file ? ` ${s.file}` : ""}: ${s.reason}`);
  if (result.generated) console.log(t().add.generated(result.generated.join(", ")));
  if (result.manualImport) console.log(t().tokens.manualImport(global, result.manualImport));
  if (result.skipped.some(s => s.file)) console.log(t().add.reviewSkipped);
  if (result.dependencies.length) console.log(t().add.dependencies(result.dependencies.join(" ")));
  console.log(`\npottery.lock: ${toPosix(relative(process.cwd(), join(root, "pottery.lock"))) || "pottery.lock"}`);
}

/** Read-only hints from authored files. A dynamic class still needs a rendered check. */
export function adoptionReport(root: string, system: string) {
  const source = readFileSync(join(system, "dist/tokens.css"), "utf8");
  const spacing = new Set(Array.from(source.matchAll(/--spacing-([\w-]+)\s*:/g), m => m[1]));
  // `max-w-md` reads `--max-width-md` before spacing, so it collides only in a system without those variables.
  const maxWidths = new Set(Array.from(source.matchAll(/--max-width-([\w-]+)\s*:/g), m => m[1]));
  const containers = new Set(Array.from(source.matchAll(/--container-([\w-]+)\s*:/g), m => m[1]));
  const files = findFiles(root, ["{src,app,pages,components,styles}/**/*.{js,jsx,ts,tsx,css,mdx}", "*.css"], ["**/generated/**"]);
  const collisions: { file: string; line: number; utility: string; variable: string; declared: boolean }[] = [];
  const styles: string[] = [];
  for (const file of files) {
    if (file.endsWith(".css")) {
      const code = readFileSync(join(root, file), "utf8");
      if (/@theme\b|@import\s+["']tailwindcss/.test(code)) styles.push(file);
      for (const m of code.matchAll(/--container-([\w-]+)\s*:/g)) containers.add(m[1]);
    }
  }
  for (const file of files) {
    const code = readFileSync(join(root, file), "utf8");
    for (const [i, line] of code.split("\n").entries()) {
      for (const m of line.matchAll(/(?:^|[\s"'`:])((?:min-|max-)?w-([\w-]+))(?=$|[\s!"'`])/g)) {
        const name = m[2]!;
        if (m[1]!.startsWith("max-w-") && maxWidths.has(name)) continue;
        if (spacing.has(name) && (containers.has(name) || /^(?:xs|sm|md|lg|\d*xl)$/.test(name)))
          collisions.push({ file, line: i + 1, utility: m[1]!, variable: "--container-" + name, declared: false });
      }
    }
  }
  for (const entry of collisions) entry.declared = containers.has(entry.variable.slice("--container-".length));
  return { files: files.length, resetsTheme: /--\*\s*:\s*initial/.test(source), styles, collisions };
}

export async function runInit(
  root: string,
  opts: { system?: string; package?: string; components?: string; examples?: boolean; existing?: boolean; preflight?: boolean; skills?: boolean; hook?: boolean },
  version = "0.0.0",
): Promise<void> {
  if (opts.preflight) {
    if (!findConfigFile(root) && !opts.system && !opts.package) throw new Error(t().init.needSystem);
    const config = findConfigFile(root) ? await loadConfig(root) : resolveConfig(root, {
      system: opts.system ? { source: opts.system } : { package: opts.package! },
    });
    console.log(JSON.stringify(adoptionReport(root, config.systemDir), null, 2));
    return;
  }
  if (opts.existing) {
    throw new Error(t().init.existingUnsupported);
  }
  const created: string[] = [];
  const existingConfig = findConfigFile(root);
  const next = isNextProject(root);
  if (!existingConfig) {
    if (!opts.system && !opts.package) throw new Error(t().init.needSystem);
    requireSourceAlias(root);
    writeIfMissing(join(root, "pottery.config.ts"), configSource({ system: { source: opts.system, package: opts.package }, rsc: next }, false), created);
    if (next) console.log(t().init.nextDetected);
  }
  const config = await loadConfig(root);
  ensureSystemBuilt(config.systemDir);

  const globalCss = join(root, config.styles.global);
  const tokensImport = config.raw.system.package
    ? `${config.raw.system.package}/tokens.css`
    : toPosix(relative(dirname(globalCss), join(config.systemDir, "dist/tokens.css")));
  writeIfMissing(
    globalCss,
    [
      '@import "tailwindcss";',
      `@import "${tokensImport.startsWith(".") || config.raw.system.package ? tokensImport : `./${tokensImport}`}";`,
      "",
      "@layer base {",
      "  body {",
      "    @apply bg-surface text-fg font-sans;",
      `    word-break: keep-all; ${t().init.globalCssComment}`,
      `    overflow-wrap: break-word; ${t().init.overflowWrapComment}`,
      "  }",
      "}",
      "",
    ].join("\n"),
    created,
  );
  if (config.preview.setup) {
    writeIfMissing(
      join(root, config.preview.setup),
      [
        ...t().init.previewComment,
        "import type { ReactNode } from \"react\";",
        "",
        "export const decorators: ((story: () => ReactNode) => ReactNode)[] = [];",
        "",
      ].join("\n"),
      created,
    );
  }

  ignoreCache(root, created);

  const index = readRegistryIndex(config.components.registry);
  const requested = opts.components === "all" ? index.items.map((i) => i.name) : (opts.components ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const result = installComponents(config, requested.length ? requested : ["utils"],
    { minimal: !opts.examples, examples: opts.examples });
  if (!opts.examples && requested.length) console.log(t().add.restore(requested.join(" ")));

  for (const f of created) console.log(t().init.created(toPosix(relative(root, f))));
  report(root, result, config.styles.global);
  if (opts.skills !== false) {
    const source = skillSource(version);
    if (existsSync(source.dir)) {
      console.log(`\n${t().skills.installedTo(DEFAULT_SKILLS_DIR)}`);
      printSkillsResult(installSkills(root, source));
    }
  }
  if (opts.hook) console.log(installSessionHook(root) === "added" ? t().skills.hookAdded(SETTINGS_FILE) : t().skills.hookPresent(SETTINGS_FILE));
  console.log(t().init.pathsHint);
}

/**
 * `pottery add <names…>`, and `pottery add <name> --as <new-name>`: with `--as` one component or catalog effect
 * is copied under the new name instead of installed, as the product's own code (registry/copy.ts,
 * effects/copy.ts). The word `effect` before a name only says what follows.
 */
export async function runAdd(root: string, names: string[], opts: InstallOptions & { system?: string; as?: string; dryRun?: boolean; json?: boolean }): Promise<void> {
  if (names.length === 0) throw new Error(t().add.needNames);
  if (opts.json && !opts.dryRun) throw new Error(t().add.dryOnly);
  if (opts.with !== undefined && (names.length !== 1 || opts.as !== undefined || opts.examples)) throw Error(t().add.features);
  if ((opts.minimal && opts.examples) || (opts.as !== undefined && (opts.minimal || opts.examples))) throw new Error(t().add.modes);
  // Use one selection for previews, guarded installs and normal installs. Copies
  // remain independent projects with their own example and naming rules.
  if (opts.as === undefined && !opts.examples) opts = { ...opts, minimal: true };
  const effectWord = names[0] === "effect";
  if (effectWord) names = names.slice(1);
  if (effectWord && names.length === 0) throw new Error(t().add.effectNeedsName);
  if (opts.as !== undefined && names.length !== 1) throw new Error(effectWord ? t().add.asOneEffect : t().add.asOne);
  let config;
  if (opts.dryRun && opts.as !== undefined) throw new Error(t().add.dryCopy);
  const trial = !findConfigFile(root);
  if (opts.expect !== undefined && (trial || opts.dryRun || opts.as !== undefined)) throw new Error(t().recovery.guardedOnly);
  if (!trial) config = await loadConfig(root);
  else {
    // Trial adoption: no init. Write the minimal config and take the team token package as is.
    if (!opts.system) throw new Error(t().add.noConfig);
    requireSourceAlias(root);
    const raw: PotteryConfig = { system: { source: opts.system }, rsc: isNextProject(root) };
    config = resolveConfig(root, raw);
    if (!opts.dryRun) {
      // Resolve optional feature names before writing the first project file.
      if (opts.with !== undefined) {
        ensureSystemBuilt(config.systemDir);
        planInstall(config, names, opts);
      }
      writeFileSync(join(root, "pottery.config.ts"), configSource(raw, true));
      console.log(t().add.createdTrialConfig);
    }
  }
  if (opts.dryRun) {
    if (!existsSync(join(config.components.registry, "index.json"))) throw new Error(t().add.dryRegistry);
    const plan = planInstall(config, names, opts);
    const checks = installChecks(plan);
    if (opts.json) console.log(JSON.stringify({ checks, ...plan, createsConfig: trial }, null, 2));
    else reportPlan(plan, trial, checks, config.styles.global);
    return;
  }
  ensureSystemBuilt(config.systemDir);
  if (opts.as !== undefined) {
    const [from] = names;
    const as = String(opts.as);
    // An effect is copied with or without the word: `pottery add grain --as film-grain` names it just as well.
    const isEffect = effectWord || !!readRegistryIndex(config.components.registry).effects?.some((e) => e.name === from);
    const component = isEffect ? undefined : copyComponent(config, from, as, { overwrite: opts.overwrite });
    const copy = component ?? copyEffect(config, from, as, { overwrite: opts.overwrite });
    for (const c of copy.dependencies.installed) console.log(`  + ${c.name}${c.files.length ? `  (${c.files.join(", ")})` : ""}`);
    for (const s of copy.dependencies.skipped) console.log(`  ! ${s.name}${s.file ? ` ${s.file}` : ""}: ${s.reason}`);
    console.log(`${component ? t().add.copiedComponent(copy.name, copy.from) : t().add.copied(copy.name, copy.from)}\n    ${copy.files.join("\n    ")}`);
    if (copy.dependencies.dependencies.length) console.log(t().add.dependencies(copy.dependencies.dependencies.join(" ")));
    const story = copy.files.find((f) => /\.stories\.[jt]sx$/.test(f));
    if (component) console.log(t().add.componentCopyHint(component.exports.join(", "), `${config.components.alias}/${copy.name}`, story));
    else if (story) console.log(t().add.copyHint(copy.name, story));
    return;
  }
  report(root, installComponents(config, names, opts), config.styles.global);
  if (opts.minimal) console.log(t().add.restore(names.join(" ")));
}
