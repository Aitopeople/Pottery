import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { planPageThemes, readTokenSource, resolveConfig } from "@ptry/core";
import { afterAll, describe, expect, it } from "vitest";
import { createFormat } from "@/lib/format";
import type { LandingContent } from "../templates/shared/parts/landing";

/** A template that ships a page theme names it, holds the scheme it was checked in, and passes the build's contrast check. */
const system = resolve(import.meta.dirname, "..");
const templates = readdirSync(join(system, "templates")).filter((name) => existsSync(join(system, "templates", name, "theme.json")));
const root = mkdtempSync(join(tmpdir(), "pottery-page-themes-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("the templates' page themes", () => {
  it("cover the four landing pages", () => expect(templates).toEqual(["landing-demo", "landing-event", "landing-moment", "landing-output"]));

  it.each(templates)("%s", async (name) => {
    const text = readFileSync(join(system, "templates", name, "theme.json"), "utf8");
    const { contentIn } = (await import(`../templates/${name}/content.ts`)) as { contentIn: (f: ReturnType<typeof createFormat>) => LandingContent };
    const { theme } = contentIn(createFormat());
    expect(theme).toEqual({ page: name, ...(JSON.parse(text).scheme ? { scheme: JSON.parse(text).scheme } : {}) });
    const item = JSON.parse(readFileSync(join(system, "templates", name, "registry-item.json"), "utf8"));
    expect(item.files).toContainEqual({ path: "theme.json", target: `${name}.json`, type: "registry:theme" });
    // A title font is imported by its page and named among the packages `pottery add` asks for.
    const page = readFileSync(join(system, "templates", name, "page.tsx"), "utf8");
    const fonts = [...page.matchAll(/^import "(@fontsource[^"]+)";/gm)].map((m) => m[1]);
    expect(fonts.length > 0).toBe("font.display" in JSON.parse(text).overrides);
    const installed = ((item.dependencies ?? []) as string[]).map((spec) => spec.slice(0, spec.lastIndexOf("@")));
    expect(installed).toEqual(expect.arrayContaining(fonts));

    const config = resolveConfig(root, { system: { source: system } });
    const plan = planPageThemes(config, readTokenSource(system), { planned: new Map([[`pottery/themes/${name}.json`, text]]) });
    expect(plan.contrastFailures).toEqual([]);
  });
});
