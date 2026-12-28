import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import { planVerify } from "@ptry/dashboard";
import { caseFixture } from "./fixture.js";

it.each([["grid.review-tracks", 5], ["stack.wrapping", 3]] as const)(
  "plans all %s probes in a disposable registry fixture", async (caseId, count) => {
    const root = mkdtempSync(join(tmpdir(), "pt-reference-"));
    try {
      const system = { source: resolve(import.meta.dirname, "../../../design-system") };
      writeFileSync(join(root, "pottery.config.ts"), "export default " + JSON.stringify({ system }));
      const fixture = await caseFixture(root, caseId);
      try {
        const plan = await planVerify({ root: fixture.root, caseId });
        expect(plan.targets).toHaveLength(count);
        expect(plan.targets.every(t => t.conditions.length === 2)).toBe(true);
      } finally { fixture.dispose(); }
      expect(existsSync(join(root, "pottery.lock"))).toBe(false);
      expect(existsSync(join(root, "src"))).toBe(false);
      expect(readdirSync(join(root, ".pottery/cache"))).toEqual([]);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
