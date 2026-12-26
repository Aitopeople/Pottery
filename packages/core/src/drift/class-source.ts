import { readFileSync, realpathSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileStamp } from "../cache.js";
import { parseModule } from "../registry/analysis.js";
import { toPosix } from "../util.js";
import { exportedStrings, type ReadClass } from "./bindings.js";

export type ClassInputs = Map<string, string>;

/** Shared by one scan. Only in-scope relative sibling modules can supply style constants. */
export function classSources(root: string, scope: () => string[]) {
  let allowed: Set<string> | undefined;
  let realRoot: string | undefined;
  const parsed = new Map<string, Map<string, string> | undefined>();
  const extensions = [".ts", ".tsx", ".js", ".jsx"];
  return (file: string, inputs: ClassInputs): ReadClass => (source, name) => {
    if (!/^\.\.?\//.test(source) || /[\\?#\0:]/.test(source)) return;
    const stem = resolve(root, dirname(file), source);
    const local = toPosix(relative(root, stem));
    if (!local || /^(?:\.\.(?:\/|$)|[a-z]:|\/)/i.test(local) || local.split("/").includes("node_modules")) return;
    const targets = extensions.some(ext => source.endsWith(ext)) ? [stem]
      : [stem, ...extensions.map(ext => stem + ext)];
    // Remember absences too. A newly created .tsx beside a .ts invalidates the old answer.
    const found = targets.filter(abs => {
      const stamp = fileStamp(abs);
      inputs.set(abs, stamp);
      return stamp !== "-";
    });
    if (found.length !== 1) return;
    const path = found[0];
    const rel = toPosix(relative(root, path));
    if (!extensions.some(ext => rel.endsWith(ext)) || !(allowed ??= new Set(scope())).has(rel)) return;
    if (!parsed.has(path)) {
      parsed.set(path, undefined);
      try {
        // Skip links, including links into excluded directories or outside the project.
        if (toPosix(relative(realRoot ??= realpathSync(root), realpathSync(path))) !== rel) return;
        const program = parseModule(rel, readFileSync(path, "utf8"));
        if (program) parsed.set(path, exportedStrings(program));
      } catch {
        // A disappearing file, parse failure or unreadable import is a review, never a clean check.
        return;
      }
    }
    return parsed.get(path)?.get(name);
  };
}
