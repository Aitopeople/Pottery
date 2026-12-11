import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { removeTemp, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { buildRegistry } from "../registry/build.js";
import { installComponents } from "../registry/install.js";
import { readCopyProvenance, readProvenance } from "../registry/provenance.js";
import { copyEffect } from "./copy.js";

/**
 * The real design system's effects and recipes, end to end: built into a copy (the tracked registry is the
 * released one and stays as it is), installed into a new project, copied with `--as`, and typechecked the way a
 * product compiles them.
 */

const repoSystem = resolve(import.meta.dirname, "../../../../design-system");
const tsc = join(dirname(createRequire(import.meta.url).resolve("typescript/package.json")), "bin", "tsc");
/**
 * Where the product is made: inside the design system, so the compiler finds React, Base UI and their types in
 * design-system/node_modules the ordinary way. A product in the OS temp folder linked to them by a junction
 * compiled here but not on the Windows runner, whose checkout is on another drive than its temp folder.
 */
const productsDir = join(repoSystem, ".test-products");
const products: string[] = [];

afterEach(() => {
  for (const p of products.splice(0)) rmSync(p, { recursive: true, force: true });
  if (existsSync(productsDir)) rmSync(productsDir, { recursive: true, force: true });
  removeTemp();
});

function product(): string {
  mkdirSync(productsDir, { recursive: true });
  const dir = mkdtempSync(join(productsDir, "pottery-fx-product-"));
  products.push(dir);
  return dir;
}

function systemCopy(): string {
  const dir = temp("pottery-ds-");
  cpSync(join(repoSystem, "package.json"), join(dir, "package.json"));
  for (const folder of ["components", "templates", "effects", "recipes"]) {
    if (existsSync(join(repoSystem, folder))) cpSync(join(repoSystem, folder), join(dir, folder), { recursive: true });
  }
  return dir;
}

describe("grain and scroll-progress from the design system", () => {
  it("build, install where the contracts say, and typecheck in a product with a custom copy of grain", () => {
    const systemDir = systemCopy();
    const { index } = buildRegistry(systemDir);
    expect(index.effects?.find((e) => e.name === "grain")).toMatchObject({
      registryDependencies: ["effects"],
      exports: ["grain", "Grain"],
      effect: { kind: "pointwise", tier: "T1", passes: 1, bindable: { amount: ["scroll", "intro"] }, uses: ["noise.hash"] },
    });
    expect(index.recipes?.find((r) => r.name === "scroll-progress")).toMatchObject({ exports: ["ScrollProgress"], recipe: { surface: "marketing", weight: "light", loops: false, needs: [] } });

    const root = product();
    const config = resolveConfig(root, { system: { source: systemDir } });
    const result = installComponents(config, ["grain", "scroll-progress"]);
    expect(result.installed.map((i) => i.name).sort()).toEqual(["effects", "grain", "motion-base", "scroll-progress", "toggle", "utils"]);
    expect(result.installed.find((i) => i.name === "grain")!.files).toEqual(["src/components/ui/effects/grain.ts", "src/components/ui/effects/grain.stories.tsx"]);
    expect(result.installed.find((i) => i.name === "scroll-progress")!.files).toEqual(["src/components/ui/recipes/scroll-progress.tsx", "src/components/ui/recipes/scroll-progress.stories.tsx"]);
    expect(existsSync(join(root, "src/lib/effects/index.ts"))).toBe(true);
    expect(readFileSync(join(root, "src/lib/effects/THIRD-PARTY-NOTICES.md"), "utf8")).toBe(
      readFileSync(join(systemDir, "effects/THIRD-PARTY-NOTICES.md"), "utf8").replace(/\r\n/g, "\n"),
    );
    expect(readProvenance(readFileSync(join(root, "src/components/ui/effects/grain.ts"), "utf8"))).toMatchObject({ name: "grain", implementation: "base-ui" });

    const copy = copyEffect(config, "grain", "film-grain");
    const custom = readFileSync(join(root, "src/components/ui/effects/film-grain.ts"), "utf8");
    expect(readCopyProvenance(custom)).toMatchObject({ name: "film-grain", from: "grain" });
    expect(custom).toContain('name: "film-grain"');
    expect(custom).toContain("export const FilmGrain = layer(filmGrain);");
    expect(copy.files).toEqual(["src/components/ui/effects/film-grain.ts", "src/components/ui/effects/film-grain.stories.tsx"]);
    // A page that stacks the catalog effect and the custom one, as an agent would.
    write(
      join(root, "src/pages/home.tsx"),
      [
        'import { EffectCanvas } from "@/lib/effects";',
        'import { Grain } from "@/components/ui/effects/grain";',
        'import { FilmGrain } from "@/components/ui/effects/film-grain";',
        'import { ScrollProgress } from "@/components/ui/recipes/scroll-progress";',
        "",
        "export default function Home() {",
        "  return (",
        "    <main>",
        "      <ScrollProgress />",
        '      <EffectCanvas className="absolute inset-0">',
        "        <Grain amount={0.1} />",
        '        <FilmGrain amount={{ bind: "intro", to: [0, 0.2] }} />',
        "      </EffectCanvas>",
        "    </main>",
        "  );",
        "}",
        "",
      ].join("\n"),
    );

    write(
      join(root, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          target: "ES2023",
          module: "ESNext",
          moduleResolution: "Bundler",
          lib: ["ES2023", "DOM", "DOM.Iterable"],
          jsx: "react-jsx",
          strict: true,
          skipLibCheck: true,
          noEmit: true,
          types: [],
          paths: { "@/*": ["./src/*"] },
        },
        include: ["src"],
      }),
    );
    // And one value outside a prop's range, which the installed layer component must reject.
    write(join(root, "src/pages/bad.tsx"), 'import { Grain } from "@/components/ui/effects/grain";\nexport const Bad = () => <Grain amount={2} />;\n');
    let output = "";
    try {
      // One thread: the rest of the suite runs alongside.
      execFileSync(process.execPath, [tsc, "--noEmit", "--singleThreaded", "-p", "."], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    } catch (error) {
      const e = error as { stdout?: string; stderr?: string };
      output = `${e.stdout ?? ""}${e.stderr ?? ""}`;
    }
    const errors = output.split(/\r?\n/).filter((l) => /error TS\d+/.test(l));
    expect(errors.length).toBeGreaterThan(0);
    // Every error is the bad value: everything installed, copied and written above compiles.
    expect(errors.filter((l) => !l.startsWith("src/pages/bad.tsx(2,"))).toEqual([]);
  }, 120_000);
});
