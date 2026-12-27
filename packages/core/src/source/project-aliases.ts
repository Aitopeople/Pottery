import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync, globSync, readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { parseExpression } from "@babel/parser";
import { toPosix } from "../util.js";
import { parseModule, type Node } from "../registry/analysis.js";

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

// Inspect only static declarations. Never load Vite, its plugins or project code.
function viteAliases(file: string, path: string, add: (key: string, target: string) => void) {
  const source = readFileSync(path, "utf8");
  const program = parseModule(file, source);
  const exported = program?.body.find((n: Node) => n.type === "ExportDefaultDeclaration")?.declaration;
  const config = exported?.type === "CallExpression" && exported.callee.name === "defineConfig" ? exported.arguments[0] : exported;
  function entries(node: Node): [string, Node][] {
    if (node?.type !== "ObjectExpression") throw Error();
    return node.properties.map((p: Node) => {
      if (p.type !== "ObjectProperty" || p.computed) throw Error();
      return [p.key.name ?? p.key.value, p.value];
    });
  }
  const field = (obj: Node, name: string) => entries(obj).find(([key]) => key === name)?.[1];
  const resolver = field(config, "resolve");
  const aliases = resolver && field(resolver, "alias");
  if (!aliases) return;
  for (const [key, value] of entries(aliases)) {
    if (!key || key === "__proto__") throw Error();
    if (value.type === "StringLiteral" && isAbsolute(value.value)) {
      add(key, resolve(value.value));
      continue;
    }
    const expr = (n: Node) => source.slice(n.start, n.end);
    const arg = value.arguments?.[0];
    if (value.type === "CallExpression" && value.callee.name === "fileURLToPath" && value.arguments.length === 1 &&
        arg?.type === "NewExpression" && arg.callee.name === "URL" && arg.arguments.length === 2 &&
        arg.arguments[0].type === "StringLiteral" && expr(arg.arguments[1]) === "import.meta.url") {
      add(key, fileURLToPath(new URL(arg.arguments[0].value, pathToFileURL(path))));
    } else if (value.type === "CallExpression" && ["path.resolve", "resolve"].includes(expr(value.callee)) &&
        arg?.name === "__dirname" && value.arguments.slice(1).every((v: Node) => v.type === "StringLiteral")) {
      add(key, resolve(dirname(path), ...value.arguments.slice(1).map((v: Node) => v.value)));
    } else throw Error();
  }
}

/** Include separate app configs used by Vite and follow local base configs inside the checkout. */
export function projectAliases(root: string, defaults: Record<string, string>) {
  const aliases: Record<string, string> = Object.assign(Object.create(null), defaults);
  const baseUrls = new Set<string>();
  const configured = new Map<string, string>();
  const uncertain = new Set<string>();
  function add(key: string, target: string, prefix = true) {
    if (configured.has(key) && configured.get(key) !== target) throw Error();
    configured.set(key, target);
    if (prefix) for (const inferred of Object.keys(defaults)) {
      if (inferred.startsWith(key + "/") && !configured.has(inferred)) delete aliases[inferred];
    }
    aliases[key] = target;
  }
  const configs = new Set(globSync(["tsconfig.json", "tsconfig.*.json", "jsconfig.json", "vite.config.{js,mjs,cjs,ts,mts,cts}"], { cwd: root }));
  for (const file of configs) {
    try {
      const path = resolve(root, file);
      if (realpathSync(path) !== resolve(realpathSync(root), file)) throw Error();
      if (file.startsWith("vite.config.")) { viteAliases(file, path, add); continue; }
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
      if (options?.baseUrl) baseUrls.add(resolve(dirname(path), options.baseUrl));
      for (const [pattern, targets] of Object.entries(options?.paths ?? {})) {
        if (!Array.isArray(targets) || targets.length !== 1) throw Error();
        const key = pattern.replace(/\/\*$/, "");
        const dir = targets[0].replace(/\/\*$/, "");
        if (!key || key.includes("*") || dir.includes("*") || pattern.endsWith("/*") !== targets[0].endsWith("/*")) throw Error();
        const target = resolve(dirname(path), options?.baseUrl ?? ".", dir);
        add(key, target, pattern.endsWith("/*"));
      }
    } catch {
      uncertain.add(file);
    }
  }
  return { aliases, uncertain, baseUrls: [...baseUrls] };
}
