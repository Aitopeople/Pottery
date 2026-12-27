// The built server: Apply and undo in the Theme screen keep pottery/themes.css in step with the product's tokens.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, expect, it } from "vitest";
import { startDashboard, type DashboardServer } from "../dist/server/index.js";
import { testRun } from "../../../scripts/test-temp.mjs";
import { closeDashboard } from "../test/verify.js";

const repo = resolve(import.meta.dirname, "../../..");
const example = join(repo, "examples/order-table");
let server: DashboardServer | undefined;
let copy: ReturnType<typeof testRun> | undefined;
afterEach(async () => {
  await closeDashboard(copy, server?.close());
});

async function dashboard(kind: "source" | "package") {
  copy = testRun("dashboard");
  const root = join(copy.dir, "examples/order-table");
  const system = kind === "source" ? join(copy.dir, "design-system") : join(root, "node_modules/@ptry/design-system");
  for (const file of ["tokens", "registry", "dist/tokens.css", "package.json"]) cpSync(join(repo, "design-system", file), join(system, file), { recursive: true });
  for (const file of ["package.json", "tsconfig.json", ".pottery/preview.tsx", "src/lib/utils.ts", "src/lib/sample.ts"]) cpSync(join(example, file), join(root, file), { recursive: true });
  const write = (rel: string, text: string) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  };
  // The API-only fixture can close before Vite finishes prebundling. Keep the
  // optimizer output in the test run's temp root until all workers have exited.
  const cacheDir = mkdtempSync(join(tmpdir(), "theme-vite-"));
  cpSync(join(example, "vite.config.ts"), join(root, "example-vite.ts"));
  write("vite.config.ts", `import config from "./example-vite"; export default { ...config, cacheDir: ${JSON.stringify(cacheDir)} };`);
  write("pottery.config.mjs", `export default { system: ${kind === "source" ? '{ source: "../../design-system" }' : '{ package: "@ptry/design-system" }'} };`);
  write("src/styles/global.css", '@import "tailwindcss";\n@import "../../tokens.css";\n');
  write("tokens.css", "");
  write("pottery/themes/sale.json", JSON.stringify({ version: 1, scheme: "light", overrides: { "radius.lg": "20px", "color.surface.default": "#ffffff" } }));
  server = await startDashboard({ root, port: 15000 + 2 * Math.floor(Math.random() * 200) });
  const token = /name="pottery-token" content="([^"]+)"/.exec(await (await fetch(server.url)).text())![1];
  const post = async (route: string, body: unknown) => {
    const response = await fetch(new URL(`/api/${route}`, server!.url), { method: "POST", headers: { "content-type": "application/json", "x-pottery-token": token }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() as { files: string[]; contrast: { foreground: string }[] } };
  };
  const get = async (route: string) => (await fetch(new URL(`/api/${route}`, server!.url), { headers: { "x-pottery-token": token } })).json();
  return { root, post, get, sheet: () => (existsSync(join(root, "pottery/themes.css")) ? readFileSync(join(root, "pottery/themes.css"), "utf8") : undefined) };
}

it.each(["source", "package"] as const)("follows Apply and undo with system.%s", { timeout: 60_000 }, async (kind) => {
  const { post, get, sheet } = await dashboard(kind);
  // The product takes the page's own corner, so the page changes nothing there, until undo gives the product its old one.
  expect((await post("tokens/apply", { edits: { "radius.lg": "20px" } })).status).toBe(200);
  expect(sheet()).toContain('[data-page-theme="sale"]');
  expect(sheet()).not.toContain("--radius-lg");
  expect((await post("tokens/apply", { edits: { "radius.lg": "4px" } })).status).toBe(200);
  expect(sheet()).toContain("--radius-lg: 1.25rem;");

  const [last] = ((await get("changes")) as { entries: { id: string }[] }).entries;
  expect((await post("changes/revert", { id: last.id })).status).toBe(200);
  expect(sheet()).not.toContain("--radius-lg");
});

it("applies nothing when the page would become hard to read, and names it", { timeout: 60_000 }, async () => {
  const { root, post, sheet } = await dashboard("source");
  writeFileSync(join(root, "pottery/themes/sale.json"), JSON.stringify({ version: 1, scheme: "light", overrides: { "color.fg.default": "#555555", "color.surface.default": "#bbbbbb" } }));
  const edits = { "radius.lg": "4px" };
  const names = (failures: { foreground: string }[]) => failures.map((c) => c.foreground);
  expect(names((await post("tokens/preview", { edits })).body.contrast)).toContain("pottery/themes/sale.json color.fg.default");
  const refused = await post("tokens/apply", { edits });
  expect(refused.status).toBe(409);
  expect(sheet()).toBeUndefined();
  rmSync(join(root, "pottery/themes/sale.json"));
  expect((await post("tokens/apply", { edits })).status).toBe(200);
});
