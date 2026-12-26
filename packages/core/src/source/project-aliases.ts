import { existsSync, globSync, readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { parseExpression } from "@babel/parser";
import { toPosix } from "../util.js";
import type { Node } from "../registry/analysis.js";

// Read JSONC as data. Never import a project's config or execute expressions.
function literal(node: Node): unknown {
  if (node.type === "ObjectExpression") return Object.fromEntries(node.properties.map((p: Node) => {
    if (p.type !== "ObjectProperty" || p.computed || p.key.type !== "StringLiteral") throw Error();
    return [p.key.value, literal(p.value)];
  }));
  if (node.type === "ArrayExpression") return node.elements.map(literal);
  if (node.type === "NullLiteral") return null;
  if (["BooleanLiteral", "NumericLiteral", "StringLiteral"].includes(node.type)) return node.value;
  throw Error();
}

/** Include separate app configs used by Vite and follow local base configs inside the checkout. */
export function projectAliases(root: string, defaults: Record<string, string>) {
  const aliases = { ...defaults };
  const configured = new Map<string, string>();
  const uncertain = new Set<string>();
  const configs = new Set(globSync(["tsconfig.json", "tsconfig.*.json", "jsconfig.json"], { cwd: root }));
  for (const file of configs) {
    try {
      const path = resolve(root, file);
      if (realpathSync(path) !== resolve(realpathSync(root), file)) throw Error();
      const config = literal(parseExpression(readFileSync(path, "utf8")) as Node) as {
        extends?: string | string[];
        compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> };
      };
      for (const base of [config.extends ?? []].flat()) {
        if (!base.startsWith(".")) throw Error();
        const target = resolve(dirname(path), base);
        const ref = toPosix(relative(root, existsSync(target) ? target : target + ".json"));
        if (isAbsolute(ref) || ref.startsWith("../")) throw Error();
        configs.add(ref);
      }
      const options = config.compilerOptions;
      for (const [pattern, targets] of Object.entries(options?.paths ?? {})) {
        if (!Array.isArray(targets) || targets.length !== 1) throw Error();
        const key = pattern.replace(/\/\*$/, "");
        const dir = targets[0].replace(/\/\*$/, "");
        if (!key || key.includes("*") || dir.includes("*") || pattern.endsWith("/*") !== targets[0].endsWith("/*")) throw Error();
        const target = resolve(dirname(path), options?.baseUrl ?? ".", dir);
        if (configured.has(key) && configured.get(key) !== target) throw Error();
        configured.set(key, target);
        // Explicit paths take precedence over the inferred @/components/ui prefixes.
        if (pattern.endsWith("/*")) {
          for (const prefix of Object.keys(defaults)) {
            if (prefix.startsWith(key + "/") && !configured.has(prefix)) delete aliases[prefix];
          }
        }
        aliases[key] = target;
      }
    } catch {
      uncertain.add(file);
    }
  }
  return { aliases, uncertain };
}
