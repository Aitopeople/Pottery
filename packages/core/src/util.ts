import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { globSync, linkSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { gitHeadId } from "./cache.js";

export const toPosix = (p: string) => p.split(sep).join("/");

/** Text without a leading byte-order mark (PowerShell 5 and older Notepad write one). */
export const stripBom = (text: string) => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);

/** JSON.parse that tolerates a BOM and names the file when the text is not JSON. */
export function parseJson<T>(text: string, file: string): T {
  try {
    return JSON.parse(stripBom(text)) as T;
  } catch (error) {
    throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

export function readJson<T>(file: string): T {
  return parseJson<T>(readFileSync(file, "utf8"), file);
}

const RETRYABLE = new Set(["EPERM", "EACCES", "EBUSY"]);

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Write through a temp file in the same directory and rename it over the target, so readers (Vite's
 * watcher, an editor) never see a half-written file and a crash mid-write leaves the old file intact.
 * On Windows a rename fails with EPERM/EBUSY while an antivirus scanner or indexer holds the target,
 * so it is retried briefly. The temp file is removed if the write does not complete.
 */
export function writeFileAtomic(file: string, content: string | Buffer, guard?: { check(): void; create: boolean }): void {
  const tmp = join(dirname(file), `.${basename(file)}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`);
  try {
    writeFileSync(tmp, content, { flag: "wx" });
    for (let attempt = 0; ; attempt++) {
      try {
        // A Windows retry may follow a concurrent editor save. Check again
        // after each backoff and create new paths without replacing a winner.
        guard?.check();
        if (guard?.create) linkSync(tmp, file);
        else renameSync(tmp, file);
        return;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (!code || !RETRYABLE.has(code) || attempt >= 5) throw error;
        sleepSync(20 * 2 ** attempt);
      }
    }
  } finally {
    rmSync(tmp, { force: true });
  }
}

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

// Called for every file found by every include pattern; compiling each glob once matters on large repos.
const compiledGlobs = new Map<string, RegExp>();

export function matchesAny(path: string, globs: string[]): boolean {
  return globs.some((g) => {
    let re = compiledGlobs.get(g);
    if (!re) compiledGlobs.set(g, (re = globToRegExp(g)));
    return re.test(path);
  });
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

// Each git call is a process spawn (~30 ms on Windows). A directory's repository root does not change
// while a process runs, and a file's HEAD content does not change until HEAD moves, so both are cached.
const roots = new Map<string, string | undefined>();
const headBlobs = new Map<string, string | undefined>();

export function gitRoot(dir: string): string | undefined {
  if (roots.has(dir)) return roots.get(dir);
  let root: string | undefined;
  try {
    root = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    root = undefined;
  }
  roots.set(dir, root);
  return root;
}

/** File contents at git HEAD, or undefined when the file is untracked or git is unavailable. */
export function gitShowHead(file: string): string | undefined {
  const dir = file.replace(/[\\/][^\\/]+$/, "");
  const head = gitHeadId(dir);
  const key = head && `${head}|${file}`;
  if (key && headBlobs.has(key)) return headBlobs.get(key);
  let text: string | undefined;
  try {
    const root = gitRoot(dir);
    if (root) {
      const rel = toPosix(relative(root, file));
      // The default 1 MB buffer would make large files look new (ENOBUFS → undefined).
      text = execFileSync("git", ["show", `HEAD:${rel}`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });
    }
  } catch {
    text = undefined;
  }
  if (key) {
    if (headBlobs.size > 500) headBlobs.clear();
    headBlobs.set(key, text);
  }
  return text;
}

export function readText(file: string): string {
  return readFileSync(file, "utf8");
}
