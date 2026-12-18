import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import type { CopyFile } from "./copy/copy.js";

export type Primitives = "base-ui" | "radix" | "react-aria";

export interface PotteryConfig {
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
    /** Registry location (directory or URL). Defaults to the design system's built registry. */
    registry?: string;
  };
  styles?: { global?: string };
  /**
   * `appPaths`: globs for the project's app screens (dashboards, admin, settings). Drift's `scene-in-app`
   * warns when a scroll scene or a marketing recipe is used there; pages built from an app template count
   * without being listed.
   */
  drift?: { include?: string[]; exclude?: string[]; appPaths?: string[] };
  /**
   * `pages`: globs for page files the dashboard renders directly, no story needed. Their exported
   * components render without props, wrapped in the preview setup's decorators (routers, providers).
   */
  preview?: { setup?: string; viteConfig?: string; pages?: string[] };
  inspect?: { url?: string };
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
  drift: { include: string[]; exclude: string[]; appPaths: string[] };
  preview: { setup?: string; viteConfig?: string; pages: string[] };
  inspect: { url?: string };
  rsc: boolean;
  raw: PotteryConfig;
}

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

export function resolveConfig(root: string, raw: PotteryConfig, configFile?: string): ResolvedConfig {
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
  const componentsDir = (raw.components?.dir ?? "src/components/ui").replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  return {
    root,
    configFile,
    systemDir,
    components: {
      dir: componentsDir,
      alias: raw.components?.alias ?? "@/components/ui",
      primitives: raw.components?.primitives ?? "base-ui",
      registry: raw.components?.registry ? abs(raw.components.registry) : join(systemDir, "registry"),
    },
    styles: { global: raw.styles?.global ?? "src/styles/global.css" },
    drift: {
      include: raw.drift?.include ?? DEFAULT_DRIFT_INCLUDE,
      exclude: [...DEFAULT_DRIFT_EXCLUDE, ...(raw.drift?.exclude ?? [])],
      appPaths: raw.drift?.appPaths ?? [],
    },
    preview: { ...raw.preview, pages: raw.preview?.pages ?? DEFAULT_PAGE_GLOBS },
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
