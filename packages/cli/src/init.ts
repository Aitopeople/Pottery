import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { t } from "./messages.js";
import { installSessionHook, printSkillsResult, skillSource, SETTINGS_FILE } from "./skills.js";
import {
  buildRegistry,
  buildTokens,
  copyComponent,
  copyEffect,
  findConfigFile,
  DEFAULT_SKILLS_DIR,
  installComponents,
  planInstall,
  installSkills,
  loadConfig,
  readRegistryIndex,
  resolveConfig,
  toPosix,
  type InstallResult,
  type InstallPlan,
  type PotteryConfig,
} from "@ptry/core";

function configSource(config: PotteryConfig, minimal: boolean): string {
  const system = config.system.source ? `{ source: ${JSON.stringify(config.system.source)} }` : `{ package: ${JSON.stringify(config.system.package)} }`;
  const lines = [
    'import type { PotteryConfig } from "@ptry/core";',
    "",
    "export default {",
    `  system: ${system},`,
    '  components: { dir: "src/components/ui", alias: "@/components/ui", primitives: "base-ui" },',
  ];
  if (!minimal) {
    lines.push(
      '  styles: { global: "src/styles/global.css" },',
      '  drift: { include: ["src/**/*.{ts,tsx,css}"] },',
      '  preview: { setup: ".pottery/preview.tsx" },',
      '  inspect: { url: "http://localhost:5173" },',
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

function reportPlan(plan: InstallPlan, trial: boolean) {
  const m = t().add;
  console.log(`${m.dryTitle} · v${plan.version}`);
  if (trial) console.log(`  ${m.actions.add}  pottery.config.ts`);
  for (const item of plan.items) {
    const version = item.previous && item.previous !== plan.version ? ` · v${item.previous} → v${plan.version}` : "";
    console.log(`\n${item.requested ? m.requested : m.dependency}  ${item.paths.map(path => path.join(" → ")).join(" · ")}${version}`);
    for (const file of item.files) {
      const reason = file.reason ?? (file.local ? m.localOverwrite : "");
      console.log(`  ${m.actions[file.action]}  ${file.file}${reason ? " · " + reason : ""}`);
      if (file.action === "review" && file.base === "verified" && file.upstreamChanged) console.log(`    ${m.merge}`);
    }
    if (item.paths.some(path => path.length > 1) && item.files.some(file => file.action === "review")) console.log(`  ${m.compatibility}`);
  }
  if (plan.result.dependencies.length) console.log(m.dependencies(plan.result.dependencies.join(" ")));
}

function report(root: string, result: InstallResult): void {
  for (const c of result.installed) console.log(`  + ${c.name}${c.files.length ? `  (${c.files.join(", ")})` : ""}`);
  for (const s of result.skipped) console.log(`  ! ${s.name}${s.file ? ` ${s.file}` : ""}: ${s.reason}`);
  if (result.dependencies.length) console.log(t().add.dependencies(result.dependencies.join(" ")));
  const templates = result.installed.filter((i) => i.kind === "template").map((i) => i.name);
  if (templates.length) console.log(t().add.templateHint(templates.join(", ")));
  console.log(`\npottery.lock: ${toPosix(relative(process.cwd(), join(root, "pottery.lock"))) || "pottery.lock"}`);
}

export async function runInit(
  root: string,
  opts: { system?: string; package?: string; components?: string; existing?: boolean; skills?: boolean; hook?: boolean },
  version = "0.0.0",
): Promise<void> {
  if (opts.existing) {
    throw new Error(t().init.existingUnsupported);
  }
  const created: string[] = [];
  const existingConfig = findConfigFile(root);
  if (!existingConfig) {
    if (!opts.system && !opts.package) throw new Error(t().init.needSystem);
    writeIfMissing(join(root, "pottery.config.ts"), configSource({ system: { source: opts.system, package: opts.package } }, false), created);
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
  const result = installComponents(config, ["utils", ...requested]);

  for (const f of created) console.log(t().init.created(toPosix(relative(root, f))));
  report(root, result);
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
export async function runAdd(root: string, names: string[], opts: { system?: string; overwrite?: boolean; as?: string; dryRun?: boolean }): Promise<void> {
  if (names.length === 0) throw new Error(t().add.needNames);
  const effectWord = names[0] === "effect";
  if (effectWord) names = names.slice(1);
  if (effectWord && names.length === 0) throw new Error(t().add.effectNeedsName);
  if (opts.as !== undefined && names.length !== 1) throw new Error(effectWord ? t().add.asOneEffect : t().add.asOne);
  let config;
  if (opts.dryRun && opts.as !== undefined) throw new Error(t().add.dryCopy);
  const trial = !findConfigFile(root);
  if (!trial) config = await loadConfig(root);
  else {
    // Trial adoption: no init. Write the minimal config and take the team token package as is.
    if (!opts.system) throw new Error(t().add.noConfig);
    const raw: PotteryConfig = { system: { source: opts.system } };
    if (!opts.dryRun) {
      writeFileSync(join(root, "pottery.config.ts"), configSource(raw, true));
      console.log(t().add.createdTrialConfig);
    }
    config = resolveConfig(root, raw);
  }
  if (opts.dryRun) {
    if (!existsSync(join(config.components.registry, "index.json"))) throw new Error(t().add.dryRegistry);
    reportPlan(planInstall(config, names, { overwrite: opts.overwrite }), trial);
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
  report(root, installComponents(config, names, { overwrite: opts.overwrite }));
}
