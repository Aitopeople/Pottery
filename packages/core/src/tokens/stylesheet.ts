import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import postcss from "postcss";
import type { ResolvedConfig } from "../config.js";
import { stripBom, toPosix } from "../util.js";

/** A file a theme change writes, as the dashboard and the CLI preview it. */
export interface ThemeFile {
  display: string;
  abs: string;
  before: string;
  after: string;
  created: boolean;
}

/** Whether an `@import` in `global` names the project's file `rel`. */
export function importsStylesheet(params: string, global: string, root: string, rel: string): boolean {
  const match = params.match(/^(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s)]+))/i);
  const path = match?.[1] ?? match?.[2] ?? match?.[3];
  return !!path && resolve(dirname(global), path) === join(root, rel);
}

/**
 * The theme variables the project's own stylesheets name in `@theme`, from `file` through its relative imports. A name
 * given to keyframes there counts as its `--animate-*`. `skip` are generated sheets, which are not the product's.
 */
export function productThemeNames(file: string, skip: ReadonlySet<string>, seen = new Set<string>()): Set<string> {
  const names = new Set<string>();
  if (seen.has(file) || skip.has(file) || !existsSync(file)) return names;
  seen.add(file);
  for (const node of postcss.parse(stripBom(readFileSync(file, "utf8")), { from: file }).nodes) {
    if (node.type !== "atrule") continue;
    if (node.name === "import") {
      const path = /^(?:url\(\s*)?["']?(\.[^"')\s]+)/i.exec(node.params)?.[1];
      if (path) for (const name of productThemeNames(resolve(dirname(file), path), skip, seen)) names.add(name);
    } else if (node.name === "theme") for (const child of node.nodes ?? []) {
      if (child.type === "decl" && child.prop.startsWith("--") && child.value.trim() !== "initial") names.add(child.prop);
      else if (child.type === "atrule" && child.name === "keyframes") names.add(`--animate-${child.params.trim()}`);
    }
  }
  return names;
}

/**
 * The global stylesheet with an import of the generated file `rel` after its last import, or as it was when it already
 * has one. `text` is undefined when there is no import to follow: the order decides which theme wins, so it is not guessed.
 */
export function withStylesheetImport(before: string, config: ResolvedConfig, rel: string): { text?: string; statement: string } {
  const global = resolve(config.root, config.styles.global);
  const path = toPosix(relative(dirname(global), join(config.root, rel)));
  const statement = `@import "${path.startsWith(".") ? path : "./" + path}";`;
  const body = stripBom(before);
  const imports = postcss.parse(body).nodes.filter((n) => n.type === "atrule" && n.name === "import");
  if (imports.some((n) => n.type === "atrule" && importsStylesheet(n.params, global, config.root, rel))) return { text: before, statement };
  const last = imports.at(-1);
  if (!last) return { statement };
  const offset = last.source!.end!.offset + before.length - body.length;
  const prefix = before.slice(0, offset);
  const eol = before.includes("\r\n") ? "\r\n" : "\n";
  return { text: prefix + (prefix.endsWith(";") ? "" : ";") + eol + statement + before.slice(offset), statement };
}
