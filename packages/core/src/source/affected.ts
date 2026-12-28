import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, posix, relative, resolve } from "node:path";
import { moduleReference, parseModule, walk } from "../registry/analysis.js";
import { htmlEntry } from "./html-entry.js";
import { toPosix } from "../util.js";

export interface AffectedSources {
  /** Project-relative roots that may consume a changed file, in caller order. */
  affected: string[];
  /** Conservatively included roots are not proof that all dynamic imports have been resolved. */
  review: { file: string; reason: "syntax" | "dynamic" | "unresolved" | "outside-root" | "read" }[];
}

const extensions = [".tsx", ".ts", ".jsx", ".js", ".mts", ".mjs", ".cts", ".cjs"];
const outside = (path: string) => isAbsolute(path) || path === ".." || toPosix(path).startsWith("../");

/** Follow local imports, re-exports and literal dynamic imports without loading project code. */
export function affectedSources(
  root: string, entries: readonly string[], changed: readonly string[], aliases: Record<string, string> = {},
): AffectedSources {
  const unique = [...new Set(entries.map(toPosix))];
  if (!changed.length) return { affected: [], review: [] };
  const { parents, review, dirty } = sourceGraph(root, unique, changed, aliases);
  // Set iteration visits newly added parents. It also terminates across re-export cycles.
  for (const file of dirty) for (const importer of parents.get(file) ?? []) dirty.add(importer);
  return { affected: unique.filter(file => dirty.has(file)), review };
}

