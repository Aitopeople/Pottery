import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { buildRegistry, setLocale } from "@ptry/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runAdd } from "./init.js";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  setLocale("en");
  vi.restoreAllMocks();
});

const empty = () => {
  const dir = mkdtempSync(join(tmpdir(), "pottery-add-"));
  dirs.push(dir);
  return dir;
};

const write = (file: string, content: string) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};

/** A built design system with `utils` and a `button`, and what `runAdd` prints. */
function system() {
  const root = empty();
  write(join(root, "package.json"), JSON.stringify({ name: "ds", version: "1.0.0" }));
  write(join(root, "dist/tokens.css"), "");
  const item = (name: string, type: string, files: Record<string, string>, exports: string[]) => {
    for (const [file, content] of Object.entries(files)) write(join(root, "components", name, file), content);
    write(
      join(root, "components", name, "registry-item.json"),
      JSON.stringify({
        name,
        title: name,
        description: `The ${name} component`,
        registryDependencies: name === "utils" ? [] : ["utils"],
        files: Object.keys(files).map((file) => ({ path: file, target: file, type: file.includes(".stories.") ? "registry:example" : type })),
        meta: { owner: "@ds", maturity: { "base-ui": "beta" }, exports },
      }),
    );
  };
  item("utils", "registry:lib", { "utils.ts": "export const cn = (...c: string[]) => c.join(' ');\n" }, []);
  item(
    "button",
    "registry:ui",
    {
      "button.tsx": 'import { cn } from "@/lib/utils";\n\nexport const Button = () => <button data-slot="button" className={cn("h-control-md")} />;\n',
      "button.stories.tsx": 'import { Button } from "@/components/ui/button";\n\nexport default { title: "Actions/Button", component: Button };\nexport const Default = {};\n',
    },
    ["Button"],
  );
  buildRegistry(root);
  return root;
}

function printed() {
  const lines: string[] = [];
  vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => void lines.push(args.join(" ")));
  return lines;
}

