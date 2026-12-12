// The root build runs this after the CLI. Prepack also runs it for local packs.
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const systemDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(systemDir, "../packages/cli/dist/index.js");
for (const command of ["tokens", "registry"]) {
  execFileSync(process.execPath, [cli, command, "build", "--lang", "en"], { cwd: systemDir, stdio: "inherit" });
}
