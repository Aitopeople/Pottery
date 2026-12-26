import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { checkout, CONDITIONS, snapshot } from "./conditions.mjs";
import { arrangement, concentration, describe, overlapOf, prune, similarity, sourceUse, summarizeCondition, table } from "./metrics.mjs";
import { answers, promptFor, scenarios } from "./scenarios.mjs";

const box = (x, y, w, h, more = {}) => ({ tag: "div", kind: "group", size: 0, boxed: false, x, y, w, h, children: [], ...more });
const text = (x, y, w, h, size, tag = "p") => box(x, y, w, h, { tag, kind: "text", size });
const button = (x, y) => box(x, y, 120, 40, { tag: "button", kind: "control", action: true, filled: 0.7 });
const page = (children, h = 900) => ({ viewport: { width: 1440, height: 900 }, tree: box(0, 0, 1440, h, { children }) });

/** Title at the left, action at the right, three equal cards. */
const admin = (cards = 3) => page([
  box(80, 40, 1280, 60, { tag: "header", children: [text(80, 40, 400, 40, 28, "h1"), button(1240, 40)] }),
  box(80, 140, 1280, 700, { children: Array.from({ length: cards }, (_, i) => box(80 + i * 430, 140, 410, 300, { slot: "card", boxed: true, children: [text(100 + i * 430, 160, 300, 24, 16), text(100 + i * 430, 200, 300, 80, 14)] })) }),
]);
const poster = page([
  box(0, 0, 1440, 900, { children: [box(0, 0, 1440, 900, { tag: "canvas", kind: "media" }), text(720, 480, 640, 260, 140, "h1"), button(720, 780)] }),
  box(0, 900, 1440, 700, { children: [text(80, 960, 560, 400, 18), text(760, 960, 600, 200, 18)] }),
], 1600);

it("reads arrangement from where things are", () => {
  expect(arrangement([box(0, 0, 100, 50), box(120, 0, 100, 50)])).toBe("row");
  expect(arrangement([box(0, 0, 100, 50), box(0, 60, 100, 50)])).toBe("column");
  expect(arrangement([box(0, 0, 100, 100), box(10, 10, 50, 50)])).toBe("layers");
  expect(arrangement([box(0, 0, 100, 50), box(120, 0, 100, 50), box(0, 60, 100, 50), box(120, 60, 100, 50)])).toBe("grid");
});

it("ignores wrappers that change nothing a person sees", () => {
  const plain = admin();
  const wrapped = { ...plain, tree: box(0, 0, 1440, 900, { children: [box(0, 0, 1440, 900, { tag: "main", children: plain.tree.children })] }) };
  expect(prune(wrapped.tree).children).toHaveLength(2);
  expect(similarity(describe(plain), describe(wrapped)).layout).toBe(1);
});

it("tells one frame filled twice from two pages laid out for their content", () => {
  const same = similarity(describe(admin()), describe(admin()));
  const other = similarity(describe(admin()), describe(poster));
  expect(same).toEqual({ dom: 1, layout: 1, firstScreen: 1 });
  expect(other.dom).toBeLessThan(0.5);
  expect(other.layout).toBeLessThan(0.5);
  expect(other.firstScreen).toBeLessThan(0.3);
});

it("finds the usual frame, equal cards and where the title and action stand", () => {
  expect(describe(admin())).toMatchObject({ usualFrame: true, cards: 3, title: { zone: "top-left" }, action: { zone: "top-right" } });
  const bold = describe(poster);
  expect(bold).toMatchObject({ usualFrame: false, cards: 0, title: { zone: "bottom-right" }, action: { zone: "bottom-center" } });
  expect(bold.sections).toHaveLength(2);
  expect(bold.boxedShare).toBe(0);
  expect(describe(admin()).boxedShare).toBeCloseTo((3 * 410 * 300) / (1440 * 900));
});

it("takes the button that stands out as the action, and none where all are quiet", () => {
  const quiet = { ...button(80, 40), filled: 0.05, w: 400 };
  expect(describe(page([quiet, text(80, 200, 600, 60, 40, "h1"), button(1240, 500)])).action).toEqual({ zone: "middle-right" });
  expect(describe(page([quiet, text(80, 200, 600, 60, 40, "h1")])).action).toBeUndefined();
});

it("shares nothing between two empty lists", () => {
  expect(overlapOf([], [])).toBe(0);
  expect(overlapOf(["a", "a"], ["a"])).toBe(0.5);
  expect(concentration([])).toEqual({ top: undefined, share: undefined, counts: {} });
});

