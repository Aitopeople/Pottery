// The private test consumer is editable. Generate in a sibling project first,
// then replace only unchanged, lock-owned files. Never sweep a source folder.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

const root = import.meta.dirname;
const read = path => JSON.parse(readFileSync(path, "utf8"));
const hash = path => createHash("sha256").update(readFileSync(path)).digest("hex");
const index = read(join(root, "../../design-system/registry/index.json"));
const names = index.items.map(item => item.name).filter(name => !["effects", "motion-base"].includes(name));

function inventory(dir) {
  const files = new Map();
  const lock = join(dir, "pottery.lock");
  if (!existsSync(lock)) return files;
  for (const item of Object.values(read(lock).components)) {
    for (const [path, digest] of Object.entries(item.files)) {
      if (!/^src\/(?:components\/ui|lib)\/(?:[\w-]+\/)*[\w.-]+\.[jt]sx?$/.test(path)) throw Error("Unexpected fixture target " + path);
      files.set(path, digest);
      files.set(".pottery/base/" + path, digest);
    }
  }
  files.set("pottery.lock", hash(lock));
  return files;
}

const before = inventory(root);
const stage = mkdtempSync(join(dirname(root), ".consumer-"));
let retain = false;
try {
  for (const file of ["package.json", "tsconfig.json", "pottery.config.ts"]) copyFileSync(join(root, file), join(stage, file));
  execFileSync(process.execPath, [join(root, "../../packages/cli/dist/index.js"), "add", "--examples", ...names], { cwd: stage });
  const after = inventory(stage);
  if (after.size < 2) throw Error("Missing staged consumer files");
  const changes = [];
  // Validate the entire plan before touching the working fixture. Commit the lock last.
  const paths = new Set([...before.keys(), ...after.keys()]);
  paths.delete("pottery.lock");
  for (const path of [...paths, "pottery.lock"]) {
    const target = join(root, path), source = join(stage, path);
    for (let current = target; current !== root; current = dirname(current)) {
      if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink()) throw Error("Linked fixture path " + path);
    }
    const current = existsSync(target) ? hash(target) : undefined;
    if (after.has(path) && hash(source) !== after.get(path)) throw Error("Incomplete fixture output " + path);
    if (current === after.get(path)) continue;
    if (current && current !== before.get(path)) throw Error("Preserving local fixture edit in " + path);
    changes.push({ target, source, backup: join(stage, "previous", path), current, install: after.has(path) });
  }
  const undo = [];
  try {
    for (const { target, source, backup, current, install } of changes) {
      if ((existsSync(target) ? hash(target) : undefined) !== current) throw Error("Fixture changed during install " + target);
      if (current) {
        mkdirSync(dirname(backup), { recursive: true });
        renameSync(target, backup);
        undo.push(() => renameSync(backup, target));
      }
      if (install) {
        mkdirSync(dirname(target), { recursive: true });
        renameSync(source, target);
        undo.push(() => renameSync(target, source));
      }
    }
  } catch (error) {
    retain = true;
    for (const restore of undo.reverse()) restore();
    retain = false;
    throw error;
  }
} finally {
  if (retain) console.error("Fixture rollback incomplete. Preserved backup at " + stage);
  else rmSync(stage, { recursive: true, force: true });
}
