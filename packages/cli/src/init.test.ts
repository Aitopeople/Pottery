import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildRegistry, setLocale } from "@ptry/core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runAdd, runInit } from "./init.js";

let dir: string;
beforeEach(() => {
  setLocale("en");
  dir = mkdtempSync(join(tmpdir(), "pottery-init-"));
  write("ds/package.json", JSON.stringify({ name: "ds", version: "1.0.0" }));
  write("ds/dist/tokens.css", "");
  write("ds/components/utils/utils.ts", "export const cn = () => '';\n");
  write("ds/components/utils/registry-item.json", JSON.stringify({
    name: "utils", title: "Utils", description: "Helpers", files: [{ path: "utils.ts", target: "utils.ts", type: "registry:lib" }],
    meta: { owner: "@ds", maturity: { "base-ui": "beta" }, exports: [] },
  }));
  buildRegistry(join(dir, "ds"));
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

function write(file: string, content: string) {
  mkdirSync(join(dir, file, ".."), { recursive: true });
  writeFileSync(join(dir, file), content);
}
const read = (file: string) => readFileSync(join(dir, file), "utf8");
function printed() {
  const lines: string[] = [];
  vi.spyOn(console, "log").mockImplementation((line: string) => void lines.push(line));
  return lines;
}

it("writes a config that names only the package the product installed, and wraps long words", async () => {
  const lines = printed();
  write("app/package.json", JSON.stringify({ dependencies: { react: "19.0.0" } }));
  await runInit(join(dir, "app"), { system: "../ds", skills: false });
  const config = read("app/pottery.config.ts");
  expect(config).toContain('import type { PotteryConfig } from "@ptry/cli";');
  expect(config).not.toContain("@ptry/core");
  expect(config).not.toContain("rsc");
  expect(read("app/src/styles/global.css")).toMatch(/word-break: keep-all;.*\n\s*overflow-wrap: break-word;/);
  expect(lines.join("\n")).not.toContain("Next.js");
});

it.each(["init", "add"])("turns rsc on in a Next.js project with %s", async (command) => {
  const lines = printed();
  write("app/package.json", JSON.stringify({ dependencies: { next: "16.0.0" } }));
  const root = join(dir, "app");
  if (command === "init") {
    await runInit(root, { system: "../ds", skills: false });
    expect(lines.join("\n")).toContain("src/screens");
  } else await runAdd(root, ["utils"], { system: "../ds" });
  expect(read("app/pottery.config.ts")).toContain("  rsc: true,\n");
});

it("stops before writing in an app without a src folder, where @/ is the root, and says what to change", async () => {
  printed();
  write("app/package.json", JSON.stringify({ dependencies: { next: "16.0.0" } }));
  const root = join(dir, "app");
  const tsconfig = (target: string[]) => write("app/tsconfig.json", JSON.stringify({ compilerOptions: { paths: { "@/*": target } } }));
  tsconfig(["./*"]);
  await expect(runInit(root, { system: "../ds", skills: false })).rejects.toThrow('"@/*": ["./src/*", "./*"]');
  await expect(runAdd(root, ["utils"], { system: "../ds" })).rejects.toThrow("Nothing was written");
  expect(readdirSync(root).sort()).toEqual(["package.json", "tsconfig.json"]);
  // What the message asks for works.
  tsconfig(["./src/*", "./*"]);
  await runInit(root, { system: "../ds", skills: false });
  expect(read("app/src/lib/utils.ts")).toContain("cn");
});
