#!/usr/bin/env node
import { cac } from "cac";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildRegistry,
  applyThemePlan,
  PAGE_THEMES_CSS,
  pageThemeFile,
  planPageThemes,
  hasPageThemes,
  projectThemePlan,
  projectThemeState,
  readProjectTokens,
  usesProjectTheme,
  buildTokens,
  checkMaturity,
  collectInfo,
  detectPackageManager,
  find,
  findConfigFile,
  formatMaturityReport,
  formatReport,
  actionableReport,
  getLocale,
  installRecovery,
  restoreInstall,
  HandEditedError,
  loadCatalog,
  loadCheckEnvironment,
  loadConfig,
  loadContext,
  parseLocale,
  parseValue,
  runCheckWith,
  setLocale,
  writeBaseline,
  type FindKind,
  type PotteryContext,
  type ReportFormat,
  type ThemeFile,
} from "@ptry/core";
import { caseFixture } from "./fixture.js";
import { runAdd, runInit } from "./init.js";
import { formatFind, formatInfo, formatJson } from "./lookup.js";
import { describeFeatures, describeItem, itemInfo, itemApi } from "./itemInfo.js";
import { formatVerify, playwrightCommands, resumeKey } from "./verify.js";
import { runSkills, skillSource } from "./skills.js";
import { t } from "./messages.js";

// The language has to be known before the commands are declared: their help text is localized.
// --lang wins over POTTERY_LANG and the system language (core detects those when nothing is set).
const langIndex = process.argv.findIndex((a) => a === "--lang" || a.startsWith("--lang="));
const langValue = langIndex < 0 ? undefined : process.argv[langIndex].startsWith("--lang=") ? process.argv[langIndex].slice(7) : process.argv[langIndex + 1];
if (langIndex >= 0) {
  const locale = parseLocale(langValue);
  if (!locale) {
    console.error(t().badLang(langValue ?? ""));
    process.exit(1);
  }
  setLocale(locale);
}
const m = t();

const cli = cac("pottery");
cli.option("--lang <lang>", m.langOption);

/** Design system dir: the configured one inside a product project, or the current dir inside a design system. */
async function systemDirFor(cwd: string): Promise<string> {
  if (findConfigFile(cwd)) return (await loadConfig(cwd)).systemDir;
  if (existsSync(resolve(cwd, "tokens/seeds.json"))) return cwd;
  throw new Error("No pottery.config.ts here and no tokens/seeds.json. Run inside a product project or a design system.");
}

cli
  .command("init", m.init.description)
  .option("--system <path>", m.init.system)
  .option("--package <name>", m.init.package)
  .option("--components <names>", m.init.components)
  .option("--examples", m.add.examples)
  .option("--preflight", m.init.preflight)
  .option("--existing", m.init.existing)
  .option("--no-skills", m.init.noSkills)
  .option("--hook", m.init.hook)
  .action(async (opts: { system?: string; package?: string; components?: string; examples?: boolean; existing?: boolean; preflight?: boolean; skills: boolean; hook?: boolean }) => {
    await runInit(process.cwd(), opts, version);
  });

cli
  .command("skills [action] [...names]", m.skills.description)
  .option("--dir <path>", m.skills.dir)
  .option("--overwrite", m.skills.overwrite)
  .option("--hook", m.skills.hook)
  .option("--dry-run", m.skills.dryRun)
  .option("--json", m.skills.json)
  .action(async (action: string | undefined, names: string[], opts: Parameters<typeof runSkills>[3]) => {
    runSkills(process.cwd(), action ?? "list", names, opts, version);
  });

cli
  .command("add [...names]", m.add.description)
  .option("--system <path>", m.add.system)
  .option("--overwrite", m.add.overwrite)
  .option("--dry-run", m.add.dryRun)
  .option("--expect <revision>", m.recovery.expect)
  .option("--json", m.add.json)
  .option("--minimal", m.add.minimal)
  .option("--with <features>", m.add.features)
  .option("--examples", m.add.examples)
  .option("--as <name>", m.add.as)
  .action(async (names: string[], opts: Parameters<typeof runAdd>[2]) => {
    await runAdd(process.cwd(), names, opts);
  });

