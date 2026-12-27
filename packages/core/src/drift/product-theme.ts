import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import postcss from "postcss";
import type { StampCache } from "../cache.js";
import type { ResolvedConfig } from "../config.js";
import { PAGE_THEMES_CSS } from "../tokens/page-themes.js";
import { parseJson } from "../util.js";

/**
 * What one stylesheet does to the theme, in order: load another sheet, register or clear a theme variable (`fallback`:
 * in `@theme default`, for when nothing else names it), define a
 * class (`hero`), a utility (`tab-*`) or a variant (`print-dark:`), or bring in names that cannot be read (`open`).
 */
export type SheetStep = { source: string } | { name: string; reset: boolean; fallback?: true } | { define: string } | { open: true };

export interface ProductSheet {
  /** Theme variables the product's entry stylesheet registers on top of Pottery's. */
  names: Set<string>;
  /** Tailwind's default names the page themes' sheet brings back, for marketing pages. Never one of `names`. */
  pageNames: Set<string>;
  /** Classes, utilities and variants defined in the project's stylesheets and the packages its entry imports. */
  defined: Set<string>;
  open: boolean;
}

/** Official plugins whose utilities (`prose`, `form-input`) share no name with the ones Drift judges. */
const KNOWN_PLUGIN = /^["']@tailwindcss\/(?:typography|forms)["']$/;
const CLASS_SELECTOR = /\.(-?[A-Za-z_](?:[\w-]|\\.)*)/g;

function readSteps(file: string): SheetStep[] {
  const steps: SheetStep[] = [];
  const root = postcss.parse(readFileSync(file, "utf8"), { from: file });
  for (const node of root.nodes) {
    if (node.type !== "atrule") continue;
    // With a prefix every class is `tw:…`, which Drift does not read.
    if ((node.name === "import" || node.name === "theme") && node.params.includes("prefix(")) steps.push({ open: true });
    else if (node.name === "import") {
      const source = /^["']([^"']+)["'](?:\s+(?:source|layer|theme)\([^)]*\)|\s+layer)*$/.exec(node.params)?.[1];
      if (source && !/^(?:https?:)?\/\//.test(source)) steps.push({ source });
    } else if (node.name === "theme") {
      for (const decl of node.nodes ?? []) {
        if (decl.type === "decl" && decl.prop.startsWith("--")) {
          steps.push({ name: decl.prop, reset: decl.value.trim() === "initial", ...(/\bdefault\b/.test(node.params) ? { fallback: true as const } : {}) });
        }
      }
    }
  }
  root.walk((node) => {
    if (node.type === "rule") for (const m of node.selector.matchAll(CLASS_SELECTOR)) steps.push({ define: m[1].replace(/\\(.)/g, "$1") });
    if (node.type !== "atrule") return;
    if (node.name === "utility") {
      // Subgrid metadata accompanies an existing gap utility. It cannot make
      // an otherwise unsupported gap value valid in a product theme.
      const mirror = node.nodes?.length === 1 && node.nodes[0].type === "rule" &&
        node.nodes[0].nodes.every(d => d.type === "decl" && d.prop === "--ptry-row");
      if (!mirror) steps.push({ define: node.params.trim() });
    }
    else if (node.name === "custom-variant") steps.push({ define: `${/^[^\s({]+/.exec(node.params)?.[0]}:` });
    else if (node.name === "config" || (node.name === "plugin" && !KNOWN_PLUGIN.test(node.params.trim()))) steps.push({ open: true });
  });
  return steps;
}

/** The stylesheet a bare import names. Node's resolver does not read the `style` entry CSS packages publish. */
function packageSheet(from: string, source: string): string | undefined {
  const [, name, sub] = /^((?:@[^/]+\/)?[^/]+)(?:\/(.+))?$/.exec(source) ?? [];
  if (!name) return undefined;
  for (let dir = dirname(from); ; dir = dirname(dir)) {
    const base = join(dir, "node_modules", name);
    const manifest = join(base, "package.json");
    if (existsSync(manifest)) {
      const pkg = parseJson<{ style?: string; exports?: Record<string, unknown> }>(readFileSync(manifest, "utf8"), manifest);
      const entry = pkg.exports?.[sub ? `./${sub}` : "."];
      const { style, default: main } = (typeof entry === "object" && entry !== null ? entry : { default: entry }) as { style?: unknown; default?: unknown };
      const files = [style, main, ...(sub ? [sub, `${sub}.css`] : [pkg.style, "index.css"])];
      return files.filter((f): f is string => typeof f === "string" && f.endsWith(".css")).map((f) => join(base, f)).find((f) => existsSync(f));
    }
    if (dirname(dir) === dir) return undefined;
  }
}

/**
 * The names the product's CSS adds. Theme variables follow the configured entry only, never unrelated sheets or JS
 * plugins; classes come from every sheet in `files`, since code can import one directly. With `keepsTailwind`
 * (`tailwind.themeReset: false`) Tailwind's default theme counts as the product's.
 */
export function productTheme(config: ResolvedConfig, files: Set<string>, keepsTailwind: boolean, cache?: StampCache<SheetStep[]>): ProductSheet {
  const entry = resolve(config.root, config.styles.global);
  const tokens = resolve(config.systemDir, "dist/tokens.css");
  const pkg = config.raw.system.package;
  const pageThemes = resolve(config.root, PAGE_THEMES_CSS);
  const names = new Set<string>();
  const pageNames = new Set<string>();
  const clear = () => {
    names.clear();
    pageNames.clear();
  };
  const defined = new Set<string>();
  let open = keepsTailwind;
  const read = new Map<string, SheetStep[]>();
  const stepsOf = (file: string) => {
    const steps = read.get(file) ?? (cache ? cache.get(file, () => readSteps(file)) : readSteps(file));
    if (!read.has(file)) {
      read.set(file, steps);
      for (const step of steps) {
        if ("define" in step) defined.add(step.define);
        else if ("open" in step) open = true;
      }
    }
    return steps;
  };
  // Read the installed sheet, not the CLI version. Older systems really do remove these utilities.
  const systemTheme = () => {
    clear();
    if (existsSync(tokens)) for (const step of stepsOf(tokens)) {
      if ("name" in step && step.fallback && !step.reset) names.add(step.name);
    }
  };
  const seen = new Set<string>();
  function visit(file: string) {
    if (seen.has(file)) return;
    seen.add(file);
    for (const step of stepsOf(file)) {
      if ("source" in step) {
        if (/^tailwindcss(?:\/|$)/.test(step.source)) {
          if (keepsTailwind && /^tailwindcss(?:\/(?:theme|index)(?:\.css)?)?$/.test(step.source)) visit(createRequire(file).resolve("tailwindcss/theme.css"));
        } else if (pkg && step.source === `${pkg}/tokens.css`) {
          systemTheme();
        } else {
          const target = step.source.startsWith(".") ? resolve(dirname(file), step.source) : packageSheet(file, step.source);
          if (target === tokens) systemTheme();
          else if (target && (files.has(target) || (!step.source.startsWith(".") && existsSync(target)))) visit(target);
          else {
            // Not a sheet of this project: it may reset the theme or define anything.
            if (step.source.startsWith(".")) clear();
            open = true;
          }
        }
      } else if (!("name" in step)) continue;
      else if (!step.reset) {
        (file === pageThemes && step.fallback ? pageNames : names).add(step.name);
      } else if (step.name.endsWith("*")) {
        const prefix = step.name.slice(0, -1);
        for (const set of [names, pageNames]) {
          // --spacing-* also removes the base multiplier --spacing.
          if (prefix.endsWith("-")) set.delete(prefix.slice(0, -1));
          for (const name of set) if (name.startsWith(prefix)) set.delete(name);
        }
      } else {
        names.delete(step.name);
        pageNames.delete(step.name);
      }
    }
  }
  try {
    if (files.has(entry)) visit(entry);
  } catch {
    // A missing package or unreadable theme cannot establish a utility's presence.
    clear();
    open = true;
  }
  for (const name of names) pageNames.delete(name);
  for (const file of files) {
    try {
      stepsOf(file);
    } catch {
      // The check reports a sheet that does not parse.
    }
  }
  cache?.prune(new Set(read.keys()));
  return { names, pageNames, defined, open };
}
