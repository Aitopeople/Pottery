import { execFileSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { relative, sep } from "node:path";

export const toPosix = (p: string) => p.split(sep).join("/");

/** Glob → RegExp supporting `**`, `*`, `?` and `{a,b}`. */
export function globToRegExp(glob: string): RegExp {
  return new RegExp(`^${globSource(glob)}$`);
}

/** Glob → regex source. Brace alternatives are globs themselves; an unclosed brace is literal. */
function globSource(glob: string): string {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (glob.startsWith("**/", i)) {
      re += "(?:.*/)?";
      i += 2;
    } else if (glob.startsWith("/**", i) && i + 3 === glob.length) {
      re += "(?:/.*)?";
      i += 2;
    } else if (glob.startsWith("**", i)) {
      re += ".*";
      i += 1;
    } else if (ch === "*") re += "[^/]*";
    else if (ch === "?") re += "[^/]";
    else if (ch === "{") {
      const end = closingBrace(glob, i);
      if (end < 0) {
        re += "\\{";
        continue;
      }
      re += `(?:${splitTopLevel(glob.slice(i + 1, end)).map(globSource).join("|")})`;
      i = end;
    } else re += ch.replace(/[.+^$()|[\]\\]/g, "\\$&");
  }
  return re;
}

function closingBrace(glob: string, open: number): number {
  let depth = 0;
  for (let i = open; i < glob.length; i++) {
    if (glob[i] === "{") depth++;
    else if (glob[i] === "}" && --depth === 0) return i;
  }
  return -1;
}

function splitTopLevel(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    if (body[i] === "{") depth++;
    else if (body[i] === "}") depth--;
    else if (body[i] === "," && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  return parts;
}

export function matchesAny(path: string, globs: string[]): boolean {
  return globs.some((g) => globToRegExp(g).test(path));
}

/** Files under `root` matching `include` and none of `exclude`, as posix paths relative to root. */
export function findFiles(root: string, include: string[], exclude: string[]): string[] {
  const out = new Set<string>();
  for (const pattern of include) {
    for (const file of globSync(pattern, { cwd: root, exclude: (p: string) => /(^|[\\/])node_modules$/.test(p) })) {
      const rel = toPosix(file);
      if (!matchesAny(rel, exclude)) out.add(rel);
    }
  }
  return [...out].sort();
}

export function gitRoot(dir: string): string | undefined {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return undefined;
  }
}

/** File contents at git HEAD, or undefined when the file is untracked or git is unavailable. */
export function gitShowHead(file: string): string | undefined {
  try {
    const root = gitRoot(file.replace(/[\\/][^\\/]+$/, ""));
    if (!root) return undefined;
    const rel = toPosix(relative(root, file));
    // The default 1 MB buffer would make large files look new (ENOBUFS → undefined).
    return execFileSync("git", ["show", `HEAD:${rel}`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return undefined;
  }
}

export function readText(file: string): string {
  return readFileSync(file, "utf8");
}