cli
  .command("recovery", m.recovery.description)
  .option("--apply <id>", m.recovery.apply)
  .option("--json", m.recovery.json)
  .action((opts: { apply?: string; json?: boolean }) => {
    const root = process.cwd();
    const text = t().recovery;
    if (opts.apply !== undefined) {
      const result = restoreInstall(root, opts.apply);
      console.log(opts.json ? JSON.stringify(result, null, 2) : text.done(result.restored.length));
      return;
    }
    const operation = installRecovery(root);
    if (opts.json) return console.log(JSON.stringify(operation ?? null, null, 2));
    if (!operation) return console.log(text.empty);
    console.log(text[operation.state] + " · " + operation.scope + " · " + operation.at);
    for (const f of operation.files) console.log("  " + text[f.action] + "  " + f.path);
    console.log(text.limits);
    console.log(operation.conflicts.length ? text.blocked : "pnpm exec pottery recovery --apply " + operation.id);
  });

cli
  .command("check", m.check.description)
  .option("--format <format>", "text | json | sarif | github", { default: "text" })
  .option("--design", m.check.design)
  .option("--observation <mode>", m.check.observation)
  .option("--baseline", m.check.baseline)
  .option("--shrink-baseline", m.check.shrinkBaseline)
  .action(async (opts: { format: ReportFormat; design?: boolean; observation?: string; baseline?: boolean; shrinkBaseline?: boolean }) => {
    if (!["text", "json", "sarif", "github"].includes(opts.format)) throw new Error(m.check.badFormat(opts.format));
    const env = await loadCheckEnvironment(process.cwd());
    if (opts.observation !== undefined) {
      if (opts.observation !== "all" && opts.observation !== "legacy") throw new Error(m.check.observation);
      if (opts.baseline || opts.shrinkBaseline) throw new Error(m.check.previewOnly);
      env.config.drift.observation = opts.observation;
    }
    const report = runCheckWith(env);
    if (opts.baseline || opts.shrinkBaseline) {
      const file = writeBaseline(env.config.root, env.rules, report.findings, opts.shrinkBaseline);
      console.log(m.check.baselineWritten(file));
      return;
    }
    console.log(formatReport(opts.design ? report : actionableReport(report), opts.format));
    process.exitCode = report.summary.errors > 0 ? 1 : 0;
  });

cli
  .command("tokens <action>", m.tokens.description)
  .option("--force", m.tokens.force)
  .action(async (action: string, opts: { force?: boolean }) => {
    if (action !== "build" && action !== "check") throw new Error(m.unknownAction("tokens", action));
    const root = process.cwd();
    const config = findConfigFile(root) ? await loadConfig(root) : undefined;
    const pages = !!config && hasPageThemes(root);
    const state = usesProjectTheme(config) ? projectThemeState(config) : undefined;
    if (action === "check") {
      if (opts.force || (!state && !pages)) throw new Error(m.tokens.checkPackage);
      if (state === "missing-source") throw new Error(m.tokens.missingSource);
      if (state === "absent" && !pages) {
        console.log(m.tokens.noTheme);
        return;
      }
    }
    const files: ThemeFile[] = [];
    const failures: { theme?: string; foreground: string; background: string; mode: string; ratio: number; required: number; suggestion?: string }[] = [];
    let written: string[] = [];
    if (usesProjectTheme(config) && (state !== "absent" || !pages)) {
      let plan;
      try {
        plan = projectThemePlan(config, readProjectTokens(config.systemDir, config), opts.force);
      } catch (error) {
        if (error instanceof HandEditedError && !error.message.includes(PAGE_THEMES_CSS)) throw new Error(m.tokens.manualTheme);
        throw error;
      }
      files.push(...plan.files);
      failures.push(...plan.contrastFailures);
    } else if (!state && action === "build") {
      const result = buildTokens(config?.systemDir ?? await systemDirFor(root), { force: opts.force });
      written = result.files;
      failures.push(...result.contrastFailures);
    }
    // Planned after a linked design system is built, since a page holds what it changes against those tokens.
    const page = config && pages ? planPageThemes(config, readProjectTokens(config.systemDir, config), { force: opts.force }) : undefined;
    if (page) {
      failures.push(...page.contrastFailures);
      for (const file of page.files) if (!files.some((f) => f.abs === file.abs)) files.push(file);
    }
    if (action === "build" && !failures.length) applyThemePlan(files);
    if (action === "check" && files.length) {
      console.log(m.tokens.stale);
      process.exitCode = 1;
    }
    if (action === "check" && !files.length && !failures.length) console.log(m.tokens.current);
    for (const f of [...written, ...files.map((f) => f.display)]) console.log(`  ${f}`);
    if (page?.manualImport) console.log(m.tokens.manualImport(config!.styles.global, page.manualImport));
    if (page?.graphicContrast.length) console.log(m.tokens.graphicContrast([...new Set(page.graphicContrast.map((c) => c.theme))].join(", "), page.graphicContrast.length));
    if (failures.length) {
      console.log(m.tokens.contrastFailures);
      for (const c of failures) console.log(`  ${c.theme ? `${pageThemeFile(c.theme)}  ` : ""}${c.foreground} / ${c.background} (${c.mode}) ${c.ratio}:1 < ${c.required}:1${c.suggestion ? m.tokens.suggestion(c.foreground, c.mode, c.suggestion) : ""}`);
      process.exitCode = 1;
    }
  });

