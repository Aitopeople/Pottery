import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { setLocale } from "@ptry/core";
import { beforeAll, describe, expect, it } from "vitest";
import { runVerify } from "../test/verify.js";
import { planVerify } from "./verify.js";

// Slow: renders the language fixture in Chromium.
const root = join(import.meta.dirname, "../test/fixtures/language");
const story = (name: string) => `src/pages/${name}.stories.tsx::Default`;

function chromiumInstalled(): boolean {
  try {
    const { chromium } = createRequire(import.meta.url)("playwright") as { chromium: { executablePath(): string } };
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
}

describe.runIf(chromiumInstalled())("a page that is Korean by its lang attribute alone", () => {
  beforeAll(() => setLocale("en"));

  it("reports product text that only the preview translates, not what a story passes in", { timeout: 120_000 }, async () => {
    const plan = await planVerify({ root });
    expect(plan.targets.filter((t) => t.conditions.includes("lang:page")).map((t) => t.id).sort()).toEqual([
      "page:src/pages/members.tsx::MembersPage", "page:src/pages/orders.tsx::OrdersPage", story("members"), story("orders"),
    ]);
    const report = await runVerify({ root, conditions: ["lang:page"] });
    const found = Object.fromEntries(report.runs.map((r) => [r.target, r.findings.filter((f) => f.kind !== "axe")]));
    expect(Object.keys(found)).toHaveLength(4);
    expect(found[story("members")]).toEqual([]);
    expect(found["page:src/pages/members.tsx::MembersPage"]).toEqual([]);
    for (const id of [story("orders"), "page:src/pages/orders.tsx::OrdersPage"]) {
      expect(found[id], id).toMatchObject([{ kind: "language", severity: "warn" }]);
      expect(found[id][0].message).toContain('2 text(s) stay English that only the preview shows in Korean: "Order number" ("주문 번호"), "Save changes" ("변경 사항 저장").');
    }
  });
});
