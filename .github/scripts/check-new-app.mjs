// Install the packed artifacts the way the README says, into apps their own generators just made, and build them.
// The repository's example shares its TypeScript settings and workspace links with the packages, so it cannot show
// what a product's stricter settings, pnpm's isolated node_modules or Next.js routing reject.
// Usage: node .github/scripts/check-new-app.mjs <pack dir> <empty work dir> [vite|next]
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const [packs, work, only] = process.argv.slice(2);
if (!packs || !work) throw new Error("Usage: node .github/scripts/check-new-app.mjs <pack dir> <empty work dir> [vite|next]");
const tarball = (id) => {
  const file = readdirSync(packs).find((name) => new RegExp(`^ptry-${id}-\\d.*\\.tgz$`).test(name));
  assert.ok(file, `No tarball for ${id} in ${packs}`);
  return `file:${resolve(packs, file).replaceAll("\\", "/")}`;
};
const overrides = Object.fromEntries(["core", "cli", "dashboard", "design-system"].map((id) => [`@ptry/${id}`, tarball(id)]));
mkdirSync(work, { recursive: true });

function app(name, create) {
  const root = resolve(work, name);
  const run = (command, cwd = root) => {
    console.log(`\n[${name}] ${command}`);
    return execSync(command, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 64 * 1024 * 1024, env: { ...process.env, POTTERY_LANG: "en", NEXT_TELEMETRY_DISABLED: "1" } });
  };
  const build = () => {
    try {
      run("pnpm run build");
    } catch (error) {
      console.error(error.stdout);
      throw new Error(`${name} does not build`);
    }
  };
  const read = (file) => readFileSync(join(root, file), "utf8");
  const write = (file, text) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const replace = (file, from, to) => {
    const text = read(file);
    assert.ok(from instanceof RegExp ? from.test(text) : text.includes(from), `${file} changed in the template: ${from}`);
    write(file, text.replace(from, to));
  };
  run(create, resolve(work));
  // Only @ptry/cli and @ptry/design-system are named, as in the README. The overrides make them the packed ones.
  write("pnpm-workspace.yaml", `overrides:\n${Object.entries(overrides).map(([id, spec]) => `  "${id}": ${JSON.stringify(spec)}`).join("\n")}\nstrictDepBuilds: false\n`);
  // `init` and `add` end by printing the packages still to install.
  const pottery = (command) => {
    const missing = /pnpm add (.+)/.exec(run(`pnpm pottery ${command}`))?.[1];
    if (missing) run(`pnpm add ${missing}`);
  };
  return { root, run, build, read, write, replace, pottery };
}

function registry(root) {
  return JSON.parse(readFileSync(join(root, "node_modules/@ptry/design-system/registry/index.json"), "utf8"));
}

function checkVite() {
  const { root, run, build, replace, pottery } = app("vite-app", "pnpm create vite@latest vite-app --template react-ts --no-interactive");
  run("pnpm add tailwindcss @tailwindcss/vite");
  run("pnpm add -D @ptry/cli @ptry/design-system");
  replace("vite.config.ts", 'import react from', 'import tailwindcss from "@tailwindcss/vite";\nimport { fileURLToPath, URL } from "node:url";\nimport react from');
  replace("vite.config.ts", "plugins: [react()],", 'plugins: [react(), tailwindcss()],\n  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },');
  replace("tsconfig.app.json", '"compilerOptions": {', '"compilerOptions": {\n    "paths": { "@/*": ["./src/*"] },');
  replace("src/main.tsx", "./index.css", "./styles/global.css");
  pottery("init --package @ptry/design-system --components button --no-skills");
  // The type check covers all of src, so every file `add` can copy meets the template's compiler settings.
  const index = registry(root);
  pottery(`add ${[...index.items, ...index.templates, ...index.effects, ...index.recipes].map((item) => item.name).join(" ")}`);
  build();
}

function checkNext() {
  const { root, run, build, read, write, replace, pottery } = app(
    "next-app", 'pnpm create next-app@latest next-app --ts --tailwind --app --src-dir --import-alias "@/*" --no-linter --use-pnpm --skip-install --disable-git --yes',
  );
  run("pnpm install");
  run("pnpm add -D @ptry/cli @ptry/design-system");
  pottery("init --package @ptry/design-system --components button --no-skills");
  replace("src/app/layout.tsx", "./globals.css", "../styles/global.css");
  build();

  const { items, templates } = registry(root);
  pottery(`add ${[...items, ...templates].map((item) => item.name).join(" ")}`);
  assert.ok(!existsSync(join(root, "src/pages")), "A template file is in src/pages, where Next.js makes it a route");
  replace("src/app/layout.tsx", /^/, 'import { ToastProvider } from "@/components/ui/toast";\n');
  replace("src/app/layout.tsx", /\{children\}(?=\s*<\/body>)/, "<ToastProvider>{children}</ToastProvider>");
  // Server routes: stateful components used directly, and the template pages whose props are all optional. The type
  // check covers the other templates.
  write("src/app/server-check/page.tsx", 'import { TimeField } from "@/components/ui/time-field";\nimport { Textarea } from "@/components/ui/textarea";\n\nexport default function Page() {\n  return <><TimeField aria-label="Start" /><Textarea aria-label="Note" /></>;\n}\n');
  for (const name of ["list-page", "queue-page", "inbox-page", "kanban-board", "calendar-page", "card-grid", "unified-results", "billing-page"]) {
    const page = /^export function (\w+)\(/m.exec(read(`src/screens/${name}.tsx`))?.[1];
    assert.ok(page, `${name}: no exported page component`);
    // Suspense: some pages read the current time, which Next.js does not prerender.
    write(`src/app/${name}/page.tsx`, `import { Suspense } from "react";\nimport { ${page} } from "@/screens/${name}";\n\nexport default function Page() {\n  return <Suspense><${page} /></Suspense>;\n}\n`);
  }
  build();
}

if (only !== "next") checkVite();
if (only !== "vite") checkNext();
console.log("\nNew apps build with the packed artifacts.");
