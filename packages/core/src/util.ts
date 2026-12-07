import { execFileSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { relative, sep } from "node:path";

export const toPosix = (p: string) => p.split(sep).join("/");

/** Glob → RegExp supporting `**`, `*`, `?` and `{a,b}`. */
export function globToRegExp(glob: string): RegExp {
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
      const end = glob.indexOf("}", i);
      re += `(?:${glob.slice(i + 1, end).split(",").map((s) => s.replace(/[.+^$()|[\]\\]/g, "\\$&")).join("|")})`;
      i = end;
    } else re += ch.replace(/[.+^$()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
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
    return execFileSync("git", ["show", `HEAD:${rel}`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return undefined;
  }
}

export function readText(file: string): string {
  return readFileSync(file, "utf8");
}
