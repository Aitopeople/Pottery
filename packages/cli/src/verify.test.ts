import { setLocale } from "@ptry/core";
import type { VerifyReport } from "@ptry/dashboard";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { formatVerify, playwrightCommands } from "./verify.js";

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
      measured: { msPerFrame: 14.2, baselineMs: 1.4, ratio: 10.1, declared: "T1", tier: "T1", compileMs: 41 },
    },
  ],
  output: ".pottery/cache/verify",
  summary: { targets: 2, runs: 6, errors: 1, warnings: 3 },
};

describe("formatVerify", () => {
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
  const measured = { msPerFrame: 15.7, baselineMs: 1.2, ratio: 13.1, declared: "T1", tier: "T1" as const, compileMs: 4 };

  it("shows compile errors, the measured tier beside the declared one, the filmstrips, then everything else", () => {
    const report = effect(
      {
        Default: [],
        Heavy: [
          { kind: "effect-tier", severity: "warn", message: "canvas effect-1 is declared T1 but measures T2: 41.3× the baseline gradient (49.6 ms a frame at 1280×720 on SwiftShader)", nodes: ["effect-1"] },
          { kind: "axe", severity: "error", rule: "color-contrast", message: "Low contrast", nodes: ["h1"] },
        ],
        Paper: [],
        Broken: [{ kind: "effect-compile", severity: "error", message: "canvas effect-1 did not compile (ink-bloom / base:9): 'undefinedColor' : no matching overloaded function found", nodes: ["effect-1"] }],
      },
      [
        strip("Default", measured),
        strip("Heavy", { ...measured, msPerFrame: 49.6, ratio: 41.3, tier: "T2" }),
        strip("Paper", { ...measured, msPerFrame: 30.2, ratio: 25.8, declared: "T0", tier: "T0" }),
        strip("Broken", { msPerFrame: null, baselineMs: null, ratio: null, declared: null, tier: null, compileMs: null }),
      ],
    );
    expect(formatVerify(report).split("\n")).toEqual([
      "pottery verify --effect ink-bloom: 4 stories × 4 conditions = 16 runs",
      "Conditions: baseline, viewport:360 input:touch, colorScheme:dark, motion:reduce",
      "",
      "Compile",
      `  ✓ ${file}::Default  every program compiled`,
      `  ✓ ${file}::Heavy  every program compiled`,
      `  ✓ ${file}::Paper  every program compiled`,
      `  ✗ ${file}::Broken`,
      "    error  effect-compile  canvas effect-1 did not compile (ink-bloom / base:9): 'undefinedColor' : no matching overloaded function found  effect-1",
      "           every condition",
      "",
      "Tier",
      `  ✓ ${file}::Default  declared T1, measured T1: 13.1× the baseline gradient (15.7 ms a frame at 1280×720)`,
      `  ! ${file}::Heavy  declared T1, measured T2: 41.3× the baseline gradient (49.6 ms a frame at 1280×720)`,
      "    warn   effect-tier  canvas effect-1 is declared T1 but measures T2: 41.3× the baseline gradient (49.6 ms a frame at 1280×720 on SwiftShader)  effect-1",
      "           baseline",
      `  ✓ ${file}::Paper  declared T0, drawn once: that frame is 25.8× the baseline gradient (30.2 ms at 1280×720)`,
      `  – ${file}::Broken  not measured`,
      "",
      "Filmstrip",
      "  .pottery/verify/ink-bloom_Default/filmstrip.png",
      "  .pottery/verify/ink-bloom_Heavy/filmstrip.png",
      "  .pottery/verify/ink-bloom_Paper/filmstrip.png",
      "  .pottery/verify/ink-bloom_Broken/filmstrip.png",
      "",
      "Other findings",
      `  ✓ ${file}::Default  no findings`,
      `  ✗ ${file}::Heavy`,
      "    error  axe color-contrast  Low contrast  h1",
      "           baseline",
      `  ✓ ${file}::Paper  no findings`,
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
    expect(text).toContain(`  ✓ ${file}::Default  선언 T1, 실측 T1: 기준 그라디언트의 13.1배(1280×720에서 프레임당 15.7ms)`);
    expect(text).toContain(`  ✓ ${file}::Paper  선언 T0, 한 번만 그린다: 그 한 프레임이 기준 그라디언트의 25.8배(1280×720에서 30.2ms)`);
    expect(text).toContain("효과가 맞다고 말하기 전에 필름스트립을 하나씩 본다.");
  });
});

describe("playwrightCommands", () => {
  it("follows the package manager, pnpm by default", () => {
    expect(playwrightCommands("npm")).toEqual({ add: "npm install -D playwright", install: "npx playwright install chromium" });
    expect(playwrightCommands(undefined).add).toBe("pnpm add -D playwright");
  });
});
