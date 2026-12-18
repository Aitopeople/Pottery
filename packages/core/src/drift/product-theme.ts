import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import postcss from "postcss";
import type { StampCache } from "../cache.js";
import type { ResolvedConfig } from "../config.js";

export type ThemeStep = { source: string } | { name: string; reset: boolean };

function declarations(file: string): ThemeStep[] {
  const steps: ThemeStep[] = [];
  const root = postcss.parse(readFileSync(file, "utf8"), { from: file });
  for (const node of root.nodes) {
    if (node.type !== "atrule") continue;
    if (node.name === "import") {
      const source = /^["']([^"']+)["'](?:\s+(?:source|layer)\([^)]*\))*$/.exec(node.params)?.[1];
      if (source) steps.push({ source });
    } else if (node.name === "theme" && !node.params.includes("prefix(")) {
      for (const decl of node.nodes ?? []) {
        if (decl.type === "decl" && decl.prop.startsWith("--")) {
          steps.push({ name: decl.prop, reset: decl.value.trim() === "initial" });
        }
      }
    }
  }
  return steps;
}

/** Follow the configured entry, never unrelated sheets, inline styles or JS plugins. */
export function productTheme(config: ResolvedConfig, files: Set<string>, cache?: StampCache<ThemeStep[]>): Set<string> {
  const entry = resolve(config.root, config.styles.global);
  const tokens = resolve(config.systemDir, "dist/tokens.css");
  const pkg = config.raw.system.package;
  const names = new Set<string>();
  const seen = new Set<string>();
  function visit(file: string) {
    if (seen.has(file)) return;
    seen.add(file);
    const read = () => declarations(file);
    for (const step of cache ? cache.get(file, read) : read()) {
      if ("source" in step) {
        if (/^tailwindcss(?:\/(?:theme|index)(?:\.css)?)?$/.test(step.source)) {
          visit(createRequire(file).resolve("tailwindcss/theme.css"));
        } else if (pkg && step.source === `${pkg}/tokens.css`) {
          // Pottery's generated sheet resets all defaults. Its own names are already indexed.
          names.clear();
        } else if (step.source.startsWith(".")) {
          const target = resolve(dirname(file), step.source);
          if (target === tokens || !files.has(target)) names.clear();
          else visit(target);
        }
      } else if (!step.reset) {
        names.add(step.name);
      } else if (step.name.endsWith("*")) {
        const prefix = step.name.slice(0, -1);
        // --spacing-* also removes the base multiplier --spacing.
        if (prefix.endsWith("-")) names.delete(prefix.slice(0, -1));
        for (const name of names) if (name.startsWith(prefix)) names.delete(name);
      } else {
        names.delete(step.name);
      }
    }
  }
  try {
    if (files.has(entry)) visit(entry);
  } catch {
    // A missing package or unreadable theme cannot establish a utility's presence.
    names.clear();
  }
  cache?.prune(seen);
  return names;
}
