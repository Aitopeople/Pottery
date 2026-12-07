import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import {
  buildRegistry,
  buildTokens,
  findConfigFile,
  installComponents,
  loadConfig,
  readRegistryIndex,
  resolveConfig,
  toPosix,
  type InstallResult,
  type PotteryConfig,
} from "@pottery/core";

function configSource(config: PotteryConfig, minimal: boolean): string {
  const system = config.system.source ? `{ source: ${JSON.stringify(config.system.source)} }` : `{ package: ${JSON.stringify(config.system.package)} }`;
  const lines = [
    'import type { PotteryConfig } from "@pottery/core";',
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

function report(root: string, result: InstallResult): void {
  for (const c of result.installed) console.log(`  + ${c.name}${c.files.length ? `  (${c.files.join(", ")})` : ""}`);
  for (const s of result.skipped) console.log(`  ! ${s.name}${s.file ? ` ${s.file}` : ""}: ${s.reason}`);
  if (result.dependencies.length) console.log(`\n필요한 패키지를 설치한다:\n  pnpm add ${result.dependencies.join(" ")}`);
  console.log(`\npottery.lock: ${toPosix(relative(process.cwd(), join(root, "pottery.lock"))) || "pottery.lock"}`);
}

export async function runInit(
  root: string,
  opts: { system?: string; package?: string; components?: string; existing?: boolean },
): Promise<void> {
  if (opts.existing) {
    throw new Error(
      "첫 릴리스의 init은 신규 제품만 지원한다. 기존 제품은 `pottery check`(진단)와 `pottery add`(시험 도입)를 쓴다. 기존 제품 편입은 extract가 들어오는 릴리스에서 지원한다.",
    );
  }
  const created: string[] = [];
  const existingConfig = findConfigFile(root);
  if (!existingConfig) {
    if (!opts.system && !opts.package) throw new Error("--system <path> 또는 --package <name>으로 디자인 시스템을 지정한다");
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
      "    word-break: keep-all; /* 한국어는 어절 단위로 줄바꿈한다 */",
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
        "// Pottery 미리보기 설정: 전역 스타일과 Provider를 여기서 감싼다.",
        "// .storybook/preview가 있으면 그 decorators를 대신 쓴다.",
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

  for (const f of created) console.log(`  생성 ${toPosix(relative(root, f))}`);
  report(root, result);
  console.log("\ntsconfig의 paths에 \"@/*\": [\"./src/*\"], Vite에 같은 alias가 있어야 한다.");
}

export async function runAdd(root: string, names: string[], opts: { system?: string; overwrite?: boolean }): Promise<void> {
  if (names.length === 0) throw new Error("설치할 컴포넌트 이름을 지정한다. 예: pottery add button table");
  let config;
  if (findConfigFile(root)) config = await loadConfig(root);
  else {
    // Trial adoption: no init. Write the minimal config and take the team token package as is.
    if (!opts.system) throw new Error("설정 파일이 없다. 시험 도입은 --system <디자인 시스템 경로>를 함께 준다");
    const raw: PotteryConfig = { system: { source: opts.system } };
    writeFileSync(join(root, "pottery.config.ts"), configSource(raw, true));
    console.log("  생성 pottery.config.ts (시험 도입용 최소 설정)");
    config = resolveConfig(root, raw);
  }
  ensureSystemBuilt(config.systemDir);
  report(root, installComponents(config, names, { overwrite: opts.overwrite }));
}
