import { existsSync, linkSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join, relative, resolve } from "node:path";
import { commitFileChanges, IncompleteRollbackError, type FileChange } from "../file-changes.js";
import { pick } from "../i18n/index.js";
import { sha256 } from "../tokens/source.js";
import { toPosix, writeFileAtomic } from "../util.js";

type Scope = "components" | "skills" | "copy";
type Stored = { path: string; before: string | null; after: string | null };
interface RecordData {
  schema: 1;
  root: string;
  scope: Scope;
  at: string;
  nonce: string;
  files: Stored[];
}

export interface InstallRecovery {
  id: string;
  scope: Scope;
  at: string;
  state: "completed" | "interrupted" | "restoring";
  bytes: number;
  files: { path: string; action: "restore" | "remove" | "unchanged" | "conflict" }[];
  conflicts: string[];
}

const dir = ".pottery/cache/install";
const invalid = () => new Error(pick({
  en: "Invalid installation record or unsafe path. Check .pottery/cache/install before continuing.",
  ko: "설치 기록이나 경로를 신뢰할 수 없습니다. .pottery/cache/install을 확인하세요.",
}));
const busy = () => new Error(pick({
  en: "Another installation is in progress. Retry after it finishes.",
  ko: "다른 설치 작업이 진행 중입니다. 완료 후 다시 시도하세요.",
}));
const unfinished = () => new Error(pick({
  en: "An installation was interrupted. Run pottery recovery before installing again.",
  ko: "중단된 설치가 있습니다. 다시 설치하기 전에 pottery recovery로 확인하세요.",
}));
const stale = () => new Error(pick({
  en: "Recovery changed or has conflicts. Review pottery recovery again. No files were restored.",
  ko: "복구 대상이 변경되었거나 충돌이 있습니다. pottery recovery로 다시 확인하세요. 파일을 복구하지 않았습니다.",
}));

// Neither project configuration nor a stored path may redirect a restore through a link.
function safePath(root: string, path: string, internal = false) {
  if (typeof path !== "string" || /[\\:\x00-\x1f]/.test(path) || (!internal && /^\.pottery\/cache(?:\/|$)/i.test(path))) throw invalid();
  let abs = resolve(root);
  for (const part of path.split("/")) {
    if (!part || /[ .]$/.test(part) || part.toLowerCase() === ".git") throw invalid();
    abs = join(abs, part);
    const stat = lstatSync(abs, { throwIfNoEntry: false });
    if (stat?.isSymbolicLink()) throw invalid();
  }
  return abs;
}

const validatePath = (root: string) => (abs: string) => {
  safePath(root, toPosix(relative(root, abs)));
};

function read(abs: string) {
  if (!existsSync(abs)) return undefined;
  const bytes = readFileSync(abs);
  const text = bytes.toString("utf8");
  if (!Buffer.from(text).equals(bytes)) throw invalid();
  return text;
}

function paths(root: string) {
  const file = (name: string) => safePath(root, dir + "/" + name, true);
  return { owner: file("writer"), pending: file("pending.json"), last: file("latest.json"), restoring: file("restoring.json") };
}

function live(pid: string | undefined) {
  if (pid === undefined) return false;
  if (!/^[1-9]\d*$/.test(pid)) throw invalid();
  try { process.kill(Number(pid), 0); return true; }
  catch (e) { return (e as NodeJS.ErrnoException).code !== "ESRCH"; }
}

// Claim the checkout before recording anything. A dead writer leaves a complete
// PID file and a separate recovery record. Never expire a slow but living writer.
function exclusive<T>(root: string, run: (p: ReturnType<typeof paths>) => T): T {
  const p = paths(root);
  const folder = safePath(root, dir, true);
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const tmp = join(folder, randomUUID());
  const claim = String(process.pid);
  writeFileSync(tmp, claim, { flag: "wx", mode: 0o600 });
  try {
    const pid = read(p.owner);
    if (live(pid)) throw busy();
    const claimPath = (file: string) => {
      try { linkSync(tmp, file); }
      catch (e) { if ((e as NodeJS.ErrnoException).code === "EEXIST") throw busy(); throw e; }
    };
    if (pid !== undefined) {
      // Serialize contenders reaping the same dead writer. Re-read after
      // claiming the reaper, so a delayed contender cannot remove a new writer.
      const reaper = p.owner + ".reap-" + pid;
      claimPath(reaper);
      try {
        if (read(p.owner) !== pid || live(pid)) throw busy();
        unlinkSync(p.owner);
        claimPath(p.owner);
      } finally { unlinkSync(reaper); }
    } else claimPath(p.owner);
    try { return run(p); }
    finally { if (read(p.owner) === claim) unlinkSync(p.owner); }
  } finally { unlinkSync(tmp); }
}

