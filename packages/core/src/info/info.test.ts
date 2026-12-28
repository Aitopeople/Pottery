import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadContext } from "../find/catalog.js";
import { aliasOutsideSrc, collectInfo, detectPackageManager, installedVersion, pathAliasFor } from "./info.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function temp(): string {
  const dir = mkdtempSync(join(tmpdir(), "pottery-info-"));
  dirs.push(dir);
  return dir;
}

function write(file: string, content: string) {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
}

describe("project facts", () => {
  it("reads the package manager from packageManager, else from a lockfile, searching up the tree", () => {
    const root = temp();
    const app = join(root, "apps", "web");
    write(join(app, "package.json"), "{}");
    write(join(root, "pnpm-lock.yaml"), "");
    expect(detectPackageManager(app)).toEqual({ name: "pnpm", version: null });
    write(join(root, "package.json"), JSON.stringify({ packageManager: "pnpm@12.26.0+sha512.abc" }));
    expect(detectPackageManager(app)).toEqual({ name: "pnpm", version: "12.26.0" });
  });

  it("reads installed versions from the nearest node_modules, null when absent", () => {
    const root = temp();
    const app = join(root, "app");
    write(join(root, "node_modules", "react", "package.json"), JSON.stringify({ version: "19.3.1" }));
    write(join(app, "node_modules", "@base-ui", "react", "package.json"), JSON.stringify({ version: "1.9.0" }));
    expect(installedVersion(app, "react")).toBe("19.3.1");
    expect(installedVersion(app, "@base-ui/react")).toBe("1.9.0");
    expect(installedVersion(app, "motion-that-is-not-installed")).toBeNull();
  });

  it("finds the tsconfig paths entry the component alias goes through, comments and all", () => {
    const root = temp();
    write(
      join(root, "tsconfig.json"),
      `{
        // Vite template
        "compilerOptions": { "paths": { "~/*": ["./lib/*"], "@/*": ["./src/*"], }, /* "@x": [] */ },
      }`,
    );
    expect(pathAliasFor(root, "@/components/ui")).toEqual({ "@/*": ["./src/*"] });
    expect(pathAliasFor(root, "#ui")).toBeNull();
  });
});

describe("aliasOutsideSrc", () => {
  const alias = (compilerOptions: object) => {
    const root = temp();
    write(join(root, "tsconfig.json"), JSON.stringify({ compilerOptions }));
    return aliasOutsideSrc(root);
  };

  it("names where @/ points in an app without a src folder", () => {
    expect(alias({ paths: { "@/*": ["./*"] } })).toBe("*");
    expect(alias({ baseUrl: ".", paths: { "@/*": ["app/*"] } })).toBe("app/*");
  });

  it("accepts src in every form, and says nothing without an entry", () => {
    expect(alias({ paths: { "@/*": ["./src/*"] } })).toBeNull();
    expect(alias({ baseUrl: "src", paths: { "@/*": ["*"] } })).toBeNull();
    expect(alias({ paths: { "@/*": ["./src/*", "./*"] } })).toBeNull();
    expect(alias({})).toBeNull();
    expect(aliasOutsideSrc(temp())).toBeNull();
  });
});