/** One crawl for both the verify planner and dashboard inventory. Never execute the modules. */
export function sourceGraph(
  root: string, unique: readonly string[], changed: readonly string[], aliases: Record<string, string>,
  visit?: (file: string, source: string, program: import("../registry/analysis.js").Node) => void,
  edge?: (from: string, to: string, node: import("../registry/analysis.js").Node) => void,
  baseUrls: string[] = [],
) {
  const real = realpathSync(root);
  const dirty = new Set(changed.map(toPosix));
  const review: AffectedSources["review"] = [];
  const seen = new Set<string>();
  // A case-insensitive stat can succeed for a spelling absent from the inventory.
  // Avoid adding a second node for that file or treating the original as unused.
  const inventory = new Set(unique);
  const folded = new Set(unique.map(file => file.toLowerCase()));
  const parents = new Map<string, Set<string>>();
  const pending = [...unique];
  // A missing literal file has a bounded set of possible targets. Computed imports do not.
  const possible = new Set<string>();
  let unbounded = false;
  const prefix = Object.keys(aliases).sort((a, b) => b.length - a.length);
  const candidate = (file: string) => {
    if (dirty.has(file)) return true; // A deletion has no stat.
    return !!statSync(resolve(root, file), { throwIfNoEntry: false })?.isFile();
  };
  const resolveLocal = (file: string, source: string): string | null | undefined => {
    // A leading # may be a package import alias. Strip only a trailing asset query or fragment.
    const name = source[0] === "#" ? "#" + source.slice(1).split(/[?#]/, 1)[0] : source.split(/[?#]/, 1)[0];
    const key = prefix.find(k => name === k || name.startsWith(k + "/"));
    let raw = key ? resolve(root, aliases[key], name.slice(key.length + 1))
      : name.startsWith(".") ? resolve(root, dirname(file), name)
      : name.startsWith("/") ? resolve(root, "." + name) : undefined;
    if (!raw && baseUrls.length) {
      // Bare package names can also denote local modules under compilerOptions.baseUrl.
      const matches = baseUrls.map(dir => resolve(dir, name)).filter(abs => {
        const path = toPosix(relative(root, abs));
        if (outside(path)) { unbounded = true; return false; }
        return candidate(path) || extensions.some(ext => candidate(path.replace(/\.[cm]?jsx?$/, "") + ext) || candidate(path + "/index" + ext));
      });
      if (matches.length > 1) { unbounded = true; return undefined; }
      raw = matches[0];
    }
    if (!raw) {
      if (!/^(?:@\/|~\/|#)/.test(source)) return null;
      unbounded = true;
      return undefined;
    } // An external package is not a local dependency.
    const path = toPosix(relative(root, raw));
    if (outside(path) || path.split("/").includes("node_modules")) {
      unbounded = true;
      return undefined;
    }
    const stem = path.replace(/\.[cm]?jsx?$/, "");
    const paths = new Set([path, ...extensions.map(ext => stem + ext), ...extensions.map(ext => path + "/index" + ext)]);
    // Do not assume bundler extension precedence. Keep an ambiguous consumer with a reason.
    const matches = [...paths].filter(candidate);
    if (matches.length === 1 && (inventory.has(matches[0]) || !folded.has(matches[0].toLowerCase()))) return matches[0];
    for (const candidate of paths) possible.add(candidate.toLowerCase());
    return undefined;
  };

  for (const file of pending) {
    if (seen.has(file) || dirty.has(file)) continue;
    seen.add(file);
    const hold = (reason: AffectedSources["review"][number]["reason"]) => {
      if (reason !== "unresolved") unbounded = true;
      if (!dirty.has(file)) review.push({ file, reason });
      dirty.add(file);
    };
    try {
      const path = resolve(root, file);
      if (outside(relative(root, path)) || outside(relative(real, realpathSync(path)))) {
        hold("outside-root");
        continue;
      }
      // Only the component inventory opts MDX into this crawl. Parse standalone ESM
      // lines, never Markdown as code. Ambiguous imports suspend cleanup writes.
      const mdx = file.endsWith(".mdx") && inventory.has(file);
      // A framework template can reference modules outside its script blocks.
      if (inventory.has(file) && /\.(astro|vue|svelte)$/.test(file)) { hold("dynamic"); continue; }
      const html = /\.html?$/.test(file) && inventory.has(file);
      if (!mdx && !html && !extensions.some(ext => file.endsWith(ext))) continue;
      const source = readFileSync(path, "utf8");
      const esm = html ? htmlEntry(source) : mdx ? source.split(/\r?\n/).filter(line => /^\s*(?:import|export)\b/.test(line)).join("\n") : source;
      if (esm === undefined) { hold("dynamic"); continue; }
      if (mdx && /\b(?:import\s*[.(]|require\s*\()/.test(source)) hold("dynamic");
      const program = parseModule(file, esm);
      if (!program) {
        hold("syntax");
        continue;
      }
      visit?.(file, source, program);
      walk(program, node => {
        if (node.type === "CallExpression" && node.callee?.object?.type === "MetaProperty" && node.callee?.property?.name === "glob") {
          // Only the component inventory has every local module. The affected-test
          // planner has just its entries and must remain conservative.
          const [arg, options] = node.arguments;
          const pattern = arg?.type === "StringLiteral" ? arg.value : "";
          const simple = !options || (options.type === "ObjectExpression" && options.properties.every(
            (p: typeof node) => p.type === "ObjectProperty" && !p.computed && p.key.name === "eager" && p.value.type === "BooleanLiteral"));
          if (!visit || !edge || !simple || node.arguments.length > 2 ||
              !/^\.{1,2}\/(?:[\w.-]+\/)*\*[\w.-]*\.[cm]?[jt]sx?$/.test(pattern)) return hold("dynamic");
          const target = posix.join(posix.dirname(file), pattern);
          if (outside(target) || target.includes("node_modules/")) return hold("dynamic");
          const [prefix, suffix] = target.split("*");
          for (const dep of inventory) {
            if (!dep.startsWith(prefix) || !dep.endsWith(suffix) || dep.slice(prefix.length).includes("/")) continue;
            // A gallery discovers available stories. Removing a bundled story
            // doesn't break this wildcard. Explicit imports still guard the file.
            if (/\.stories\.[jt]sx?$/.test(file) && /\.stories\.[jt]sx?$/.test(dep)) continue;
            edge(file, dep, node);
            if (!parents.has(dep)) parents.set(dep, new Set());
            parents.get(dep)!.add(file);
          }
          return;
        }
        // Resolving a module by name requires the file to stay in place.
        const resolution = node.type === "CallExpression" && node.callee.type === "MemberExpression" &&
          node.callee.object.name === "require" && node.callee.property.name === "resolve";
        const ref = resolution ? { source: node.arguments[0]?.value } : moduleReference(node);
        if (!ref) return;
        if (typeof ref.source !== "string") { hold("dynamic"); return; }
        const dep = resolveLocal(file, ref.source);
        if (dep === null) return;
        if (!dep) { hold("unresolved"); return; }
        edge?.(file, dep, node);
        if (!parents.has(dep)) parents.set(dep, new Set());
        parents.get(dep)!.add(file);
        if (!seen.has(dep)) pending.push(dep);
      });
    } catch {
      hold("read");
    }
  }
  return { parents, review, dirty, possible, unbounded };
}

export function componentAliases(components: { alias: string; dir: string }) {
  const aliases: Record<string, string> = {};
  const alias = components.alias.split("/");
  const path = toPosix(components.dir).split("/");
  // Derive @/lib from @/components/ui -> src/components/ui, without assuming every app uses @.
  while (alias.length && path.length) {
    aliases[alias.join("/")] = path.join("/");
    if (alias.at(-1) !== path.at(-1)) break;
    alias.pop();
    path.pop();
  }
  return aliases;
}
