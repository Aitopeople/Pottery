import { setLocale } from "@ptry/core";
import type { VerifyReport } from "@ptry/dashboard";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { formatVerify, playwrightCommands, resumeKey } from "./verify.js";

beforeEach(() => setLocale("en"));
afterEach(() => setLocale("en"));

const report: VerifyReport = {
  root: "/project",
  set: "pr",
  conditions: ["baseline", "colorScheme:dark", "lang:ko"],
  onlyFor: { immersive: ["gpu:none", "cpu:slow"] },
  notChecked: ["input:keyboard"],
  targets: ["a.stories.tsx::Clean", "b.stories.tsx::Dark"],
  runs: [
    ...["baseline", "colorScheme:dark", "lang:ko"].map((condition) => ({ target: "a.stories.tsx::Clean", file: "a.stories.tsx", condition, screenshot: "x.png", findings: [] })),
    ...["baseline", "colorScheme:dark", "lang:ko"].map((condition) => ({
      target: "b.stories.tsx::Dark",
      file: "b.stories.tsx",
      condition,
      screenshot: "y.png",
      findings: [
        { kind: "console" as const, severity: "warn" as const, message: "key warning" },
        ...(condition === "colorScheme:dark" ? [{ kind: "axe" as const, severity: "error" as const, rule: "color-contrast", message: "Low contrast", nodes: [".badge"] }] : []),
      ],
    })),
  ],
  filmstrips: [
    {
      target: "b.stories.tsx::Dark",
      png: ".pottery/verify/b.stories.tsx_Dark/filmstrip.png",
      json: ".pottery/verify/b.stories.tsx_Dark/filmstrip.json",
      measured: { msPerFrame: 14.2, baselineMs: 1.4, ratio: 10.1, q1: 9.8, q3: 10.5, pairs: 100, ceiling: 16, band: "within", declared: "T1", tier: "T1", compileMs: 41 },
    },
  ],
  output: ".pottery/cache/verify",
  summary: { targets: 2, runs: 6, errors: 1, warnings: 3 },
};

it("keeps numeric checkpoint revisions distinct and ignores arguments after --", () => {
  expect(resumeKey(["verify", "--resume", "00123"])).toBe("00123");
  expect(resumeKey(["verify", "--reuse", "00123"], "--reuse")).toBe("00123");
  expect(resumeKey(["verify", "--reuse=a", "--reuse=b"], "--reuse")).toBe("");
  expect(resumeKey(["verify", "--resume=123"])).toBe("123");
  expect(resumeKey(["verify", "--resume=1", "--resume=2"])).toBe("");
  expect(resumeKey(["verify", "--resume", "--plan"])).toBe("");
  expect(resumeKey(["verify", "--resume="])).toBe("");
  expect(resumeKey(["verify", "--", "--resume", "12"])).toBeUndefined();
});

describe("formatVerify", () => {
  it("separates optional observations from failures in both languages", () => {
    const snapshot = { ...report, summary: { ...report.summary, observations: 4 } };
    expect(formatVerify(snapshot)).toContain("Root font observations 4");
    setLocale("ko");
    expect(formatVerify(snapshot)).toContain("루트 글자 확대 관측 4건");
  });
  it("separates reused evidence from new renders in both languages", () => {
    const resumed = { ...report, reuse: { rendered: 2, reused: 4 } };
    expect(formatVerify(resumed)).toContain("Fresh renders 2 · reused 4");
    setLocale("ko");
    expect(formatVerify(resumed)).toContain("신규 렌더링 2회 · 재사용 4회");
  });
  it("counts extra runs separately when only some stories have a tag", () => {
    const mixed = { ...report, summary: { ...report.summary, runs: 7 } };
    expect(formatVerify(mixed)).toContain("2 targets × 3 conditions + 1 tagged run = 7 runs");
    setLocale("ko");
    expect(formatVerify(mixed)).toContain("대상 2개 × 조건 3개 + 태그 추가 1회 = 7회");
  });

  it("does not mark a selected story with zero executed conditions as clean", () => {
    const unrun = report.targets[0];
    const partial = {
      ...report, runs: report.runs.filter(run => run.target !== unrun),
      coverage: { available: 5, selected: 2, outsideSelection: 3, untested: [unrun], conditions: [],
        review: [{ file: "x.ts", reason: "dynamic" }], shared: false },
    };
    const text = formatVerify(partial);
    expect(text).not.toContain("✓ " + unrun);
    expect(text).toContain("No condition ran");
    expect(text).toContain("1 uncertain import");
    setLocale("ko");
    expect(formatVerify(partial)).toContain("실행한 조건 없음");
  });

  it("prints a finding once with the conditions it appeared under, errors first", () => {
    const text = formatVerify(report);
    expect(text).toContain("2 targets × 3 conditions = 6 runs");
    expect(text).toContain("Stories tagged immersive also: gpu:none, cpu:slow");
    expect(text).toContain("Not checked: input:keyboard");
    expect(text).toContain("✓ a.stories.tsx::Clean  no findings");
    const lines = text.split("\n");
    const start = lines.indexOf("✗ b.stories.tsx::Dark");
    expect(lines.slice(start + 1, start + 5)).toEqual([
      "  error  axe color-contrast  Low contrast  .badge",
      "         colorScheme:dark",
      "  warn   console  key warning",
      "         every condition",
    ]);
    expect(text).toContain("1 errors, 3 warnings");
    expect(text).toContain("Filmstrips of immersive stories (stills over time and scroll, with filmstrip.json beside each): .pottery/verify/b.stories.tsx_Dark/filmstrip.png");
  });

  it("speaks Korean", () => {
    setLocale("ko");
    const text = formatVerify(report);
    expect(text).toContain("대상 2개 × 조건 3개 = 6회");
    expect(text).toContain("모든 조건");
    expect(text).toContain("immersive 태그가 붙은 스토리는 추가로: gpu:none, cpu:slow");
    expect(text).toContain("확인 안 함: input:keyboard");
  });
});

