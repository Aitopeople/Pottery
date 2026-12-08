// Publishes the four packed @ptry tarballs with npm, skipping a version already on npm, so a re-run
// after a partial publish finishes the rest. Usage: node .github/scripts/publish.mjs <pack dir>
// DRY_RUN=1 passes --dry-run to npm publish.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const packDir = process.argv[2];
if (!packDir) throw new Error("usage: publish.mjs <pack dir>");
// Windows needs a shell to run npm.cmd; this only matters when trying the script locally. The shell
// joins arguments unquoted, so a path with a space is quoted there.
const shell = process.platform === "win32";
const arg = (value) => (shell && /\s/.test(value) ? `"${value}"` : value);

for (const dir of ["packages/core", "packages/dashboard", "packages/cli", "design-system"]) {
  const { name, version } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const spec = `${name}@${version}`;
  const tarball = join(packDir, `${name.slice(1).replace("/", "-")}-${version}.tgz`);
  if (!existsSync(tarball)) throw new Error(`${tarball} is missing: did the pack step run?`);
  if (isPublished(spec)) {
    console.log(`${spec} is already on npm, skipping`);
    continue;
  }
  const args = ["publish", arg(tarball), "--access", "public", ...(process.env.DRY_RUN ? ["--dry-run"] : [])];
  execFileSync("npm", args, { stdio: "inherit", shell });
}

/** True when npm has this exact version. A 404 means it doesn't; any other failure stops the release. */
function isPublished(spec) {
  try {
    return execFileSync("npm", ["view", spec, "version"], { encoding: "utf8", shell, stdio: "pipe" }).trim() !== "";
  } catch (error) {
    if (String(error.stderr ?? "").includes("E404")) return false;
    throw error;
  }
}
