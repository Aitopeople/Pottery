import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import type { CopyFile } from "./copy/copy.js";
import { parseRuleOverrides, type RuleOverrides } from "./drift/rules.js";
import { readLock } from "./registry/lock.js";
import { readJson } from "./util.js";

export type Primitives = "base-ui";

/** Resource targets for static suggestions and the browser probe. */
export interface EffectBudget {
  contexts?: number;
  passes?: number;
  pixelsFine?: number;
  pixelsCoarse?: number;
  pixelsDetail?: number;
  cost?: number;
  canvasCost?: number;
  tierLimits?: boolean;
}

export interface PotteryConfig {
  effectBudget?: EffectBudget;
  /** Where the team design system lives. `source` is a local path; `package` an installed package. */
  system: { source?: string; package?: string };
  components?: {
    /** Where `add` installs component files. */
    dir?: string;
    /** Import alias that points at `dir`, used in installed files and to detect usage. */
    alias?: string;
    /** Isolate installed helpers in a separate src/<namespace>/lib folder using the @/ source alias. */
    libDir?: string;
    primitives?: Primitives;
    /** Registry folder. Defaults to the design system's built registry. */
    registry?: string;
  };
  styles?: { global?: string };
  /**
   * `marketing`: globs for the pages that show the brand, such as a landing or a campaign. Drift leaves their sizes,
   * spacing, corners, shadows and timing to the page, and reports a raw color as a warning. Every other file is an
   * app screen, except the pages of an installed marketing template.
   */
  surfaces?: { marketing?: string[] };
  /**
   * `appPaths`: globs for the project's app screens (dashboards, admin, settings). Drift's `scene-in-app`
   * warns when a scroll scene or a marketing recipe is used there; pages built from an app template count
   * without being listed.
   * `rules`: this product's level for a rule, with the reason reports show: `{ "raw-html": { severity: "off", reason: "…" } }`.
   */
  drift?: { include?: string[]; exclude?: string[]; appPaths?: string[]; rules?: RuleOverrides };
  /**
   * `pages`: globs for page files the dashboard renders directly, no story needed. Their exported
   * components render without props, wrapped in the preview setup's decorators (routers, providers).
   */
  preview?: { setup?: string; viteConfig?: string; pages?: string[] };
  inspect?: { url?: string };
  /** Put `"use client"` on installed files that need it. `pottery init` turns this on in a Next.js project. */
  rsc?: boolean;
  /** The product's voice on top of the design system's copy.json: Korean speech level and extra terms. */
  copy?: CopyFile;
}

export interface ResolvedConfig {
  root: string;
  configFile?: string;
  systemDir: string;
  components: { dir: string; alias: string; primitives: Primitives; registry: string };
  styles: { global: string };
  surfaces: { marketing: string[] };
  drift: { include: string[]; exclude: string[]; appPaths: string[]; rules: RuleOverrides };
  preview: { setup?: string; viteConfig?: string; pages: string[] };
  inspect: { url?: string };
  rsc: boolean;
  raw: PotteryConfig;
}

/** A misspelled surface would leave its pages checked as app screens without a word. */
function parseSurfaces(value: unknown): { marketing: string[] } {
  if (value === undefined) return { marketing: [] };
  const example = 'surfaces must be an object such as { marketing: ["src/pages/launch/**"] }';
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(example);
  const unknown = Object.keys(value).find((key) => key !== "marketing");
  if (unknown) throw new Error(`surfaces: there is no surface named "${unknown}". ${example}`);
  const { marketing = [] } = value as { marketing?: unknown };
  if (!Array.isArray(marketing) || marketing.some((glob) => typeof glob !== "string" || !glob.trim())) throw new Error(`surfaces.marketing: ${example}`);
  return { marketing: marketing.map(projectGlob) };
}

