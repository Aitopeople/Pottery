import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { describe, expect, it } from "vitest";
import { DOCS } from "./docs";
import { CHUNK_IDS, chunkOrder, chunkSymbols, chunksCalledBy, isChunkId, STD } from "./index";
import { RANGE_KO, renderReference } from "./reference";

describe("standard chunks", () => {
  it("has exactly the chunks of the contract's table", () => {
    expect(CHUNK_IDS).toHaveLength(45);
    for (const id of CHUNK_IDS) expect(id).toMatch(/^(coord|noise|pattern|sdf|color|finish|composite)\.[a-z][A-Za-z0-9]*$/);
  });

  it("names only dependencies that exist, with no cycles", () => {
    for (const id of CHUNK_IDS) {
      for (const dep of STD[id].deps) expect(isChunkId(dep), `${id} → ${dep}`).toBe(true);
      const order = chunkOrder([id]);
      expect(order.at(-1)).toBe(id);
      // Every chunk comes after all of its own dependencies.
      order.forEach((c, i) => {
        for (const dep of STD[c].deps) expect(order.indexOf(dep), `${c} needs ${dep} first`).toBeLessThan(i);
      });
    }
    expect(() => chunkOrder(CHUNK_IDS)).not.toThrow();
  });

  it("orders the same set the same way whatever order it is given in", () => {
    const ids = ["noise.warp1", "color.ramp", "sdf.arc", "finish.dither"];
    expect(chunkOrder([...ids].reverse())).toEqual(chunkOrder(ids));
    expect(() => chunkOrder(["noise.nope"])).toThrow(/Unknown standard chunk "noise.nope"/);
  });

  it("declares every global with its group's prefix, and each name in one chunk only", () => {
    const owner = new Map<string, string>();
    for (const id of CHUNK_IDS) {
      const group = id.split(".")[0];
      const names = chunkSymbols(id);
      expect(names.length, id).toBeGreaterThan(0);
      for (const name of names) {
        expect(name.startsWith(`${group}_`) || name.startsWith(`${group.toUpperCase()}_`), `${id}: ${name}`).toBe(true);
        expect(owner.get(name) ?? id, `${name} is declared twice`).toBe(id);
        owner.set(name, id);
      }
      // Nothing a compiler adds itself.
      expect(STD[id].glsl, id).not.toMatch(/#version|#define|precision |uniform |\bmain\s*\(|\bstruct\b/);
    }
  });

  it("lists as dependencies exactly the other chunks it calls", () => {
    for (const id of CHUNK_IDS) {
      const called = chunksCalledBy(STD[id].glsl).filter((c) => c !== id);
      expect([...STD[id].deps].sort(), id).toEqual(called);
    }
  });

  it("never hashes with fract(sin(...))", () => {
    for (const id of CHUNK_IDS) {
      expect(STD[id].glsl, id).not.toMatch(/fract\s*\(\s*sin/);
      expect(DOCS[id].example.glsl, id).not.toMatch(/fract\s*\(\s*sin/);
    }
  });

  it("bounds every loop by a constant of at most 16, and fbm by 5", () => {
    for (const id of CHUNK_IDS) {
      for (const m of STD[id].glsl.matchAll(/for\s*\(\s*int\s+\w+\s*=\s*-?\d+\s*;\s*\w+\s*(<=?)\s*(\d+)\s*;/g)) {
        expect(Number(m[2]), id).toBeLessThanOrEqual(16);
      }
      expect(STD[id].glsl.match(/for\s*\(/g)?.length ?? 0, id).toBe(STD[id].glsl.match(/for\s*\(\s*int\s+\w+\s*=\s*-?\d+\s*;\s*\w+\s*<=?\s*\d+\s*;/g)?.length ?? 0);
    }
    expect(STD["noise.fbm"].glsl).toMatch(/for \(int i = 0; i < 5; i\+\+\)/);
  });

  it("documents every chunk in both languages", () => {
    for (const id of CHUNK_IDS) {
      const d = DOCS[id];
      for (const t of [d.summary, d.returns.text, d.cost.ops, ...d.mistakes, ...d.params.map((p) => p.text)]) {
        expect(t.en.trim(), id).not.toBe("");
        expect(t.ko.trim(), id).not.toBe("");
      }
      // Prose is written in Korean, not left in English (a parameter may be just a code name).
      for (const t of [d.summary, d.returns.text, ...d.mistakes]) expect(t.ko, id).toMatch(/[가-힣]/);
      expect(d.signatures.length, id).toBeGreaterThan(0);
      expect(d.mistakes.length, id).toBeGreaterThanOrEqual(2);
      expect(d.example.glsl, id).toMatch(/return\b/);
    }
    expect(DOCS["noise.warp2"].tier?.en).toMatch(/T2/);
  });

  it("has REFERENCE.md and REFERENCE.ko.md generated from the current docs", () => {
    for (const [lang, file] of [["en", "REFERENCE.md"], ["ko", "REFERENCE.ko.md"]] as const) {
      const onDisk = readFileSync(join(import.meta.dirname, "../../../effects/std", file), "utf8").replace(/\r\n/g, "\n");
      expect(onDisk === renderReference(lang), `${file} is out of date: run node design-system/scripts/effects-reference.mjs`).toBe(true);
    }
  });

  it("gives every worded range a Korean version", () => {
    // Words that read the same in both references: color spaces, GLSL and unit names.
    const shared = new Set(["linear", "premultiplied", "straight", "rgb", "rgba", "oklab", "bool", "min", "rad", "px", "halfsize", "width", "glow"]);
    for (const id of CHUNK_IDS) {
      const d = DOCS[id];
      for (const r of [d.returns.range, ...d.params.map((p) => p.range)]) {
        const words = (r.match(/[A-Za-z]{3,}/g) ?? []).filter((w) => !shared.has(w.toLowerCase()));
        if (words.length) expect(RANGE_KO[r], `${id}: "${r}"`).toBeDefined();
      }
    }
  });

  it("keeps the docs out of what a product installs, and installs everything the rest imports", () => {
    // Beside the shaders, the docs were 33 KB (gzip) of every page with an effect.
    const root = join(import.meta.dirname, "..");
    const item = JSON.parse(readFileSync(join(root, "registry-item.json"), "utf8")) as { files: { path: string }[] };
    const installed = new Set(item.files.map((f) => f.path));
    for (const file of ["docs", "costs", "reference", "testing"]) expect(installed).not.toContain(`std/${file}.ts`);
    for (const path of [...installed].filter((f) => /\.tsx?$/.test(f))) {
      const code = readFileSync(join(root, path), "utf8");
      for (const [, from] of code.matchAll(/(?:from|import)\s+"(\.[^"]+)"/g)) {
        const target = posix.join(posix.dirname(path), from);
        expect([`${target}.ts`, `${target}.tsx`, target].some((f) => installed.has(f)), `${path} imports ${from}, which is not installed`).toBe(true);
      }
    }
  });

  it("has a measured cost for every chunk", () => {
    for (const id of CHUNK_IDS) expect(DOCS[id].cost.relative, id).toBeGreaterThan(0);
  });
});