function decode(root: string, raw: string) {
  let data: RecordData;
  try { data = JSON.parse(raw); } catch { throw invalid(); }
  if (data?.schema !== 1 || data.root !== realpathSync(root) || !["components", "skills", "copy"].includes(data.scope) ||
      typeof data.at !== "string" || typeof data.nonce !== "string" || !Array.isArray(data.files) || !data.files.length) throw invalid();
  const seen = new Set<string>();
  for (const entry of data.files) {
    if (!entry || (entry.before !== null && typeof entry.before !== "string") ||
        (entry.after !== null && !/^[a-f0-9]{64}$/.test(entry.after))) throw invalid();
    const resolved = safePath(root, entry.path);
    const key = process.platform === "win32" ? resolved.toLowerCase() : resolved;
    if (seen.has(key)) throw invalid();
    seen.add(key);
  }
  return data;
}

/** No originals, file contents or absolute paths cross the dashboard boundary. */
function inspect(root: string) {
  const p = paths(root);
  const source = existsSync(p.restoring) ? p.restoring : existsSync(p.pending) ? p.pending : p.last;
  const raw = read(source);
  if (raw === undefined) return;
  const data = decode(root, raw);
  const changes: FileChange[] = [];
  const state = source === p.last ? "completed" : source === p.pending ? "interrupted" : "restoring";
  const files = data.files.map(({ path, before, after }): InstallRecovery["files"][number] => {
    const abs = safePath(root, path);
    const current = read(abs);
    const matches = (current === undefined ? null : sha256(current)) === after;
    if (!matches && (state === "completed" || (current ?? null) !== before)) return { path, action: "conflict" };
    changes.push({ abs, before: current, after: before ?? undefined });
    return { path, action: !matches ? "unchanged" : before === null ? "remove" : "restore" };
  });
  const report: InstallRecovery = {
    id: sha256(JSON.stringify([raw, state, files])).slice(0, 24), at: data.at, scope: data.scope, state, bytes: Buffer.byteLength(raw), files,
    conflicts: files.filter(f => f.action === "conflict").map(f => f.path),
  };
  return { report, changes, source };
}

export function installRecovery(root: string): InstallRecovery | undefined {
  const owner = paths(root).owner;
  if (live(read(owner))) throw busy();
  const report = inspect(root)?.report;
  if (live(read(owner))) throw busy();
  return report;
}

/** Undo a whole install, including its base mirrors and lock. Re-read under the writer guard. */
export function restoreInstall(root: string, id: string) {
  if (!/^[a-f0-9]{24}$/.test(id)) throw stale();
  return exclusive(root, p => {
    const current = inspect(root);
    if (!current || current.report.id !== id || current.report.conflicts.length) throw stale();
    const { changes, source, report } = current;
    // Interrupted installs coexist with a previous successful install. Keep the latter.
    if (source === p.last) renameSync(p.last, p.restoring);
    const file = source === p.last ? p.restoring : source;
    commitFileChanges(changes, () => unlinkSync(file), validatePath(root));
    return { id, restored: report.files.filter(f => f.action !== "unchanged").map(f => f.path) };
  });
}

export function commitRecoverable(root: string, files: FileChange[], scope: Scope) {
  const modified = files.filter(f => f.before !== f.after);
  if (!modified.length) {
    const p = paths(root);
    if (existsSync(p.pending) || existsSync(p.restoring)) throw unfinished();
    return commitFileChanges(files);
  }
  const record: RecordData = {
    schema: 1, root: realpathSync(root), scope, at: new Date().toISOString(), nonce: randomUUID(),
    files: modified.map(f => ({
      path: toPosix(relative(root, f.abs)), before: f.before ?? null, after: f.after === undefined ? null : sha256(f.after),
    })),
  };
  exclusive(root, p => {
    if (existsSync(p.pending) || existsSync(p.restoring)) throw unfinished();
    const ignore = safePath(root, dir + "/.gitignore", true);
    if (!existsSync(ignore)) writeFileSync(ignore, "*\n", { flag: "wx" });
    const raw = JSON.stringify(record);
    decode(root, raw);
    for (const f of modified) read(f.abs); // refuse lossy UTF-8 round trips
    writeFileAtomic(p.pending, raw);
    try {
      commitFileChanges(files, () => renameSync(p.pending, p.last), validatePath(root));
    } catch (e) {
      if (!(e instanceof IncompleteRollbackError)) unlinkSync(p.pending);
      throw e;
    }
  });
}