/** Files are matched by their path from the root, `src/…`, however the glob is written. */
const projectGlob = (glob: string) => glob.trim().replace(/\\/g, "/").replace(/^\.\//, "");

export function defineConfig(config: PotteryConfig): PotteryConfig {
  return config;
}

export const CONFIG_FILES = ["pottery.config.ts", "pottery.config.mts", "pottery.config.js", "pottery.config.mjs"];

export function findConfigFile(root: string): string | undefined {
  for (const name of CONFIG_FILES) {
    const file = join(root, name);
    if (existsSync(file)) return file;
  }
  return undefined;
}

export const DEFAULT_DRIFT_INCLUDE = ["src/**/*.{ts,tsx,js,jsx,css}"];
export const DEFAULT_DRIFT_EXCLUDE = ["**/node_modules/**", "**/dist/**", "**/*.stories.tsx", "**/*.test.*"];

/** Where pages usually live: Vite/React Router layouts, Next.js app router, views and screens. */
export const DEFAULT_PAGE_GLOBS = ["src/pages/**/*.tsx", "src/app/**/page.tsx", "src/routes/**/*.tsx", "src/views/**/*.tsx", "src/screens/**/*.tsx"];

/**
 * Next.js serves every file under src/pages as a route, so a template's parts, stories and data cannot go there.
 * src/screens is not routed; the product's own route file imports the page from it.
 */
export const NEXT_PAGE_GLOBS = ["src/screens/**/*.tsx", ...DEFAULT_PAGE_GLOBS.filter((glob) => !glob.startsWith("src/screens/"))];

export function isNextProject(root: string): boolean {
  const file = join(root, "package.json");
  if (!existsSync(file)) return false;
  const pkg = readJson<{ dependencies?: Record<string, string>; devDependencies?: Record<string, string> }>(file);
  return !!(pkg.dependencies?.next ?? pkg.devDependencies?.next);
}

/** A product that already has templates under src/pages keeps them there: pottery.lock and .pottery/base name those paths. */
function defaultPageGlobs(root: string): string[] {
  if (!isNextProject(root)) return DEFAULT_PAGE_GLOBS;
  const installed = Object.values(readLock(root)?.components ?? {}).some(
    (entry) => entry.kind === "template" && Object.keys(entry.files).some((file) => file.startsWith("src/pages/")),
  );
  return installed ? DEFAULT_PAGE_GLOBS : NEXT_PAGE_GLOBS;
}

export function resolveConfig(root: string, raw: PotteryConfig, configFile?: string): ResolvedConfig {
  if (raw.effectBudget !== undefined) {
    const budget = raw.effectBudget;
    const limits = ["contexts", "passes", "pixelsFine", "pixelsCoarse", "pixelsDetail", "cost", "canvasCost"];
    if (!budget || typeof budget !== "object" || Array.isArray(budget)) throw new Error("Invalid effectBudget");
    for (const [key, value] of Object.entries(budget)) {
      if (key === "tierLimits" ? typeof value !== "boolean" : !limits.includes(key) || !Number.isSafeInteger(value) || value < 0) {
        throw new Error("Invalid effectBudget." + key);
      }
    }
  }
  const abs = (p: string) => (isAbsolute(p) ? p : resolve(root, p));
  let systemDir: string;
  if (raw.system.source) systemDir = abs(raw.system.source);
  else if (raw.system.package) {
    const require = createRequire(join(root, "package.json"));
    systemDir = dirname(require.resolve(`${raw.system.package}/package.json`));
  } else throw new Error("pottery config: set system.source or system.package");

  // "./src/components/ui/" and "src/components/ui" name the same folder; prefix checks need one form.
  const libDir = raw.components?.libDir;
  if (libDir !== undefined && !/^src\/(?:[\w-]+\/)*lib$/.test(libDir)) {
    throw new Error("components.libDir must be src/lib or a namespaced path such as src/pottery/lib");
  }
  const registry = raw.components?.registry;
  if (registry && /^[a-z][a-z\d+.-]*:\/\//i.test(registry)) throw new Error(`components.registry must be a folder path, not a URL: ${registry}`);
  const componentsDir = (raw.components?.dir ?? "src/components/ui").replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  return {
    root,
    configFile,
    systemDir,
    components: {
      dir: componentsDir,
      alias: raw.components?.alias ?? "@/components/ui",
      primitives: raw.components?.primitives ?? "base-ui",
      registry: registry ? abs(registry) : join(systemDir, "registry"),
    },
    styles: { global: raw.styles?.global ?? "src/styles/global.css" },
    surfaces: parseSurfaces(raw.surfaces),
    drift: {
      include: raw.drift?.include ?? DEFAULT_DRIFT_INCLUDE,
      exclude: [...DEFAULT_DRIFT_EXCLUDE, ...(raw.drift?.exclude ?? [])],
      appPaths: (raw.drift?.appPaths ?? []).map(projectGlob),
      rules: parseRuleOverrides(raw.drift?.rules),
    },
    preview: { ...raw.preview, pages: raw.preview?.pages ?? defaultPageGlobs(root) },
    inspect: raw.inspect ?? {},
    rsc: raw.rsc ?? false,
    raw,
  };
}

/** Load pottery.config.* from a project root. Node 22.18+ strips TypeScript types natively. */
export async function loadConfig(root: string): Promise<ResolvedConfig> {
  const file = findConfigFile(root);
  if (!file) throw new Error(`No pottery.config.ts in ${root}. Run \`pottery init\` first.`);
  const mod = (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)) as { default: PotteryConfig };
  return resolveConfig(root, mod.default, file);
}
