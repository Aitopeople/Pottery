import { getLocale, type Locale } from "@pottery/core";

const en = {
  langOption: "Output language: en | ko (default: POTTERY_LANG, then the system language)",
  badLang: (value: string) => `--lang must be en or ko: ${value}`,
  init: {
    description: "Adopt the design system: config file, foundations (tokens, global.css, cn) and the chosen components",
    system: "Path to the design system repository (system.source)",
    package: "Design system package name (system.package)",
    components: "Components to install, comma-separated, or all",
    existing: "This is an existing product (the first release only supports new products; extract comes later)",
    existingUnsupported:
      "init in the first release supports new products only. For an existing product, use `pottery check` (diagnose) and `pottery add` (trial adoption). Adopting existing products arrives with extract in a later release.",
    needSystem: "Name the design system with --system <path> or --package <name>",
    created: (file: string) => `  created ${file}`,
    pathsHint: '\ntsconfig paths needs "@/*": ["./src/*"], and Vite the same alias.',
    globalCssComment: "/* Wrap Korean (and other CJK) text at word boundaries */",
    previewComment: [
      "// Pottery preview setup: wrap global styles and providers here.",
      "// If .storybook/preview exists, its decorators are used instead.",
    ],
  },
  add: {
    description: "Install components with their state stories and record them in pottery.lock",
    system: "Design system path to use when there is no config file (trial adoption)",
    overwrite: "Overwrite files the team has edited too",
    needNames: "Name the components to install. Example: pottery add button table",
    noConfig: "No config file. For trial adoption, also pass --system <design system path>",
    createdTrialConfig: "  created pottery.config.ts (minimal config for trial adoption)",
    dependencies: (list: string) => `\nInstall the packages they need:\n  pnpm add ${list}`,
  },
  check: {
    description: "Check for Drift. Exits with code 1 when there are errors",
    baseline: "Record the current Drift as the baseline",
    shrinkBaseline: "Only lower baseline counts (for CI)",
    badFormat: (value: string) => `--format must be one of text, json, sarif, github: ${value}`,
    baselineWritten: (file: string) => `Baseline written: ${file}`,
  },
  tokens: {
    description: "tokens build: generate Primitive and Semantic JSON, the resolver and CSS from the token source",
    force: "Overwrite generated files that were edited by hand",
    contrastFailures: "\nBelow the contrast requirement:",
  },
  registry: {
    description: "registry build: build components into per-implementation registry files (run in the design system repository)",
    built: (version: string, components: number, files: number) => `v${version}: ${components} components, ${files} files`,
  },
  maturity: {
    description: "Check components against the experimental → beta gates (MATURITY.md). Exits with code 1 when a beta or stable component fails",
    all: "Also list components that pass, and mark the ones whose design review is pending",
    badFormat: (value: string) => `--format must be text or json: ${value}`,
  },
  dev: {
    description: "Run the web dashboard on 127.0.0.1",
    port: "Dashboard port",
    badPort: (value: unknown) => `--port must be an integer from 1 to 65534: ${String(value)}`,
    dashboard: (url: string) => `Pottery dashboard: ${url}`,
    preview: (url: string) => `Preview server:    ${url}`,
  },
  unknownAction: (command: string, action: string) => `Unknown action: ${command} ${action}. Supported: ${command} build`,
  unknownCommand: (name: string) => `Unknown command: ${name}. See pottery --help for commands`,
};

type Widen<T> = T extends string ? string : T extends readonly string[] ? string[] : T extends (...args: infer A) => infer R ? (...args: A) => R : { [K in keyof T]: Widen<T[K]> };
type CliMessages = Widen<typeof en>;