describe("pottery add --dry-run", () => {
  it("keeps compact plots engine-free and installs chart features with only their prerequisites", async () => {
    const system = resolve(import.meta.dirname, "../../../design-system");
    const lines = printed();
    const plan = async (name: string, features?: string) => {
      await runAdd(empty(), [name], { system, dryRun: true, json: true, with: features });
      return JSON.parse(lines.at(-1)!);
    };
    expect((await plan("sparkline")).result.dependencies.join()).not.toContain("recharts");
    const basic = await plan("chart");
    expect(basic.result.dependencies.join()).toContain("recharts");
    expect(basic.items[0].features).toEqual([]);
    expect(basic.items.map((i: {name: string}) => i.name)).not.toContain("table");
    expect((await plan("chart", "tooltip,legend")).items[0].features).toEqual(["values", "tooltip", "legend"]);
    expect((await plan("chart", "range")).items[0].features).toEqual(["range"]);
    for (const id of ["flow", "hierarchy", "parts"]) {
      expect((await plan("chart", id)).items[0].features).toEqual([id]);
    }
    expect((await plan("sparkline")).items[0].features).toEqual([]);
    for (const features of ["cursor", "marks", "shape", "shape,marks,cursor"]) {
      const mini = await plan("sparkline", features);
      expect(mini.items[0].features).toEqual(features.split(","));
      expect(mini.result.dependencies.join()).not.toContain("recharts");
    }
  });

  it("adopts standalone chart files, then adds the engine without dropping edits or optional helpers", async () => {
    const system = resolve(import.meta.dirname, "../../../design-system");
    const lines = printed();
    const root = empty();
    const ui = join(root, "src/components/ui");
    write(join(root, "pottery.config.ts"), "export default " + JSON.stringify({ system: { source: system } }));
    const plan = async (withFeatures: string) => {
      await runAdd(root, ["chart"], { system, with: withFeatures, dryRun: true, json: true });
      return JSON.parse(lines.at(-1)!);
    };
    const math = await plan("only:parts,flow,hierarchy");
    expect(math.result.dependencies).toEqual([]);
    expect(math.items.map((i: { name: string }) => i.name)).toEqual(["chart"]);
    await runAdd(root, ["chart"], { system, with: "only:parts,flow,hierarchy", expect: math.revision });
    expect(existsSync(join(ui, "chart.tsx"))).toBe(false);
    const compact = await plan("only:tooltip,legend");
    expect(compact.result.dependencies.join()).not.toMatch(/recharts|lucide|base-ui/);
    expect(compact.items[0].features).toContain("values");
    await runAdd(root, ["chart"], { with: "only:tooltip,legend", expect: compact.revision });
    expect(existsSync(join(ui, "chart-series.ts"))).toBe(true);
    expect(existsSync(join(ui, "chart.tsx"))).toBe(false);
    const helpers = await plan("only:cursor,motion,navigation");
    expect(helpers.result.dependencies.join()).not.toMatch(/recharts|lucide|base-ui/);
    await runAdd(root, ["chart"], { with: "only:cursor,motion,navigation", expect: helpers.revision });
    for (const name of ["cursor", "motion", "navigation", "update"]) {
      expect(existsSync(join(ui, "chart-" + name + ".ts"))).toBe(true);
    }
    expect(existsSync(join(ui, "chart-range.ts"))).toBe(false);
    const state = await plan("only:range,visibility");
    expect(state.result.dependencies.join()).not.toMatch(/recharts|lucide|base-ui/);
    await runAdd(root, ["chart"], { with: "only:range,visibility", expect: state.revision });
    expect(existsSync(join(ui, "chart-update.ts"))).toBe(true);
    expect(existsSync(join(ui, "chart-multi.ts"))).toBe(false);
    expect(existsSync(join(ui, "chart.tsx"))).toBe(false);
    await runAdd(root, ["chart"], { with: "focus" });
    expect(existsSync(join(ui, "chart.tsx"))).toBe(true);
    expect((await plan("only:multi")).result.dependencies.join()).toContain("recharts");
    const helper = join(ui, "chart-parts.ts");
    const edited = readFileSync(helper, "utf8") + "\n// local preference\n";
    writeFileSync(helper, edited);
    await runAdd(root, ["chart"], { with: "only:multi" });
    expect(existsSync(join(ui, "chart-multi.ts"))).toBe(false);
    expect(readFileSync(helper, "utf8")).toBe(edited);
    await expect(runAdd(empty(), ["table"], { system, dryRun: true, with: "only:selection" })).rejects.toThrow("Standalone");
  }, 30000);

  it("only includes Lucide when a selected component or example uses it", async () => {
    const system = resolve(import.meta.dirname, "../../../design-system");
    const lines = printed();
    const dependencies = async (name: string, examples = false) => {
      await runAdd(empty(), [name], { system, dryRun: true, json: true, examples });
      return JSON.parse(lines.at(-1)!).result.dependencies.join();
    };
    expect(await dependencies("button")).not.toContain("lucide-react");
    expect(await dependencies("button", true)).toContain("lucide-react");
    expect(await dependencies("checkbox")).toContain("lucide-react");
  });

  it("adds only requested Table modules, keeps previous choices and protects local edits", async () => {
    const root = empty();
    const system = resolve(import.meta.dirname, "../../../design-system");
    const lines = printed();
    const planFor = async (features?: string) => {
      await runAdd(root, ["table"], { system, dryRun: true, json: true, with: features });
      return JSON.parse(lines.at(-1)!);
    };
    const ui = (name: string) => join(root, "src/components/ui", name);
    const base = await planFor();
    expect(base.items.map((item: { name: string }) => item.name)).toEqual(["table", "utils"]);
    expect(base.result.dependencies.join()).not.toContain("@tanstack");
    expect(base.result.dependencies.join()).not.toContain("lucide-react");
    const windowed = await planFor("virtualRows");
    expect(windowed.result.dependencies.join()).not.toContain("lucide-react");
    expect(windowed.items[0].features).toEqual(["presentation", "model", "virtualRows"]);
    expect(windowed.result.dependencies.join()).toContain("react-virtual");
    expect((await planFor("matching")).items[0].features).toEqual(["presentation", "model", "selection", "matching"]);
    expect((await planFor("tree,details")).items[0].features).toEqual(["presentation", "model", "icons", "expansion", "tree", "details"]);
    const search = await planFor("globalFiltering,pagination");
    expect(search.items[0].features).toEqual(["presentation", "icons", "tanstack", "filtering", "globalFiltering", "pagination"]);
    expect(search.result.dependencies.join()).toContain("@tanstack/react-table");
    expect(search.result.dependencies.join()).not.toContain("react-virtual");
    expect((await planFor("resizing")).items[0].features).toEqual(["presentation", "icons", "tanstack", "columnSizing", "resizing"]);
    expect((await planFor("cellSelection")).items[0].features).toEqual(["presentation", "icons", "tanstack", "cellSelection"]);
    const mixed = await planFor("editing,details,virtualRows,feedback,globalFiltering");
    expect(mixed.items[0].features).toContain("tanstack");
    expect(mixed.items[0].features).not.toContain("model");
    expect(mixed.result.dependencies.join()).toContain("react-virtual");
    expect((await planFor("tanstack,editing")).result.dependencies.join()).not.toContain("react-virtual");
    const live = empty();
    await runAdd(live, ["table"], { system });
    const withFeatures = "editing,details,virtualRows,feedback,globalFiltering";
    await runAdd(live, ["table"], { system, with: withFeatures, dryRun: true, json: true });
    await runAdd(live, ["table"], { system, with: withFeatures, expect: JSON.parse(lines.at(-1)!).revision });
    await runAdd(live, ["table"], { with: "rowSelection" });
    const installed = readdirSync(join(live, "src/components/ui"));
    expect(installed).toEqual(expect.arrayContaining(["table-view.ts", "table-presentation.tsx", "table-tanstack.tsx",
      "table-editing.tsx", "table-virtual.tsx", "table-details.ts", "table-rowSelection.ts"]));
    for (const omitted of ["table-model.tsx", "table-types.ts", "table-engine.ts", "table-selection.tsx"]) {
      expect(installed).not.toContain(omitted);
    }
    await expect(planFor("typo")).rejects.toThrow("typo");
    await expect(runAdd(root, ["table"], { system, with: "typo" })).rejects.toThrow("typo");
    expect(readdirSync(root)).toEqual([]);
    await runAdd(root, ["table"], { system });
    expect(existsSync(ui("table-model.tsx"))).toBe(false);
    const sorted = await planFor("sorting");
    expect(sorted.result.dependencies.join()).toContain("table-core");
    expect(sorted.result.dependencies.join()).toContain("lucide-react");
    expect(sorted.result.dependencies.join()).not.toContain("react-virtual");
    expect(sorted.items[0].featureSources.model).toEqual(["sorting"]);
    await runAdd(root, ["table"], { with: "sorting", expect: sorted.revision });
    expect(existsSync(ui("checkbox.tsx"))).toBe(false);
    expect(existsSync(ui("table-editing.tsx"))).toBe(false);
    await runAdd(root, ["table"], { with: "selection" });
    expect(existsSync(ui("checkbox.tsx"))).toBe(true);
    expect((await planFor()).items[0].features).toEqual(["presentation", "model", "icons", "sorting", "selection"]);
    const path = ui("table.tsx");
    const original = readFileSync(path, "utf8");
    write(path, original + "// local change");
    await runAdd(root, ["table"], { with: "virtualRows" });
    expect(readFileSync(path, "utf8")).toContain("// local change");
    expect(existsSync(ui("table-virtual.tsx"))).toBe(false);
    write(path, original);
    await runAdd(root, ["table"], { examples: true });
    expect(existsSync(ui("table.stories.tsx"))).toBe(true);
    expect(existsSync(ui("table-virtual.tsx"))).toBe(true);
  }, 30000);

  it("previews and restores a minimal install without writing in JSON mode", async () => {
    setLocale("en");
    const root = empty();
    const source = system();
    const lines = printed();
    await expect(runAdd(root, ["button"], { system: source, minimal: true, examples: true })).rejects.toThrow("--examples");
    await expect(runAdd(root, ["button"], { system: source, json: true })).rejects.toThrow("--dry-run");
    await runAdd(root, ["button"], { system: source, dryRun: true, minimal: true, json: true });
    expect(readdirSync(root)).toEqual([]);
    expect(lines).toHaveLength(1);
    const plan = JSON.parse(lines[0]);
    expect(plan).toMatchObject({ checks: [], createsConfig: true, mode: "minimal" });
    expect(plan.items[0].dependencies.registry.implementation).toEqual(["utils"]);
    expect(plan.items[0].files.map((file: { action: string }) => file.action)).toEqual(["add", "omit"]);
    await runAdd(root, ["button"], { system: source, minimal: true });
    const story = join(root, "src/components/ui/button.stories.tsx");
    expect(existsSync(story)).toBe(false);
    expect(lines.join("\n")).toContain("pottery add button --examples");
    await runAdd(root, ["button"], { examples: true });
    expect(existsSync(story)).toBe(true);
  });

  it("reports both verified diffs and project call sites in Korean", async () => {
    setLocale("ko");
    const root = empty();
    const source = system();
    const lines = printed();
    await runAdd(root, ["button"], { system: source });
    write(join(root, "src/components/ui/button.tsx"), 'export function Button(props: { local?: boolean }) {}');
    write(join(root, "src/pages/demo.tsx"), 'import { Button as Save } from "@/components/ui/button";\nexport const Demo = () => <Save local />;');
    write(join(source, "components/button/button.tsx"), 'export function Button(props: { disabled?: boolean }) {}');
    buildRegistry(source);
    await runAdd(root, ["button"], { dryRun: true });
    const output = lines.join("\n");
    expect(output).toContain("병합 전에 프로젝트 수정본과 새 버전을 비교한다.");
    for (const text of ["검증된 원본 → 프로젝트 수정본", "검증된 원본 → 새 버전", "+Button.disabled", "src/pages/demo.tsx:2", "타입 검사"]) expect(output).toContain(text);
  });

  it("distinguishes a retained dependency, an overwritten edit and a held companion before applying anything", async () => {
    setLocale("en");
    const root = empty();
    const source = system();
    const lines = printed();
    await runAdd(root, ["button"], { system: source, examples: true });
    const edited = "src/components/ui/button.tsx";
    const dependency = "src/lib/utils.ts";
    const page = "src/pages/example.tsx";
    write(join(root, edited), "export function Button(props: { local: boolean }) {}");
    write(join(root, dependency), "export const cn = () => 'custom';");
    write(join(root, page), 'import { Button } from "@/components/ui/button"; export const Save = () => <Button {...props} />;');
    await runAdd(root, ["button"], { dryRun: true, json: true });
    const kept = JSON.parse(lines.at(-1)!);
    expect(kept.checks).toEqual([
      { action: "compareLocal", files: [edited, dependency] },
      { action: "checkDependency", files: [dependency] },
      { action: "checkApi", files: [edited] },
      { action: "inspectCallers", files: expect.arrayContaining([page, "src/components/ui/button.stories.tsx"]) },
    ]);
    await runAdd(root, ["button"], { dryRun: true, overwrite: true, json: true });
    const forced = JSON.parse(lines.at(-1)!);
    expect(forced.checks[0]).toEqual({ action: "preserveLocal", files: [edited, dependency] });
    expect(forced.checks.map((c: { action: string }) => c.action)).not.toContain("compareLocal");
    expect(readFileSync(join(root, dependency), "utf8")).toContain("custom");
    await runAdd(root, ["button"], {});
    expect(lines.join("\n")).toContain("with --dry-run to compare retained files");
  });
  it("reports a trial install without creating a config, lock, source or base", async () => {
    setLocale("en");
    const root = empty();
    const lines = printed();
    await runAdd(root, ["button"], { system: system(), dryRun: true });
    expect(readdirSync(root)).toEqual([]);
    expect(lines.join("\n")).toContain("Requested  button");
    expect(lines.join("\n")).toContain("Dependency  button → utils");
    expect(lines.join("\n")).toContain("Add  src/components/ui/button.tsx");
  });

  it("explains a local conflict in Korean and never builds a missing registry", async () => {
    setLocale("ko");
    const root = empty();
    const source = empty();
    const lines = printed();
    await expect(runAdd(root, ["button"], { system: source, dryRun: true })).rejects.toThrow("pottery registry build");
    expect(readdirSync(source)).toEqual([]);
    await expect(runAdd(root, ["button"], { system: source, dryRun: true, as: "save-button" })).rejects.toThrow("--as");
    expect(readdirSync(root)).toEqual([]);
    write(join(root, "src/lib/utils.ts"), "// local");
    await runAdd(root, ["button"], { system: system(), dryRun: true });
    expect(lines.join("\n")).toContain("유지 후 확인  src/lib/utils.ts");
    expect(lines.join("\n")).toContain("타입 검사");
    expect(readFileSync(join(root, "src/lib/utils.ts"), "utf8")).toBe("// local");
  });
});