describe("collectInfo", () => {
  it("shows the levels the product gave its Drift rules, with the reasons", async () => {
    const root = temp();
    const rules = { "hardcoded": { severity: "warn", reason: "Migrating in March" }, "raw-html": { severity: "off", reason: "Legacy tables" } };
    write(join(root, "pottery.config.mjs"), `export default ${JSON.stringify({ system: { source: systemDir }, drift: { rules } })};`);
    const info = await collectInfo((await loadContext(root))!, { version: "0", commands: [] });
    expect(info.rules.severity).toMatchObject({ hardcoded: "warn", "raw-html": "off" });
    // The product's level holds for every category of a hardcoded value.
    expect(info.rules.tokenRequired.find((r) => r.category === "color")!.severity).toBe("warn");
    expect(info.rules.overrides).toEqual([
      { rule: "hardcoded", from: "warn", to: "warn", reason: "Migrating in March" },
      { rule: "raw-html", from: expect.any(String), to: "off", reason: "Legacy tables" },
    ]);
  });

  it("describes a design-system repository: no config, token forms, rules and its own checks", async () => {
    const context = (await loadContext(systemDir))!;
    const info = await collectInfo(context, { version: "9.9.9", commands: [{ name: "find [...query]", description: "Look things up" }] });
    expect(info.schema).toBe(1);
    expect(info.pottery).toBe("9.9.9");
    expect(info.config).toBeNull();
    expect(info.system).toMatchObject({ name: "@ptry/design-system", implementation: "base-ui", source: null });
    expect(info.components.installed).toEqual([]);
    expect(info.components.available.find((c) => c.name === "button")).toMatchObject({ title: "Button", maturity: "beta", exports: ["Button"] });
    expect(info.components.available.find((c) => c.name === "button")!.ko).toBeTruthy();

    const color = info.tokens.namespaces.find((n) => n.namespace === "color")!;
    expect(color.write[0]).toBe("bg-{name}");
    expect(color.names).toContain("primary");
    expect(color.writeFor?.["text-{name}"]).toContain("fg");
    expect(color.values).toBeUndefined();
    expect(info.tokens.namespaces.find((n) => n.namespace === "motion")!.write).toEqual(["({var})"]);
    expect(info.tokens.namespaces.some((n) => n.namespace === "default")).toBe(false);

    expect(info.rules.tokenRequired.find((r) => r.category === "motion")!.severity).toBe("warn");
    expect(info.rules.tokenRequired.find((r) => r.category === "color")).toMatchObject({ severity: "warn", properties: expect.arrayContaining(["background-color"]) });
    expect(info.rules.verify).toContain("pottery maturity");
    expect(info.rules.verification.edit).toContain("--quick");
    expect(info.rules.verification.finish).toContain("once");
    expect(info.commands).toEqual([{ name: "find [...query]", description: "Look things up" }]);

    // The tracked registry predates effects and recipes, so these come from the sources.
    expect(info.effects.available.find((e) => e.name === "grain")).toMatchObject({ kind: "pointwise", tier: "T1", maturity: "experimental", bindable: { amount: ["scroll", "intro"] }, ko: expect.stringContaining("그레인") });
    expect(info.recipes.available.find((r) => r.name === "scroll-progress")).toMatchObject({ surface: "marketing", weight: "light", loops: false });
    expect(info.components.available.some((c) => c.name === "grain" || c.name === "scroll-progress")).toBe(false);
    expect(info.effects.installed).toEqual([]);
  });

  it("adds token values only when asked", async () => {
    const context = (await loadContext(systemDir))!;
    const info = await collectInfo(context, { version: "0", commands: [], values: true });
    const color = info.tokens.namespaces.find((n) => n.namespace === "color")!;
    expect(color.values?.primary).toMatchObject({ light: expect.stringMatching(/^#/), dark: expect.stringMatching(/^#/) });
    expect(info.tokens.namespaces.find((n) => n.namespace === "spacing")!.values?.md).toBe("16px");
  });

  it("leaves out descriptions with brief, and says so", async () => {
    const context = (await loadContext(systemDir))!;
    const commands = [{ name: "find [...query]", description: "Look things up" }];
    const full = await collectInfo(context, { version: "0", commands });
    const brief = await collectInfo(context, { version: "0", commands, brief: true });
    expect(full.brief).toBeUndefined();
    expect(brief.brief).toBe(true);
    expect(brief.components.available.find((c) => c.name === "button")).toEqual({ name: "button", maturity: "beta", exports: ["Button"] });
    expect(brief.effects.available.find((e) => e.name === "grain")).toEqual({ name: "grain", maturity: "experimental", kind: "pointwise", tier: "T1" });
    expect(brief.recipes.available.find((r) => r.name === "scroll-progress")).toEqual({ name: "scroll-progress", maturity: "experimental", surface: "marketing", weight: "light" });
    expect(brief.commands).toEqual([{ name: "find [...query]" }]);
    expect(brief.tokens).toEqual(full.tokens);
    expect(brief.rules).toEqual(full.rules);
    expect(JSON.stringify(brief.components).length).toBeLessThan(JSON.stringify(full.components).length / 2);
  });

  it("returns nothing for a directory that is neither a product nor a design system", async () => {
    expect(await loadContext(temp())).toBeUndefined();
  });
});
