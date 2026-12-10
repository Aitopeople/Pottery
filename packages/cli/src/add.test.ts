import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setLocale } from "@ptry/core";
import { afterEach, describe, expect, it } from "vitest";
import { runAdd } from "./init.js";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  setLocale("en");
});

const empty = () => {
  const dir = mkdtempSync(join(tmpdir(), "pottery-add-"));
  dirs.push(dir);
  return dir;
};

describe("pottery add effect <name> --as <new-name>", () => {
  it("takes --as only after the word effect, with exactly one effect", async () => {
    setLocale("en");
    await expect(runAdd(empty(), ["grain"], { as: "film-grain" })).rejects.toThrow("--as copies a catalog effect: pottery add effect <name> --as <new-name>");
    await expect(runAdd(empty(), ["effect"], { as: "film-grain" })).rejects.toThrow("Name the effect");
    await expect(runAdd(empty(), ["effect", "grain", "glow"], { as: "film-grain" })).rejects.toThrow("--as copies one effect at a time");
    // Without --as, `effect` only says what follows: on to the usual install (which stops here for want of a config).
    await expect(runAdd(empty(), ["effect", "grain"], {})).rejects.toThrow("No config file");
  });

  it("says so in Korean", async () => {
    setLocale("ko");
    await expect(runAdd(empty(), ["grain"], { as: "film-grain" })).rejects.toThrow("--as는 카탈로그 효과를 복사한다");
  });
});
