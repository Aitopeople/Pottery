// Every file `pottery add` copies must also compile in a product stricter than this repository. The flags are
// the ones in Vite's react-ts template. The effects config runs first: it also covers their tests.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { designSystemImports } from "../test/modules.ts";

const systemDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const posix = (path) => path.replaceAll("\\", "/");
const files = ["components", "effects", "recipes"].flatMap((folder) =>
  readdirSync(join(systemDir, folder)).flatMap((name) => {
    const item = join(systemDir, folder, name, "registry-item.json");
    if (!existsSync(item)) return [];
    return JSON.parse(readFileSync(item, "utf8")).files.map((f) => posix(join(systemDir, folder, name, f.path))).filter((f) => /\.tsx?$/.test(f));
  }));

const project = join(systemDir, "node_modules/.cache/pottery/tsconfig.shipped.json");
mkdirSync(dirname(project), { recursive: true });
writeFileSync(project, JSON.stringify({
  extends: posix(join(systemDir, "tsconfig.effects.json")),
  compilerOptions: {
    // Check the code copied into consumers against the ES2022 Intl surface.
    target: "ES2022",
    lib: ["ES2022", "DOM", "DOM.Iterable"],
    paths: Object.fromEntries([...designSystemImports(systemDir).byImport].map(([specifier, file]) => [specifier, [posix(file)]])),
    noUnusedLocals: true,
    noUnusedParameters: true,
    noFallthroughCasesInSwitch: true,
    erasableSyntaxOnly: true,
  },
  files: [...new Set(files), posix(join(systemDir, "test/table.types.tsx"))],
  include: [],
}, null, 2));

const tsc = join(dirname(createRequire(import.meta.url).resolve("typescript/package.json")), "bin/tsc");
for (const config of [join(systemDir, "tsconfig.effects.json"), project]) {
  const { status } = spawnSync(process.execPath, [tsc, "-p", config], { cwd: systemDir, stdio: "inherit" });
  if (status !== 0) process.exitCode = 1;
}