const ko: CliMessages = {
  langOption: "출력 언어: en | ko (기본: POTTERY_LANG, 없으면 시스템 언어)",
  badLang: (value) => `--lang은 en 또는 ko다: ${value}`,
  init: {
    description: "정식 편입: 설정 파일, 파운데이션(토큰·global.css·cn), 선택한 컴포넌트를 설치한다",
    system: "디자인 시스템 저장소 경로 (system.source)",
    package: "디자인 시스템 패키지 이름 (system.package)",
    components: "설치할 컴포넌트, 쉼표로 구분하거나 all",
    existing: "기존 제품이다 (첫 릴리스는 extract가 없어 신규 제품만 지원)",
    existingUnsupported:
      "첫 릴리스의 init은 신규 제품만 지원한다. 기존 제품은 `pottery check`(진단)와 `pottery add`(시험 도입)를 쓴다. 기존 제품 편입은 extract가 들어오는 릴리스에서 지원한다.",
    needSystem: "--system <path> 또는 --package <name>으로 디자인 시스템을 지정한다",
    created: (file) => `  생성 ${file}`,
    pathsHint: '\ntsconfig의 paths에 "@/*": ["./src/*"], Vite에 같은 alias가 있어야 한다.',
    globalCssComment: "/* 한국어는 어절 단위로 줄바꿈한다 */",
    previewComment: ["// Pottery 미리보기 설정: 전역 스타일과 Provider를 여기서 감싼다.", "// .storybook/preview가 있으면 그 decorators를 대신 쓴다."],
  },
  add: {
    description: "컴포넌트와 상태별 예제를 설치하고 pottery.lock에 기록한다",
    system: "설정 파일이 없을 때(시험 도입) 쓸 디자인 시스템 경로",
    overwrite: "팀이 고친 파일도 덮어쓴다",
    needNames: "설치할 컴포넌트 이름을 지정한다. 예: pottery add button table",
    noConfig: "설정 파일이 없다. 시험 도입은 --system <디자인 시스템 경로>를 함께 준다",
    createdTrialConfig: "  생성 pottery.config.ts (시험 도입용 최소 설정)",
    dependencies: (list) => `\n필요한 패키지를 설치한다:\n  pnpm add ${list}`,
  },
  check: {
    description: "Drift를 검사한다. error가 있으면 종료 코드 1",
    baseline: "현재 Drift를 기준선으로 기록한다",
    shrinkBaseline: "기준선 개수를 줄이기만 한다 (CI용)",
    badFormat: (value) => `--format은 text, json, sarif, github 중 하나다: ${value}`,
    baselineWritten: (file) => `기준선을 기록했다: ${file}`,
  },
  tokens: {
    description: "tokens build: 토큰 원본에서 Primitive·Semantic JSON, Resolver, CSS 산출물을 만든다",
    force: "손으로 고친 생성물을 덮어쓴다",
    contrastFailures: "\n대비 기준 미달:",
  },
  registry: {
    description: "registry build: 컴포넌트를 구현별 레지스트리 파일로 빌드한다 (디자인 시스템 저장소에서 실행)",
    built: (version, components, files) => `v${version}: 컴포넌트 ${components}개, 파일 ${files}개`,
  },
  maturity: {
    description: "컴포넌트를 experimental → beta 기준(MATURITY.md)으로 검사한다. beta·stable 컴포넌트가 기준에 못 미치면 종료 코드 1",
    all: "통과한 컴포넌트도 보여 주고, 디자인 리뷰 대기 중인 컴포넌트를 표시한다",
    badFormat: (value) => `--format은 text 또는 json이다: ${value}`,
  },
  dev: {
    description: "웹 대시보드를 127.0.0.1에서 실행한다",
    port: "대시보드 포트",
    badPort: (value) => `--port는 1–65534 사이 정수다: ${String(value)}`,
    dashboard: (url) => `Pottery 대시보드: ${url}`,
    preview: (url) => `미리보기 서버:    ${url}`,
  },
  unknownAction: (command, action) => `알 수 없는 동작: ${command} ${action}. 지원: ${command} build`,
  unknownCommand: (name) => `알 수 없는 명령: ${name}. pottery --help로 명령을 본다`,
};

const catalogs: Record<Locale, CliMessages> = { en, ko };

export const t = (): CliMessages => catalogs[getLocale()];
