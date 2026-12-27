import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";

it("installs only generated paths, keeping user files and the previous fixture on failure", () => {
  const root = mkdtempSync(join(tmpdir(), "consumer-stage-"));
  const target = "tests/consumer/";
  const put = (path, text) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  const read = path => readFileSync(join(root, target, path), "utf8");
  try {
    put("design-system/registry/index.json", '{"items":[{"name":"a"}]}');
    for (const file of ["tsconfig.json", "pottery.config.ts", "package.json"]) put(target + file, "{}");
    const installer = join(root, target, "install.mjs");
    copyFileSync(new URL("../tests/consumer/install.mjs", import.meta.url), installer);
    put(target + "src/lib/local.ts", "mine");
    put("packages/cli/dist/index.js", `
      const fs = require("node:fs");
      const text = process.env.SAMPLE;
      if (text === "fail") process.exit(1);
      const file = "src/lib/" + (text === "replace" ? "other" : "a") + ".ts";
      for (const prefix of ["", ".pottery/base/"]) {
        fs.mkdirSync(prefix + "src/lib", {recursive: true});
        fs.writeFileSync(prefix + file, text);
      }
      const hash = require("node:crypto").createHash("sha256").update(text).digest("hex");
      fs.writeFileSync("pottery.lock", JSON.stringify({components: {a: {files: {[file]: hash}}}}));
    `);
    const run = SAMPLE => execFileSync(process.execPath, [installer], { env: { ...process.env, SAMPLE }, stdio: "pipe" });
    run("first");
    const lock = read("pottery.lock");
    expect(() => run("fail")).toThrow();
    expect(read("pottery.lock")).toBe(lock);
    expect(read("src/lib/a.ts")).toBe("first");
    run("second");
    expect(read(".pottery/base/src/lib/a.ts")).toBe("second");
    put(target + "src/lib/a.ts", "local change");
    expect(() => run("replace")).toThrow(/Preserving local fixture edit/);
    expect(read("src/lib/a.ts")).toBe("local change");
    put(target + "src/lib/a.ts", "second");
    run("replace");
    expect(existsSync(join(root, target, "src/lib/a.ts"))).toBe(false);
    expect(read("src/lib/other.ts")).toBe("replace");
    expect(read("src/lib/local.ts")).toBe("mine");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30_000);
