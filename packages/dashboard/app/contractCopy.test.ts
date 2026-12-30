import { globSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ComponentContract } from "@ptry/core";
import { expect, it } from "vitest";
import { conditionLabel, contractCopy, previewName, styleName } from "./contractCopy.ts";

it("has Korean display text for the bundled capabilities, verification cases and examples", () => {
  const cwd = resolve(import.meta.dirname, "../../../design-system");
  const missing = new Set<string>();
  const verify = (source?: string) => {
    if (source && !/[가-힣]/.test(contractCopy(source, "ko"))) missing.add(source);
  };
  const preview = (target: string) => {
    const name = target.split("::")[1];
    if (previewName(name, "ko") === name) missing.add(target);
  };
  for (const folder of ["components", "effects", "recipes"]) {
    const paths = globSync(folder + "/*/registry-item.json", { cwd });
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      const contract: ComponentContract | undefined = JSON.parse(readFileSync(join(cwd, path), "utf8")).meta?.contract;
      if (!contract) continue;
      for (const c of contract.capabilities) {
        verify(c.summary);
        verify(c.caller);
      }
      for (const c of contract.verificationCases) {
        [c.given, c.action, c.expected].forEach(verify);
        if (c.evidence.kind !== "unit") c.evidence.targets.forEach(preview);
        for (const check of c.checks ?? []) {
          verify(check.expected);
          verify(check.when);
          for (const label of check.conditions ?? []) if (conditionLabel(label, "ko") === label) missing.add(label);
        }
      }
      for (const e of contract.examples) {
        verify(e.summary);
        preview(e.target);
      }
    }
  }
  expect([...missing]).toEqual([]);
});

it("preserves English source, unknown custom text and identifiers", () => {
  const original = "Compose tabular headers, rows and optional expandable details";
  expect(contractCopy(original, "ko")).toContain("머리글");
  expect(contractCopy(original, "en")).toBe(original);
  expect(contractCopy("Editorial layout", "ko")).toBe("Editorial layout");
  expect(previewName("Faded", "en")).toBe("Faded");
  expect(previewName("toString", "ko")).toBe("toString");
  expect(conditionLabel("viewport:360 input:touch", "ko")).toBe("360px 터치");
});

it("localizes table preview styles without changing unknown values", () => {
  expect(styleName("overflowMode", "ko")).toBe("긴 텍스트");
  expect(styleName("compact", "ko")).toBe("조밀하게");
  expect(styleName("compact", "en")).toBe("compact");
  expect(styleName("custom", "ko")).toBe("custom");
});
