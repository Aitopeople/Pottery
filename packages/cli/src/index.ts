#!/usr/bin/env node
import { cac } from "cac";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildRegistry,
  buildTokens,
  findConfigFile,
  formatReport,
  HandEditedError,
  loadCheckEnvironment,
  loadConfig,
  runCheckWith,
  writeBaseline,
  type ReportFormat,
} from "@pottery/core";
import { runAdd, runInit } from "./init.js";

const cli = cac("pottery");

/** Design system dir: the configured one inside a product project, or the current dir inside a design system. */
async function systemDirFor(cwd: string): Promise<string> {
  if (findConfigFile(cwd)) return (await loadConfig(cwd)).systemDir;
  if (existsSync(resolve(cwd, "tokens/seeds.json"))) return cwd;
  throw new Error("No pottery.config.ts here and no tokens/seeds.json. Run inside a product project or a design system.");
}

cli
  .command("init", "정식 편입: 설정 파일, 파운데이션(토큰·global.css·cn), 선택한 컴포넌트를 설치한다")
  .option("--system <path>", "디자인 시스템 저장소 경로 (system.source)")
  .option("--package <name>", "디자인 시스템 패키지 이름 (system.package)")
  .option("--components <names>", "설치할 컴포넌트, 쉼표로 구분하거나 all")
  .option("--existing", "기존 제품이다 (첫 릴리스는 extract가 없어 신규 제품만 지원)")
  .action(async (opts: { system?: string; package?: string; components?: string; existing?: boolean }) => {
    await runInit(process.cwd(), opts);
  });

cli
  .command("add [...names]", "컴포넌트와 상태별 예제를 설치하고 pottery.lock에 기록한다")
  .option("--system <path>", "설정 파일이 없을 때(시험 도입) 쓸 디자인 시스템 경로")
  .option("--overwrite", "팀이 고친 파일도 덮어쓴다")
  .action(async (names: string[], opts: { system?: string; overwrite?: boolean }) => {
    await runAdd(process.cwd(), names, opts);
  });

cli
  .command("check", "Drift를 검사한다. error가 있으면 종료 코드 1")
  .option("--format <format>", "text | json | sarif | github", { default: "text" })
  .option("--baseline", "현재 Drift를 기준선으로 기록한다")
  .option("--shrink-baseline", "기준선 개수를 줄이기만 한다 (CI용)")
  .action(async (opts: { format: ReportFormat; baseline?: boolean; shrinkBaseline?: boolean }) => {
    if (!["text", "json", "sarif", "github"].includes(opts.format)) throw new Error(`--format은 text, json, sarif, github 중 하나다: ${opts.format}`);
    const env = await loadCheckEnvironment(process.cwd());
    const report = runCheckWith(env);
    if (opts.baseline || opts.shrinkBaseline) {
      const file = writeBaseline(env.config.root, env.rules, report.findings, opts.shrinkBaseline);
      console.log(`기준선을 기록했다: ${file}`);
      return;
    }
    console.log(formatReport(report, opts.format));
    process.exitCode = report.summary.errors > 0 ? 1 : 0;
  });

cli
  .command("tokens <action>", "tokens build: 토큰 원본에서 Primitive·Semantic JSON, Resolver, CSS 산출물을 만든다")
  .option("--force", "손으로 고친 생성물을 덮어쓴다")
  .action(async (action: string, opts: { force?: boolean }) => {
    if (action !== "build") throw new Error(`알 수 없는 동작: tokens ${action}. 지원: tokens build`);
    const dir = await systemDirFor(process.cwd());
    const result = buildTokens(dir, { force: opts.force });
    for (const f of result.files) console.log(`  ${f}`);
    if (result.contrastFailures.length) {
      console.log("\n대비 기준 미달:");
      for (const c of result.contrastFailures) console.log(`  ${c.foreground} / ${c.background} (${c.mode}) ${c.ratio}:1 < ${c.required}:1`);
      process.exitCode = 1;
    }
  });

cli.command("registry <action>", "registry build: 컴포넌트를 구현별 레지스트리 파일로 빌드한다 (디자인 시스템 저장소에서 실행)").action(async (action: string) => {
  if (action !== "build") throw new Error(`알 수 없는 동작: registry ${action}. 지원: registry build`);
  const dir = await systemDirFor(process.cwd());
  const { index, written } = buildRegistry(dir);
  console.log(`v${index.version}: 컴포넌트 ${index.items.length}개, 파일 ${written.length}개`);
});

cli
  .command("dev", "웹 대시보드를 127.0.0.1에서 실행한다")
  .option("--port <port>", "대시보드 포트", { default: 4100 })
  .action(async (opts: { port: number }) => {
    const port = Number(opts.port);
    if (!Number.isInteger(port) || port < 1 || port > 65534) throw new Error(`--port는 1–65534 사이 정수다: ${opts.port}`);
    const { startDashboard } = await import("@pottery/dashboard");
    const server = await startDashboard({ root: process.cwd(), port });
    console.log(`Pottery 대시보드: ${server.url}`);
    console.log(`미리보기 서버:    ${server.previewUrl}`);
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

cli.help();
cli.version("0.1.0");

try {
  const parsed = cli.parse(process.argv, { run: false });
  if (!cli.matchedCommand && parsed.args.length) throw new Error(`알 수 없는 명령: ${parsed.args[0]}. pottery --help로 명령을 본다`);
  await cli.runMatchedCommand();
} catch (error) {
  if (error instanceof HandEditedError) console.error(error.message);
  else console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
