import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_COPY_KO, loadCopyRules, resolveCopy } from "./copy.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("copy rules", () => {
  it("reads the design system's voice and terms", () => {
    const copy = loadCopyRules(systemDir);
    expect(copy.source).toBe("system");
    expect(copy.ko.register).toBe("haeyo");
    expect(copy.terms.length).toBeGreaterThan(5);
    const honorific = copy.terms.find((t) => t.find === "하실 수")!;
    expect(honorific.regex.test("변경하실 수 있어요")).toBe(true);
    const english = copy.terms.find((t) => t.pattern?.includes("click here"))!;
    expect(english.regex.test("Click here to continue")).toBe(true);
  });

  it("falls back to Pottery's defaults without copy.json, and lets the product override both", () => {
    const empty = mkdtempSync(join(tmpdir(), "pottery-copy-"));
    dirs.push(empty);
    expect(loadCopyRules(empty)).toMatchObject({ source: "default", ko: DEFAULT_COPY_KO, terms: [] });
    const copy = resolveCopy({ ko: { rangeMark: "-" }, terms: [{ find: "끌올", use: "끌어올리기", why: { en: "No slang.", ko: "줄임말을 쓰지 않는다." } }] }, { ko: { register: "hapnida" }, terms: [{ pattern: "고객님께서", use: "고객님이", why: { en: "x", ko: "x" } }] });
    expect(copy.ko).toEqual({ ...DEFAULT_COPY_KO, rangeMark: "-", register: "hapnida" });
    expect(copy.terms.map((t) => t.use)).toEqual(["끌어올리기", "고객님이"]);
  });
});