describe("pottery add <name> --as <new-name>", () => {
  it("takes exactly one name, with or without the word effect", async () => {
    setLocale("en");
    await expect(runAdd(empty(), ["button", "table"], { as: "status-button" })).rejects.toThrow("--as copies one component or effect at a time: pottery add <name> --as <new-name>");
    await expect(runAdd(empty(), ["effect"], { as: "film-grain" })).rejects.toThrow("Name the effect");
    await expect(runAdd(empty(), ["effect", "grain", "glow"], { as: "film-grain" })).rejects.toThrow("--as copies one effect at a time");
    // One name: on to the copy (which stops here for want of a config).
    await expect(runAdd(empty(), ["button"], { as: "status-button" })).rejects.toThrow("No config file");
    // Without --as, `effect` only says what follows: on to the usual install.
    await expect(runAdd(empty(), ["effect", "grain"], {})).rejects.toThrow("No config file");
  });

  it("says so in Korean", async () => {
    setLocale("ko");
    await expect(runAdd(empty(), ["button", "table"], { as: "status-button" })).rejects.toThrow("--as는 컴포넌트나 효과를 하나씩 복사한다");
  });

  it("copies a component under the new name and says what to do next", async () => {
    setLocale("en");
    const root = empty();
    const lines = printed();
    await runAdd(root, ["button"], { system: system(), as: "status-button" });
    expect(lines.slice(1)).toEqual([
      "  + utils  (src/lib/utils.ts)",
      "  + status-button  (a copy of button: your own component now; pottery add leaves it alone)\n    src/components/ui/status-button.tsx\n    src/components/ui/status-button.stories.tsx",
      "\nNext: it exports StatusButton from @/components/ui/status-button. Make it what the screen needs, then run pottery check and pottery verify src/components/ui/status-button.stories.tsx.",
    ]);
    const code = readFileSync(join(root, "src/components/ui/status-button.tsx"), "utf8");
    expect(code).toMatch(/^\/\/ pottery: status-button started as a copy of button@1\.0\.0 base-ui \(your own component now; pottery add leaves it alone\)\n/);
    expect(code).toContain('export const StatusButton = () => <button data-slot="status-button"');
    expect(existsSync(join(root, "src/components/ui/button.tsx"))).toBe(false);
    expect(Object.keys(JSON.parse(readFileSync(join(root, "pottery.lock"), "utf8")).components)).toEqual(["utils"]);

    // A second run finds the copy in the way; --overwrite replaces it.
    await expect(runAdd(root, ["button"], { as: "status-button" })).rejects.toThrow("src/components/ui/status-button.tsx, src/components/ui/status-button.stories.tsx already exists; pass --overwrite to replace it");
    await runAdd(root, ["button"], { as: "status-button", overwrite: true });
  });

  it("reports the copy in Korean", async () => {
    setLocale("ko");
    const lines = printed();
    await runAdd(empty(), ["button"], { system: system(), as: "status-button" });
    expect(lines[2]).toContain("  + status-button  (button의 복사본: 이제 이 프로젝트의 컴포넌트이고, pottery add는 건드리지 않는다)");
    expect(lines[3]).toBe(
      "\n다음: @/components/ui/status-button에서 StatusButton을 export한다. 화면에 필요한 모양으로 고친 뒤 pottery check와 pottery verify src/components/ui/status-button.stories.tsx를 실행한다.",
    );
  });

  it("refuses library code and names that are not components", async () => {
    setLocale("en");
    printed();
    const root = empty();
    const systemDir = system();
    await expect(runAdd(root, ["utils"], { system: systemDir, as: "my-utils" })).rejects.toThrow('"utils" is library code the components share');
    await expect(runAdd(root, ["sparkles"], { as: "my-sparkles" })).rejects.toThrow('"sparkles" is not a component of this design system. Components: button, utils');
    // The word effect asks for an effect, and button is not one.
    await expect(runAdd(root, ["effect", "button"], { as: "status-button" })).rejects.toThrow('"button" is not a catalog effect');
  });
});

it("defaults to implementation files and preserves opted-in stories on subsequent adds", async () => {
  const root = empty(), source = system(), lines = printed();
  await runAdd(root, ["button"], { system: source, dryRun: true, json: true });
  expect(JSON.parse(lines.at(-1)!).mode).toBe("minimal");
  await runAdd(root, ["button"], { system: source });
  const path = join(root, "src/components/ui/button.stories.tsx");
  expect(existsSync(path)).toBe(false);
  await runAdd(root, ["button"], { examples: true });
  const local = readFileSync(path, "utf8") + "\n// local\n";
  write(path, local);
  await runAdd(root, ["button"], {});
  expect(readFileSync(path, "utf8")).toBe(local);
});
