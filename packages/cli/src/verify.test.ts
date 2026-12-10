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

describe("playwrightCommands", () => {
  it("follows the package manager, pnpm by default", () => {
    expect(playwrightCommands("npm")).toEqual({ add: "npm install -D playwright", install: "npx playwright install chromium" });
    expect(playwrightCommands(undefined).add).toBe("pnpm add -D playwright");
  });
});
