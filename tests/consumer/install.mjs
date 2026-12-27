// Only generated paths inside this private fixture may be reset.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const cwd = import.meta.dirname;
const index = JSON.parse(readFileSync(join(cwd, "../../design-system/registry/index.json"), "utf8"));
const names = index.items.map(item => item.name).filter(name => !["effects", "motion-base"].includes(name));
for (const path of ["src/components/ui", "src/lib", ".pottery/base", "pottery.lock"]) {
  rmSync(join(cwd, path), { recursive: true, force: true });
}
execFileSync(process.execPath, [join(cwd, "../../packages/cli/dist/index.js"), "add", "--examples", ...names], { cwd });