it("compares across jobs and repeats apart, and keeps failed runs in the success rate", () => {
  const run = (scenario, captured, more = {}) => ({ scenario, ok: true, stops: 1, page: describe(captured), source: { pageShell: false, templates: [] }, check: { errors: 0, warnings: 2 }, verify: { failed: false }, ...more });
  const summary = summarizeCondition([
    run("01", poster), run("01", poster), run("06", admin(), { source: { pageShell: true, templates: ["list-page"] }, verify: { failed: true } }),
    { scenario: "07", ok: false, stops: 0, check: { errors: 3, warnings: 0 } },
  ]);
  expect(summary).toMatchObject({ runs: 4, built: 0.75, stops: 0.75, repeat: { layout: 1 }, templates: { top: "list-page", share: 1 }, driftErrors: 0.75 });
  expect(summary.across.layout).toBeLessThan(0.5);
  expect(summary.pageShell).toBeCloseTo(1 / 3);
  expect(summary.verifyFailed).toBeCloseTo(1 / 3);
  expect(summary.closest[0].pages).toEqual(["01", "06"]);
});

it("leaves a dash where nothing was measured", () => {
  const out = table({ A: summarizeCondition([{ scenario: "01", ok: false, stops: 0 }]) });
  expect(out).toContain("| Page built | 0% |");
  expect(out).toContain("| Uses PageShell | – |");
  expect(out).toContain("| Verify failed | – |");
});

it("counts what a run's own files render, not what they only mention", () => {
  const files = { "src/pages/home.tsx": 'import { PageShell, PageShellHeader as Header } from "@/components/ui/page-shell";\nimport { Button } from "@/components/ui/button";\nexport const Home = () => <Button>PageShell</Button>;' };
  expect(sourceUse({ "src/pages/home.tsx": 'import { PageShell as Shell } from "@/components/ui/page-shell";\nexport const Home = () => <Shell />;' }).pageShell).toBe(true);
  expect(sourceUse(files, { components: { "list-page": { kind: "template" }, button: {} } })).toEqual({ pageShell: false, templates: ["list-page"], components: ["Button"] });
});

it("asks for twelve jobs without naming a layout, a part or a skill", () => {
  expect(scenarios).toHaveLength(12);
  expect(new Set(scenarios.map((s) => s.name)).size).toBe(12);
  for (const s of scenarios) {
    for (const said of [promptFor(s), s.en, ...answers(s)]) expect(said).not.toMatch(/pottery|PageShell|template|템플릿|스킬|카드|사이드바|그리드|grid|card|sidebar|layout|레이아웃/i);
    expect(s.job).toBeTruthy();
  }
});

it("changes one thing between neighboring conditions", () => {
  expect(CONDITIONS.A.paths).toEqual([]);
  expect(CONDITIONS.C.paths).toEqual(expect.arrayContaining(CONDITIONS.B.paths));
  expect(CONDITIONS.D.paths).toBeUndefined();
});

it("snapshots uncommitted work without touching the branch or the index, and mixes versions by path", () => {
  const dir = mkdtempSync(join(tmpdir(), "pottery-conditions-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  try {
    git("init", "-q");
    git("config", "user.name", "t");
    git("config", "user.email", "t@localhost");
    git("config", "core.autocrlf", "false");
    execFileSync(process.execPath, ["-e", "for (const d of ['skills','docs','.pottery']) require('fs').mkdirSync(d)"], { cwd: dir });
    writeFileSync(join(dir, "skills/a.md"), "old");
    writeFileSync(join(dir, "skills/gone.md"), "old");
    writeFileSync(join(dir, "docs/a.md"), "old");
    git("add", "-A");
    git("commit", "-qm", "base");
    const base = git("rev-parse", "HEAD");
    writeFileSync(join(dir, "skills/a.md"), "new");
    writeFileSync(join(dir, "skills/added.md"), "new");
    rmSync(join(dir, "skills/gone.md"));
    writeFileSync(join(dir, "docs/a.md"), "new");
    writeFileSync(join(dir, ".pottery/private.md"), "mine");
    const before = git("status", "--porcelain");
    const candidate = snapshot(dir);
    expect(snapshot(dir)).toBe(candidate);
    expect(git("status", "--porcelain")).toBe(before);
    expect(git("rev-parse", "HEAD")).toBe(base);
    expect(git("ls-tree", "-r", "--name-only", candidate).split("\n")).toEqual(["docs/a.md", "skills/a.md", "skills/added.md"]);
    expect(checkout(dir, join(dir, "../", `${dir.split(/[\\/]/).at(-1)}-b`), "B", { base, candidate })).toEqual(["skills/a.md", "skills/added.md", "skills/gone.md"]);
    expect(readFileSync(`${dir}-b/docs/a.md`, "utf8")).toBe("old");
  } finally {
    rmSync(`${dir}-b`, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});
