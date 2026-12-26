import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { removeTemp, system, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { buildRegistry, type RegistryItem } from "../registry/build.js";
import { installComponents } from "../registry/install.js";
import { componentStatus, installedFiles, readLock } from "../registry/lock.js";
import { readProvenance, stripProvenance } from "../registry/provenance.js";
import { sha256 } from "../tokens/source.js";
import { pagesDir, rewriteTemplateImports, templateQuestion, templateTargets, type TemplateSource } from "./source.js";

afterEach(removeTemp);

const builtItem = (root: string, name: string) => JSON.parse(readFileSync(join(root, "registry", "v1.0.0", "base-ui", `${name}.json`), "utf8")) as RegistryItem;

describe("template sources", () => {
  it("installs into the fixed start of the first preview.pages glob", () => {
    expect(pagesDir(["src/pages/**/*.tsx", "src/app/**/page.tsx"])).toBe("src/pages");
    expect(pagesDir(["./app/routes/**/*.tsx"])).toBe("app/routes");
    expect(pagesDir(["src/screens/*.tsx"])).toBe("src/screens");
    expect(pagesDir(["**/*.page.tsx"])).toBe("src/pages");
    expect(pagesDir([])).toBe("src/pages");
  });

  it("reads the question line under the title, quoted or not", () => {
    const root = temp("pottery-question-");
    write(join(root, "a.md"), "# Title\n\n> Which records are there?\n\n## Use when\n");
    write(join(root, "b.md"), "# Title\n## Use when\n");
    expect(templateQuestion(join(root, "a.md"))).toBe("Which records are there?");
    expect(templateQuestion(join(root, "b.md"))).toBeUndefined();
    expect(templateQuestion(join(root, "missing.md"))).toBeUndefined();
  });

  it("rewrites imports between template files to the paths between their install targets", () => {
    const src = (name: string, files: TemplateSource["files"]) => ({ src: { name, files } as TemplateSource });
    const targets = templateTargets([
      src("list-page", [
        { path: "page.tsx", target: "list-page.tsx", type: "registry:page" },
        { path: "parts/ListToolbar.tsx", target: "list-page/parts/ListToolbar.tsx", type: "registry:component" },
        { path: "page.stories.tsx", target: "list-page.stories.tsx", type: "registry:example" },
      ]),
      src("dashboard-overview", [{ path: "parts/KpiStrip.tsx", target: "dashboard-overview/parts/KpiStrip.tsx", type: "registry:component" }]),
    ]);
    const page = rewriteTemplateImports(
      'import { ListToolbar } from "./parts/ListToolbar";\nimport { KpiStrip } from "../dashboard-overview/parts/KpiStrip.tsx";\nimport { Table } from "@/components/ui/table";\nimport x from "./elsewhere";\n',
      { template: "list-page", path: "page.tsx", target: "list-page.tsx" },
      targets,
    );
    expect(page.content).toBe(
      'import { ListToolbar } from "./list-page/parts/ListToolbar";\nimport { KpiStrip } from "./dashboard-overview/parts/KpiStrip";\nimport { Table } from "@/components/ui/table";\nimport x from "./elsewhere";\n',
    );
    expect(page.templates).toEqual(["dashboard-overview"]);
    const stories = rewriteTemplateImports("import Page from './page';\nconst lazy = import('./page');\n", { template: "list-page", path: "page.stories.tsx", target: "list-page.stories.tsx" }, targets);
    expect(stories.content).toBe("import Page from './list-page';\nconst lazy = import('./list-page');\n");
    const part = rewriteTemplateImports('import { KpiStrip } from "../../dashboard-overview/parts/KpiStrip";\n', { template: "list-page", path: "parts/ListToolbar.tsx", target: "list-page/parts/ListToolbar.tsx" }, targets);
    expect(part.content).toBe('import { KpiStrip } from "../../dashboard-overview/parts/KpiStrip";\n');
  });
});

describe("registry build with templates", () => {
  it("builds each template as a registry:block and lists it apart from the components", () => {
    const root = system();
    const { index } = buildRegistry(root);
    expect(index.items.map((i) => i.name)).not.toContain("record-list");
    expect(index.templates?.map((t) => t.name)).toEqual(["metric-overview", "preference-settings", "record-list"]);
    const entry = index.templates!.find((t) => t.name === "record-list")!;
    expect(entry).toMatchObject({
      kind: "template",
      implementations: { "base-ui": "experimental" },
      registryDependencies: ["page-shell", "table", "empty"],
      template: {
        question: "Which records are there, and what can I do with them?",
        parts: { ListToolbar: "required", BulkActions: "optional" },
        notFor: [{ when: "one record's detail", instead: "record-detail" }, { when: "a dashboard of headline numbers", instead: "metric-overview" }],
        context: [expect.objectContaining({ key: "entity", required: true, ko: "한 행이 무엇인지" }), expect.objectContaining({ key: "fields" }), expect.objectContaining({ key: "rowActions", required: false })],
        sampleTerms: ["order", "orders", "주문", "주문번호"],
      },
    });
    expect(entry.i18n?.ko).toEqual({ description: expect.stringContaining("레코드 목록"), question: "어떤 레코드가 있고, 그것으로 무엇을 할 수 있나?" });

    const item = builtItem(root, "record-list");
    expect(item.type).toBe("registry:block");
    expect(item.files.map((f) => [f.type, f.target])).toEqual([
      ["registry:page", "record-list.tsx"],
      ["registry:component", "record-list/content.ts"],
      ["registry:component", "record-list/parts/ListToolbar.tsx"],
      ["registry:component", "record-list/parts/BulkActions.tsx"],
      ["registry:example", "record-list.stories.tsx"],
    ]);
    expect(item.meta.pottery.template?.keywords).toContain("목록");
    expect(item.files[0].content).toContain('from "./record-list/parts/ListToolbar"');
    expect(item.files[0].content).toContain('from "./record-list/content"');
    expect(item.files[4].content).toContain('from "./record-list"');
    expect(item.meta.pottery.template?.sampleTerms).toContain("주문");
  });

  it("builds an older item's plain-string notFor as a when with no instead, and no context", () => {
    const root = system();
    const file = join(root, "templates", "preference-settings", "registry-item.json");
    const src = JSON.parse(readFileSync(file, "utf8")) as TemplateSource;
    src.meta.template = { ...src.meta.template, notFor: ["a multi-step onboarding form"], context: undefined, sampleTerms: undefined };
    writeFileSync(file, JSON.stringify(src));
    const { index } = buildRegistry(root);
    expect(index.templates!.find((t) => t.name === "preference-settings")!.template).toMatchObject({ notFor: [{ when: "a multi-step onboarding form" }], context: [], sampleTerms: [] });
  });

  it("builds without a templates folder", () => {
    const root = system({ templates: false });
    const { index } = buildRegistry(root);
    expect(index.templates).toEqual([]);
    expect(index.items.length).toBeGreaterThan(0);
  });

  it("installs a template whose part it imports from another template", () => {
    const root = system();
    write(join(root, "templates", "metric-overview", "page.tsx"), 'import { ListToolbar } from "../record-list/parts/ListToolbar";\nexport default function P() { return <ListToolbar />; }\n');
    const { index } = buildRegistry(root);
    expect(index.templates!.find((t) => t.name === "metric-overview")!.registryDependencies).toEqual(["page-shell", "stat", "record-list"]);
    expect(builtItem(root, "metric-overview").files[0].content).toContain('from "./record-list/parts/ListToolbar"');
  });

  it("installs a part another template shares by path as one of this template's files, not that template", () => {
    const root = system();
    const item = join(root, "templates", "metric-overview", "registry-item.json");
    const src = JSON.parse(readFileSync(item, "utf8")) as TemplateSource;
    src.files.push({ path: "../record-list/parts/ListToolbar.tsx", target: "record-list/parts/ListToolbar.tsx", type: "registry:component" });
    writeFileSync(item, JSON.stringify(src));
    write(join(root, "templates", "metric-overview", "page.tsx"), 'import { ListToolbar } from "../record-list/parts/ListToolbar";\nexport default function P() { return <ListToolbar />; }\n');
    const { index } = buildRegistry(root);
    expect(index.templates!.find((t) => t.name === "metric-overview")!.registryDependencies).toEqual(["page-shell", "stat"]);
    const built = builtItem(root, "metric-overview");
    expect(built.files[0].content).toContain('from "./record-list/parts/ListToolbar"');
    expect(built.files.map((f) => f.target)).toContain("record-list/parts/ListToolbar.tsx");
  });

  it("refuses a template named like a component", () => {
    const root = system();
    cpSync(join(root, "templates", "record-list"), join(root, "templates", "table"), { recursive: true });
    const file = join(root, "templates", "table", "registry-item.json");
    writeFileSync(file, readFileSync(file, "utf8").replace('"name": "record-list"', '"name": "table"'));
    expect(() => buildRegistry(root)).toThrow(/a component has the same name/);
  });
});

describe("pottery add <template>", () => {
  function project(pages?: string[]) {
    const systemDir = system();
    buildRegistry(systemDir);
    const root = temp("pottery-product-");
    return resolveConfig(root, { system: { source: systemDir }, ...(pages ? { preview: { pages } } : {}) });
  }

  it("installs the page under the first pages folder, its components like any add, and locks it as a template", () => {
    const config = project();
    const result = installComponents(config, ["record-list"]);
    expect(result.installed.find((i) => i.name === "record-list")).toEqual({
      name: "record-list",
      kind: "template",
      files: ["src/pages/record-list.tsx", "src/pages/record-list/content.ts", "src/pages/record-list/parts/ListToolbar.tsx", "src/pages/record-list/parts/BulkActions.tsx", "src/pages/record-list.stories.tsx"],
    });
    expect(result.installed.map((i) => i.name).sort()).toEqual(["empty", "page-shell", "record-list", "table", "utils"]);
    expect(existsSync(join(config.root, "src/components/ui/table.tsx"))).toBe(true);
    expect(readFileSync(join(config.root, "src/pages/record-list.tsx"), "utf8")).toContain('from "./record-list/parts/ListToolbar"');

    const lock = readLock(config.root)!;
    expect(lock.components["record-list"]).toMatchObject({ version: "1.0.0", implementation: "base-ui", maturity: "experimental", kind: "template" });
    expect(Object.keys(lock.components["record-list"].files)).toContain("src/pages/record-list/parts/ListToolbar.tsx");
    expect(lock.components.table.kind).toBeUndefined();
    expect(existsSync(join(config.root, ".pottery/base/src/pages/record-list.tsx"))).toBe(true);
    // Drift checks the installed page as the product's own code, the components as design-system code.
    expect(installedFiles(lock).has("src/components/ui/table.tsx")).toBe(true);
    expect(installedFiles(lock).has("src/pages/record-list.tsx")).toBe(false);
  });

  it("heads each template file with where it came from, and locks the hash the line names", () => {
    const config = project();
    installComponents(config, ["record-list"]);
    const lock = readLock(config.root)!;
    const built = builtItem(config.systemDir, "record-list");
    for (const rel of Object.keys(lock.components["record-list"].files)) {
      const text = readFileSync(join(config.root, rel), "utf8");
      const first = text.split("\n")[0];
      expect(first).toMatch(/^\/\/ pottery: record-list@1\.0\.0 base-ui sha256:[0-9a-f]{12} \(edit freely; pottery\.lock compares against this\)$/);
      const body = stripProvenance(text);
      const hash = lock.components["record-list"].files[rel];
      // The lock keeps the sha256 of the file as shipped, without the line; the line names its first 12 characters.
      expect(hash).toBe(sha256(body));
      expect(readProvenance(text)).toEqual({ name: "record-list", version: "1.0.0", implementation: "base-ui", hash: hash.slice(0, 12) });
      expect(built.files.some((f) => f.content === body)).toBe(true);
      expect(readFileSync(join(config.root, ".pottery/base", rel), "utf8")).toBe(text);
    }
    // Components carry no line: they are design-system code, not a starting point.
    expect(readFileSync(join(config.root, "src/components/ui/table.tsx"), "utf8")).not.toContain("// pottery:");
    expect(componentStatus(config.root, lock).find((s) => s.name === "record-list")).toMatchObject({ modified: [], missing: [] });
  });

  it("compares the body, not the line: a reinstall is clean, editing or dropping the line alone is not a change", () => {
    const config = project();
    installComponents(config, ["record-list"]);
    const page = join(config.root, "src/pages/record-list.tsx");
    const installed = readFileSync(page, "utf8");
    const again = installComponents(config, ["record-list"]);
    expect(again.skipped).toEqual([]);
    expect(readFileSync(page, "utf8")).toBe(installed);

    writeFileSync(page, stripProvenance(installed).replace(/\n/g, "\r\n"));
    const status = () => componentStatus(config.root, readLock(config.root)!).find((s) => s.name === "record-list")!;
    expect(status().modified).toEqual([]);
    writeFileSync(page, installed.replace("(edit freely; pottery.lock compares against this)", "(ours now)"));
    expect(status().modified).toEqual([]);
    writeFileSync(page, installed.replace("<Table />", "<Table dense />"));
    expect(status().modified).toEqual(["src/pages/record-list.tsx"]);
    expect(installComponents(config, ["record-list"]).skipped.map((s) => s.file)).toEqual(["src/pages/record-list.tsx"]);
  });

  it("reports an edited template file as modified and leaves it on the next add", () => {
    const config = project();
    installComponents(config, ["record-list"]);
    const part = join(config.root, "src/pages/record-list/parts/ListToolbar.tsx");
    writeFileSync(part, "export function ListToolbar() { return null; }\n");
    const status = componentStatus(config.root, readLock(config.root)!).find((s) => s.name === "record-list")!;
    expect(status.modified).toEqual(["src/pages/record-list/parts/ListToolbar.tsx"]);

    const again = installComponents(config, ["record-list"]);
    expect(again.skipped).toEqual([{ name: "record-list", file: "src/pages/record-list/parts/ListToolbar.tsx", reason: expect.stringContaining(".pottery/base/src/pages/record-list/parts/ListToolbar.tsx") }]);
    expect(readFileSync(part, "utf8")).toBe("export function ListToolbar() { return null; }\n");
    installComponents(config, ["record-list"], { overwrite: true });
    expect(readFileSync(part, "utf8")).toContain('role="search"');
  });

  it("follows a project's own pages folder", () => {
    const config = project(["app/routes/**/*.tsx"]);
    const result = installComponents(config, ["metric-overview"]);
    expect(result.installed.find((i) => i.name === "metric-overview")!.files[0]).toBe("app/routes/metric-overview.tsx");
  });

  it("keeps a new Next.js project's template out of src/pages, where every file is a route", () => {
    const root = temp("pottery-next-");
    write(join(root, "package.json"), JSON.stringify({ dependencies: { next: "16.0.0" } }));
    const config = resolveConfig(root, { system: { source: system() }, rsc: true });
    buildRegistry(config.systemDir);
    const files = installComponents(config, ["record-list"]).installed.find((i) => i.name === "record-list")!.files;
    expect(files.map((file) => file.split("/").slice(0, 2).join("/"))).toEqual(files.map(() => "src/screens"));
    expect(existsSync(join(root, "src/pages"))).toBe(false);
    // A server route renders the page: its handlers and state need the client.
    const code = (rel: string) => stripProvenance(readFileSync(join(root, rel), "utf8"));
    expect(code("src/screens/record-list.tsx")).toMatch(/^"use client";\n/);
    expect(code("src/screens/record-list/parts/ListToolbar.tsx")).not.toContain("use client");
    // The recorded paths stay the default on the next command, and the project's own setting wins.
    expect(resolveConfig(root, config.raw).preview.pages[0]).toBe("src/screens/**/*.tsx");
    expect(resolveConfig(root, { ...config.raw, preview: { pages: ["src/views/*.tsx"] } }).preview.pages).toEqual(["src/views/*.tsx"]);
  });

  it("updates a Next.js project's templates where they were installed before", () => {
    const config = project();
    installComponents(config, ["record-list"]);
    write(join(config.root, "package.json"), JSON.stringify({ dependencies: { next: "16.0.0" } }));
    const later = resolveConfig(config.root, { system: { source: config.systemDir } });
    expect(later.preview.pages[0]).toBe("src/pages/**/*.tsx");
    const again = installComponents(later, ["record-list", "metric-overview"]);
    expect(again.skipped).toEqual([]);
    expect(existsSync(join(config.root, "src/pages/metric-overview.tsx"))).toBe(true);
    expect(existsSync(join(config.root, "src/screens"))).toBe(false);
  });

  it("names the templates when the name is unknown", () => {
    const config = project();
    expect(() => installComponents(config, ["detail-page"])).toThrow(/templates: metric-overview, preference-settings, record-list/);
  });
});

