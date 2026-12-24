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
