import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const repo = realpathSync(resolve(import.meta.dirname, ".."));
const id = createHash("sha256").update(repo).digest("hex").slice(0, 12);
const marker = ".pottery-owner.json";
// Keep OS fixtures outside the checkout (some tests look for Git ancestors).
// Products and dashboard copies need their real parent for module resolution.
const roots = {
  system: join(realpathSync(tmpdir()), "pottery-test-" + id),
  product: join(repo, "design-system", ".test-products"),
  dashboard: join(repo, "examples/order-table/.pottery/cache/test-runs"),
};

function directory(path) {
  if (!lstatSync(path).isDirectory() || realpathSync(path) !== path) throw Error("Unsafe temp path: " + path);
}

function running(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code !== "ESRCH"; // Access denied or indeterminate means keep it.
  }
}

function checkTree(path) {
  const stat = lstatSync(path);
  if (basename(path).toLowerCase() === ".git") throw Error("Protected Git data: " + path);
  if (stat.isFile() && stat.nlink === 1) return;
  if (!stat.isDirectory()) throw Error("Protected entry: " + path);
  for (const file of readdirSync(path)) checkTree(join(path, file));
}

// An orphaned browser can outlive both Vitest and the worker that launched it.
// On Windows, keep the whole stale run if even one file is open or the check fails.
function windowsBusy(dir) {
  if (process.platform !== "win32") return false;
  const check = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `
    $ErrorActionPreference = "Stop"
    $dir = $env:POTTERY_CANDIDATE
    foreach ($p in Get-CimInstance Win32_Process) {
      if ($p.CommandLine -and $p.CommandLine.IndexOf($dir, [StringComparison]::OrdinalIgnoreCase) -ge 0) { exit 1 }
    }
    Get-ChildItem -LiteralPath $dir -Recurse -Force -File | ForEach-Object {
      [IO.File]::Open($_.FullName, 'Open', 'Read', 'None').Dispose()
    }
  `], { env: { ...process.env, POTTERY_CANDIDATE: dir }, windowsHide: true, timeout: 15000 });
  return check.status !== 0;
}

function removeRun(root, dir, own = false) {
  if (dirname(dir) !== root || !/^run-[a-zA-Z0-9]{6}$/.test(basename(dir))) return false;
  directory(root);
  if (!existsSync(dir)) return false;
  directory(dir);
  const file = join(dir, marker);
  if (!existsSync(file) || !lstatSync(file).isFile()) return false;
  const owner = JSON.parse(readFileSync(file, "utf8"));
  if (owner.repo !== repo || owner.path !== dir || owner.version !== 1 || !Number.isSafeInteger(owner.pid) || owner.pid <= 0) return false;
  if (own ? owner.pid !== process.pid : running(owner.pid)) return false;
  const entries = readdirSync(dir).filter(name => name !== marker);
  if (!own && entries.some(name => /^worker-\d+$/.test(name) && running(Number(name.slice(7))))) return false;
  // Reject links, hard-linked files and Git data before removing anything. Leave
  // the marker until last so transient Windows locks can be retried next run.
  checkTree(dir);
  if (!own && windowsBusy(dir)) return false;
  for (const name of entries) rmSync(join(dir, name), { recursive: true, maxRetries: 3, retryDelay: 120 });
  unlinkSync(file);
  rmdirSync(dir);
  return true;
}

export function cleanTemp() {
  let removed = 0;
  for (const root of Object.values(roots)) {
    if (!existsSync(root)) continue;
    directory(root);
    for (const name of readdirSync(root)) {
      try {
        if (removeRun(root, join(root, name))) removed++;
      } catch (error) {
        console.warn("Kept test directory:", name, error.message);
      }
    }
  }
  return removed;
}

export function testRun(kind) {
  const root = roots[kind];
  // Validate the nearest existing ancestor before creating nested cache folders.
  let parent = root;
  while (dirname(parent) !== parent && !existsSync(parent)) parent = dirname(parent);
  directory(parent);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  directory(root);
  const dir = mkdtempSync(join(root, "run-"));
  const owner = { version: 1, repo, pid: process.pid, path: dir };
  writeFileSync(join(dir, marker), JSON.stringify(owner), { flag: "wx" });
  return { dir, close: () => removeRun(root, dir, true) };
}

// Vitest runs this once in the controller, including for direct vitest invocations.
export default function setup() {
  cleanTemp();
  const run = testRun("system");
  const previous = {};
  for (const key of ["TEMP", "TMP", "TMPDIR", "POTTERY_TEST_RUN"]) {
    previous[key] = process.env[key];
    process.env[key] = run.dir;
  }
  return () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    run.close();
    cleanTemp();
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log("Removed abandoned Pottery test directories:", cleanTemp());
}