cli.command("registry <action>", m.registry.description).action(async (action: string) => {
  if (action !== "build") throw new Error(m.unknownAction("registry", action));
  const dir = await systemDirFor(process.cwd());
  const { index, written } = buildRegistry(dir);
  console.log(m.registry.built(index.version, index.items.length, index.effects?.length ?? 0, index.recipes?.length ?? 0, written.length));
});

cli
  .command("maturity [...names]", m.maturity.description)
  .option("--format <format>", "text | json", { default: "text" })
  .option("--all", m.maturity.all)
  .action(async (names: string[], opts: { format: string; all?: boolean }) => {
    if (!["text", "json"].includes(opts.format)) throw new Error(m.maturity.badFormat(opts.format));
    const dir = await systemDirFor(process.cwd());
    const report = await checkMaturity(dir, { only: names });
    console.log(opts.format === "json" ? JSON.stringify(report, null, 2) : formatMaturityReport(report, { all: opts.all }));
    // Experimental components may have findings. CI enforces each declared level.
    process.exitCode = report.summary.blocking > 0 ? 1 : 0;
  });

cli
  .command("dev", m.dev.description)
  .option("--port <port>", m.dev.port, { default: 4100 })
  .action(async (opts: { port: number }) => {
    const port = Number(opts.port);
    if (!Number.isInteger(port) || port < 1 || port > 65534) throw new Error(m.dev.badPort(opts.port));
    const { startDashboard } = await import("@ptry/dashboard");
    const server = await startDashboard({ root: process.cwd(), port });
    console.log(m.dev.dashboard(server.url));
    console.log(m.dev.preview(server.previewUrl));
    // Close both servers on Ctrl+C so Vite stops its watcher and child processes instead of orphaning them.
    // Writes are synchronous, so a signal is only handled between requests, never in the middle of one.
    let closing = false;
    const shutdown = () => {
      if (closing) process.exit(130); // a second Ctrl+C forces it
      closing = true;
      const force = setTimeout(() => process.exit(1), 3000);
      force.unref();
      server.close().then(
        () => process.exit(0),
        (error: unknown) => {
          console.error(error instanceof Error ? error.message : error);
          process.exit(1);
        },
      );
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  });

/** Context for info and find, or a clear stop when this is neither a product nor a design system. */
async function lookupContext(): Promise<PotteryContext> {
  const context = await loadContext(process.cwd());
  if (!context) throw new Error(m.info.noProject);
  return context;
}

cli
  .command("info [name]", m.info.description)
  .option("--json", m.info.json)
  .option("--values", m.info.values)
  .option("--brief", m.info.brief)
  .option("--api", m.info.api)
  .option("--spec", m.info.spec)
  .action(async (name: string | undefined, opts: { json?: boolean; values?: boolean; brief?: boolean; api?: boolean; spec?: boolean }) => {
    if (opts.api && (name === undefined || opts.spec || opts.values)) throw new Error(m.info.apiUsage);
    if (opts.spec && name === undefined) throw new Error(m.info.specComponent);
    const context = await lookupContext();
    if (name !== undefined) {
      if (opts.api) {
        const api = itemApi(context, String(name));
        console.log(opts.json ? JSON.stringify(api) : [api.description,
          ...(api.roles?.map(role => [role.export, role.from, role.when].filter(Boolean).join(" · ")) ?? []), ...Object.entries(api.props)
          .map(([symbol, props]) => symbol + "(" + props.join(", ") + ")"), ...describeFeatures(api)].join("\n"));
        return;
      }
      const info = itemInfo(context, String(name), opts);
      console.log(opts.json ? (opts.brief ? JSON.stringify(info) : formatJson(info)) : describeItem(info));
      return;
    }
    const commands = cli.commands.map((c) => ({ name: c.rawName, description: c.description }));
    const info = await collectInfo(context, { version, commands, values: opts.values, brief: opts.brief, skills: skillSource(version) });
    console.log(opts.json ? (opts.brief ? JSON.stringify(info) : formatJson(info)) : formatInfo(info));
  });

cli
  .command("find [...query]", m.find.description)
  .option("--kind <kind>", m.find.kind)
  .option("--limit <n>", m.find.limit, { default: 8 })
  .option("--value <value>", m.find.value)
  .option("--json", m.find.json)
  .action(async (query: string[], opts: { kind?: string; limit: number; value?: string | number; json?: boolean }) => {
    if (opts.kind !== undefined && !["token", "component", "effect", "recipe", "chunk"].includes(String(opts.kind))) throw new Error(m.find.badKind(String(opts.kind)));
    const limit = Number(opts.limit);
    if (!Number.isInteger(limit) || limit < 1) throw new Error(m.find.badLimit(opts.limit));
    // cac reads `--value 0.95` as a number; the lookup wants the text as written.
    const value = opts.value === undefined ? undefined : String(opts.value);
    const words = query.join(" ").trim();
    if (!words && value === undefined) throw new Error(m.find.needQuery);
    if (value !== undefined && !parseValue(value)) throw new Error(m.find.badValue(value));
    const catalog = loadCatalog(await lookupContext());
    const result = find(catalog, words, { kind: opts.kind as FindKind | undefined, limit, value, locale: getLocale() });
    console.log(opts.json ? formatJson(result) : formatFind(result));
  });

cli
  .command("build [...idea]", m.build.description)
  .option("--json", m.build.json)
  .action(async (idea: string[], opts: { json?: boolean }) => {
    const words = idea.join(" ").trim();
    if (!words) throw new Error(m.build.needIdea);
    const catalog = loadCatalog(await lookupContext());
    const result = find(catalog, words, { kind: "component", limit: 8, locale: getLocale() });
    console.log(opts.json ? formatJson({ idea: words, approach: { kind: "compose" }, components: result.hits.map(hit => ({ name: hit.id, description: hit.description, inspect: "pottery info " + hit.id + " --json --brief --spec" })) }) : formatFind(result));
  });

cli
  .command("verify [...targets]", m.verify.description)
  .option("--changed", m.verify.changed)
  .option("--plan", m.verify.plan)
  .option("--quick", m.verify.quick)
  .option("--case <id>", m.verify.caseHelp)
  .option("--fixture", m.verify.fixture)
  .option("--resume <key>", m.verify.resume)
  .option("--reuse <key>", m.verify.development)
  .option("--stress", m.verify.stress)
  .option("--base <ref>", m.verify.base)
  .option("--set <set>", m.verify.set, { default: "pr" })
  .option("--effect <name>", m.verify.effect)
  .option("--format <format>", "text | json", { default: "text" })
  .action(async (targets: string[], opts: { fixture?: boolean; case?: string; changed?: boolean; plan?: boolean; quick?: boolean; reuse?: string; resume?: string; stress?: boolean; base?: string; set: string; effect?: string; format: string }) => {
    if (opts.set !== "pr" && opts.set !== "full") throw new Error(m.verify.badSet(opts.set));
    if (opts.format !== "text" && opts.format !== "json") throw new Error(m.verify.badFormat(opts.format));
    const { runVerify, planVerify, VerifySetupError } = await import("@ptry/dashboard");
    const root = process.cwd();
    // Progress goes to stderr and only to a terminal, so piped JSON stays clean.
    const progress = !opts.plan && opts.format === "text" && process.stderr.isTTY ? (done: number, total: number) => process.stderr.write(`\r${m.verify.progress(done, total)}`) : undefined;
    if (opts.fixture && (!opts.case || targets.length || opts.changed || opts.base || opts.effect || opts.resume || opts.reuse))
      throw Error(m.verify.fixture);
    const fixture = opts.fixture && opts.case ? await caseFixture(root, opts.case) : undefined;
    if (fixture) console.error(m.verify.reference);
    let report;
    try {
      const args = { root: fixture?.root ?? root, targets, caseId: opts.case, stress: opts.stress, changed: opts.changed, base: opts.base, set: opts.set,
        quick: opts.quick, resume: resumeKey(process.argv.slice(2)), reuse: resumeKey(process.argv.slice(2), "--reuse"), effect: opts.effect } as const;
      if (opts.plan) {
        const plan = await planVerify(args);
        if (opts.format === "json") console.log(formatJson(fixture ? { ...plan, referenceOnly: true } : plan));
        else {
          const mib = (bytes: number) => Math.ceil(bytes / 1048576);
          console.log(m.verify.estimate(plan.selected, plan.available, plan.estimatedRuns, plan.unknown.length));
          console.log(m.verify.scope(plan.selection, plan.estimatedFresh, plan.estimatedReuse));
          if (plan.caseId) console.log(m.verify.focused(plan.caseId));
          for (const link of plan.caseLinks) for (const check of link.checks ?? []) {
            if (check.method === "unit") console.log(`${check.id} · ${check.file} · ${check.test}`);
          }
          console.log(m.verify.space(mib(plan.rawViewportBytes), plan.estimatedPngBytes === null ? null : mib(plan.estimatedPngBytes), plan.pngSamples));
          if (opts.quick && !plan.quick) console.log(m.verify.widened);
          if (plan.review.length) console.log(m.verify.dependencies(plan.review.length));
          if (plan.notChecked.length) console.log(m.verify.notChecked + ": " + plan.notChecked.join(", "));
          for (const item of plan.targets) console.log(`${item.conditions.length} × ${item.id}` +
            (plan.caseId ? " · " + item.conditions.join(" · ") : ""));
        }
        return;
      }
      report = await runVerify({ ...args, onProgress: progress });
    } catch (error) {
      if (!(error instanceof VerifySetupError)) throw error;
      const commands = playwrightCommands(detectPackageManager(root)?.name);
      const messages = {
        playwright: () => m.verify.needPlaywright(commands.add, commands.install),
        browser: () => m.verify.needBrowser(commands.install),
        git: () => m.verify.needGit,
        "no-targets": () => opts.case ? m.verify.noCase(opts.case) : m.verify.noTargets(error.detail),
        "no-conditions": () => m.verify.noConditions(error.detail),
        "no-effect": () => m.verify.noEffect(error.detail),
        options: () => error.detail === "--case" ? m.verify.caseHelp : m.verify.options(error.detail),
        inputs: () => m.verify.inputs,
      };
      throw new Error(messages[error.reason]());
    } finally {
      fixture?.dispose();
      if (progress) process.stderr.write("\r\x1b[K");
    }
    if (opts.format === "text" && opts.quick && !report.quick) console.log(m.verify.widened);
    console.log(opts.format === "json" ? formatJson(fixture ? { ...report, referenceOnly: true } : report) : formatVerify(report));
    process.exitCode = report.summary.errors > 0 ? 1 : 0;
  });

cli.help();
// From the package manifest (dist/index.js → ../package.json), so a release bump can't leave it behind.
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
cli.version(version);

try {
  const parsed = cli.parse(process.argv, { run: false });
  if (!cli.matchedCommand && parsed.args.length) throw new Error(m.unknownCommand(parsed.args[0]));
  if (cli.matchedCommand?.name === "verify" && resumeKey(process.argv.slice(2))?.trim() === "") {
    throw new Error(m.verify.options("empty-key"));
  }
  await cli.runMatchedCommand();
} catch (error) {
  if (error instanceof HandEditedError) console.error(error.message);
  else console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
