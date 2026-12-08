// Copies the repository's skills/ into this package, so they ship with @ptry/cli and `pottery skills`
// installs the version that matches the CLI. Runs after tsc in `pnpm build`.
import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const from = fileURLToPath(new URL("../../../skills/", import.meta.url));
const to = fileURLToPath(new URL("../skills/", import.meta.url));
rmSync(to, { recursive: true, force: true });
if (existsSync(from)) cpSync(from, to, { recursive: true, filter: (src) => !/[\\/]evals([\\/]|$)/.test(src) });
