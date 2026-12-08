#!/usr/bin/env node
import { cac } from "cac";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildRegistry,
  buildTokens,
  checkMaturity,
  collectInfo,
  find,
  findConfigFile,
  formatMaturityReport,
  formatReport,
  getLocale,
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
} from "@ptry/core";
import { runAdd, runInit } from "./init.js";
import { formatFind, formatInfo, formatJson } from "./lookup.js";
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
  .option("--existing", m.init.existing)
  .action(async (opts: { system?: string; package?: string; components?: string; existing?: boolean }) => {
    await runInit(process.cwd(), opts);
  });

cli
  .command("add [...names]", m.add.description)
  .option("--system <path>", m.add.system)
  .option("--overwrite", m.add.overwrite)
  .action(async (names: string[], opts: { system?: string; overwrite?: boolean }) => {
    await runAdd(process.cwd(), names, opts);
  });

cli
  .command("check", m.check.description)
  .option("--format <format>", "text | json | sarif | github", { default: "text" })
  .option("--baseline", m.check.baseline)
  .option("--shrink-baseline", m.check.shrinkBaseline)
  .action(async (opts: { format: ReportFormat; baseline?: boolean; shrinkBaseline?: boolean }) => {
    if (!["text", "json", "sarif", "github"].includes(opts.format)) throw new Error(m.check.badFormat(opts.format));
    const env = await loadCheckEnvironment(process.cwd());
    const report = runCheckWith(env);
    if (opts.baseline || opts.shrinkBaseline) {
      const file = writeBaseline(env.config.root, env.rules, report.findings, opts.shrinkBaseline);
      console.log(m.check.baselineWritten(file));
      return;
    }
    console.log(formatReport(report, opts.format));
    process.exitCode = report.summary.errors > 0 ? 1 : 0;
  });

cli
  .command("tokens <action>", m.tokens.description)
  .option("--force", m.tokens.force)
  .action(async (action: string, opts: { force?: boolean }) => {
    if (action !== "build") throw new Error(m.unknownAction("tokens", action));
    const dir = await systemDirFor(process.cwd());
    const result = buildTokens(dir, { force: opts.force });
    for (const f of result.files) console.log(`  ${f}`);
    if (result.contrastFailures.length) {
      console.log(m.tokens.contrastFailures);
      for (const c of result.contrastFailures) console.log(`  ${c.foreground} / ${c.background} (${c.mode}) ${c.ratio}:1 < ${c.required}:1`);
      process.exitCode = 1;
    }
  });

cli.command("registry <action>", m.registry.description).action(async (action: string) => {
  if (action !== "build") throw new Error(m.unknownAction("registry", action));
  const dir = await systemDirFor(process.cwd());
  const { index, written } = buildRegistry(dir);
  console.log(m.registry.built(index.version, index.items.length, written.length));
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
    // Experimental components may fail gates; a component marked beta or stable may not.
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
  .command("info", m.info.description)
  .option("--json", m.info.json)
  .option("--values", m.info.values)
  .option("--brief", m.info.brief)
  .action(async (opts: { json?: boolean; values?: boolean; brief?: boolean }) => {
    const context = await lookupContext();
    const commands = cli.commands.map((c) => ({ name: c.rawName, description: c.description }));
    const info = await collectInfo(context, { version, commands, values: opts.values, brief: opts.brief });
    console.log(opts.json ? formatJson(info) : formatInfo(info));
  });

cli
  .command("find [...query]", m.find.description)
  .option("--kind <kind>", m.find.kind)
  .option("--limit <n>", m.find.limit, { default: 8 })
  .option("--value <value>", m.find.value)
  .option("--json", m.find.json)
  .action(async (query: string[], opts: { kind?: string; limit: number; value?: string | number; json?: boolean }) => {
    if (opts.kind !== undefined && opts.kind !== "token" && opts.kind !== "component") throw new Error(m.find.badKind(String(opts.kind)));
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

cli.help();
// From the package manifest (dist/index.js → ../package.json), so a release bump can't leave it behind.
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
cli.version(version);

try {
  const parsed = cli.parse(process.argv, { run: false });
  if (!cli.matchedCommand && parsed.args.length) throw new Error(m.unknownCommand(parsed.args[0]));
  await cli.runMatchedCommand();
} catch (error) {
  if (error instanceof HandEditedError) console.error(error.message);
  else console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
