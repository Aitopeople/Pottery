import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TokenSet } from "../src/tokens/types.js";

export const NO_TOKENS = { semantic: [] } as unknown as TokenSet;

const dirs: string[] = [];

/** Remove the folders `temp` made; call it from afterEach. */
export function removeTemp(): void {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
}

export function temp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

export function write(file: string, content: string) {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
}

/** A design system with one stub component per name. */
export function system(options: { components?: string[] } = {}): string {
  const root = temp("pottery-system-");
  write(join(root, "package.json"), JSON.stringify({ name: "ds", version: "1.0.0" }));
  for (const name of options.components ?? ["utils", "page-shell", "table", "empty", "stat", "field", "switch", "date-picker"]) {
    const isLib = name === "utils";
    const file = isLib ? "utils.ts" : `${name}.tsx`;
    const title = name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());
    write(
      join(root, "components", name, "registry-item.json"),
      JSON.stringify({
        name,
        title,
        description: name === "date-picker" ? "A date input that opens a calendar" : name === "page-shell" ? "The frame a page starts from" : `The ${name} component`,
        registryDependencies: isLib || name === "page-shell" ? [] : ["utils"],
        files: [{ path: file, target: file, type: isLib ? "registry:lib" : "registry:ui" }],
        meta: { owner: "@ds", maturity: { "base-ui": "experimental" }, exports: isLib ? [] : [title] },
      }),
    );
    write(join(root, "components", name, file), `export const ${isLib ? "cn" : title} = () => null;\n`);
  }
  return root;
}

