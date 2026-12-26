import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it, expect } from "vitest";
import { adoptionReport } from "./init.js";

it("reports width aliases independently of CSS discovery order without copying product content", () => {
  const dir = mkdtempSync(join(tmpdir(), "pottery-width-"));
  try {
    mkdirSync(join(dir, "dist"));
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "dist/tokens.css"), "@theme { --*: initial; --spacing-promo: 4px; --spacing-xl: 1rem; }");
    writeFileSync(join(dir, "src/a.tsx"), '<p className="lg:max-w-promo w-xl w-full">Private</p>');
    writeFileSync(join(dir, "src/z.css"), "@theme { --container-promo: 50rem; }");
    const report = adoptionReport(dir, dir);
    expect(report.resetsTheme).toBe(true);
    expect(report.collisions).toMatchObject([{ utility: "max-w-promo", declared: true }, { utility: "w-xl", declared: false }]);
    expect(JSON.stringify(report)).not.toContain("Private");
    expect(readdirSync(dir)).toEqual(["dist", "src"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