describe("formatVerify for --effect", () => {
  const file = "src/components/ui/effects/ink-bloom.stories.tsx";
  const conditions = ["baseline", "viewport:360 input:touch", "colorScheme:dark", "motion:reduce"];
  const strip = (name: string, measured: VerifyReport["filmstrips"][number]["measured"]) => ({
    target: `${file}::${name}`,
    png: `.pottery/verify/ink-bloom_${name}/filmstrip.png`,
    json: `.pottery/verify/ink-bloom_${name}/filmstrip.json`,
    measured,
  });
  const effect = (findings: Record<string, VerifyReport["runs"][number]["findings"]>, filmstrips: VerifyReport["filmstrips"]): VerifyReport => {
    const targets = Object.keys(findings).map((name) => `${file}::${name}`);
    const runs = Object.entries(findings).flatMap(([name, found]) =>
      conditions.map((condition) => ({ target: `${file}::${name}`, file, condition, screenshot: "x.png", findings: condition === "baseline" ? found : found.filter((f) => f.kind === "effect-compile") })),
    );
    const all = runs.flatMap((r) => r.findings);
    return {
      root: "/project",
      set: "pr",
      effect: "ink-bloom",
      conditions,
      onlyFor: {},
      notChecked: [],
      targets,
      runs,
      filmstrips,
      output: ".pottery/cache/verify",
      summary: { targets: targets.length, runs: runs.length, errors: all.filter((f) => f.severity === "error").length, warnings: all.filter((f) => f.severity === "warn").length },
    };
  };
  const measured = { msPerFrame: 15.7, baselineMs: 1.2, ratio: 13.1, q1: 12.4, q3: 13.9, pairs: 100, ceiling: 16 as number | null, band: "within" as "within" | "edge" | "over", declared: "T1", tier: "T1" as const, compileMs: 4 };

  it("shows compile errors, the measured tier beside the declared one, the filmstrips, then everything else", () => {
    const report = effect(
      {
        Default: [],
        Heavy: [
          { kind: "effect-tier", severity: "warn", message: "canvas effect-1 costs 41.3× the baseline pass (quartiles 40.2–42.8; 49.6 ms a frame at 1280×720 on SwiftShader); its layers' budget allows 16×", nodes: ["effect-1"] },
          { kind: "axe", severity: "error", rule: "color-contrast", message: "Low contrast", nodes: ["h1"] },
        ],
        Paper: [],
        Edge: [],
        Broken: [{ kind: "effect-compile", severity: "error", message: "canvas effect-1 did not compile (ink-bloom / base:9): 'undefinedColor' : no matching overloaded function found", nodes: ["effect-1"] }],
      },
      [
        strip("Default", measured),
        strip("Heavy", { ...measured, msPerFrame: 49.6, ratio: 41.3, q1: 40.2, q3: 42.8, band: "over", tier: "T2" }),
        strip("Paper", { ...measured, msPerFrame: 30.2, ratio: 25.8, declared: "T0", tier: "T0" }),
        strip("Edge", { ...measured, ratio: 17.2, q1: 15.6, q3: 18.4, band: "edge" }),
        strip("Broken", { msPerFrame: null, baselineMs: null, ratio: null, q1: null, q3: null, pairs: 0, ceiling: null, band: null, declared: null, tier: null, compileMs: null }),
      ],
    );
    expect(formatVerify(report).split("\n")).toEqual([
      "pottery verify --effect ink-bloom: 5 stories × 4 conditions = 20 runs",
      "Conditions: baseline, viewport:360 input:touch, colorScheme:dark, motion:reduce",
      "",
      "Compile",
      `  ✓ ${file}::Default  every program compiled`,
      `  ✓ ${file}::Heavy  every program compiled`,
      `  ✓ ${file}::Paper  every program compiled`,
      `  ✓ ${file}::Edge  every program compiled`,
      `  ✗ ${file}::Broken`,
      "    error  effect-compile  canvas effect-1 did not compile (ink-bloom / base:9): 'undefinedColor' : no matching overloaded function found  effect-1",
      "           every condition",
      "",
      "Tier",
      `  ✓ ${file}::Default  declared T1, measured T1: 13.1× the baseline pass (quartiles 12.4–13.9); its budget allows 16×`,
      `  ! ${file}::Heavy  declared T1, measured T2: 41.3× the baseline pass (quartiles 40.2–42.8); its budget allows 16×`,
      "    warn   effect-tier  canvas effect-1 costs 41.3× the baseline pass (quartiles 40.2–42.8; 49.6 ms a frame at 1280×720 on SwiftShader); its layers' budget allows 16×  effect-1",
      "           baseline",
      `  ✓ ${file}::Paper  declared T0, drawn once: that frame is 25.8× the baseline pass (30.2 ms at 1280×720)`,
      `  ✓ ${file}::Edge  declared T1, measured T1: 17.2× the baseline pass (quartiles 15.6–18.4); its budget allows 16× (at the edge: no more than a quarter over, not a warning)`,
      `  – ${file}::Broken  not measured`,
      "",
      "Filmstrip",
      "  .pottery/verify/ink-bloom_Default/filmstrip.png",
      "  .pottery/verify/ink-bloom_Heavy/filmstrip.png",
      "  .pottery/verify/ink-bloom_Paper/filmstrip.png",
      "  .pottery/verify/ink-bloom_Edge/filmstrip.png",
      "  .pottery/verify/ink-bloom_Broken/filmstrip.png",
      "",
      "Other findings",
      `  ✓ ${file}::Default  no findings`,
      `  ✗ ${file}::Heavy`,
      "    error  axe color-contrast  Low contrast  h1",
      "           baseline",
      `  ✓ ${file}::Paper  no findings`,
      `  ✓ ${file}::Edge  no findings`,
      `  ✓ ${file}::Broken  no findings`,
      "",
      "5 errors, 1 warnings",
      "Screenshots and report.json: .pottery/cache/verify",
      "Look at each filmstrip before saying the effect is right: a clean run proves only what is listed above.",
    ]);
  });

  it("speaks Korean", () => {
    setLocale("ko");
    const text = formatVerify(effect({ Default: [], Paper: [] }, [strip("Default", measured), strip("Paper", { ...measured, msPerFrame: 30.2, ratio: 25.8, declared: "T0", tier: "T0" })]));
    expect(text).toContain("pottery verify --effect ink-bloom: 스토리 2개 × 조건 4개 = 8회");
    expect(text).toContain(`  ✓ ${file}::Default  모든 프로그램이 컴파일됐다`);
    expect(text).toContain(`  ✓ ${file}::Default  선언 T1, 실측 T1: 기준 패스의 13.1배(사분위 12.4–13.9). 예산이 허용하는 것은 16배`);
    expect(text).toContain(`  ✓ ${file}::Paper  선언 T0, 한 번만 그린다: 그 한 프레임이 기준 패스의 25.8배(1280×720에서 30.2ms)`);
    expect(text).toContain("효과가 맞다고 말하기 전에 필름스트립을 하나씩 본다.");
  });
});

describe("playwrightCommands", () => {
  it("follows the package manager, pnpm by default", () => {
    expect(playwrightCommands("npm")).toEqual({ add: "npm install -D playwright", install: "npx playwright install chromium" });
    expect(playwrightCommands(undefined).add).toBe("pnpm add -D playwright");
  });
});
