import { describe, expect, it } from "vitest";
import { capabilityTerms, readContract, validateContract, type ComponentContract } from "./contract.js";

const preview = "sample.stories.tsx::Check";
const source = [{ type: "registry:example", path: "sample.stories.tsx", target: "sample.stories.tsx",
  content: "export const Check = { keyboardFlow: [] }" }];
function fixture(): ComponentContract {
  return {
    version: 1,
    capabilities: [{ id: "sample.open", exports: ["Sample"], mode: "built-in", summary: "Open content" }],
    verificationCases: [{ id: "sample.keys", capabilities: ["sample.open"], given: "Closed", action: "Press Enter",
      expected: "Open", evidence: { kind: "keyboard", targets: [preview] } }],
    examples: [],
  };
}
const validate = (value?: ComponentContract) => validateContract("sample", import.meta.dirname, ["Sample"], source, value);

describe("registry contracts", () => {
  it("distinguishes unclassified installations from a contract with no examples", () => {
    validate();
    expect(readContract()).toBeUndefined();
    expect(readContract({ ...fixture(), version: 3 as 1 })).toBeUndefined();
    const value = fixture();
    validate(value);
    expect(capabilityTerms(value)).toBe("Open content");
    expect(readContract(value)?.examples).toEqual([]);
    value.examples.push({ id: "sample.article", capabilities: ["sample.open"], summary: "Article", target: preview });
    validate(value);
    expect(capabilityTerms(value)).toBe("Open content");
  });

  it("binds checks to a known validator, parent case, source and preview", () => {
    const value = fixture();
    const row = value.verificationCases[0];
    row.checks = [
      { id: "sample.keys.auto", method: "interaction", validator: "case-probe", expected: "Focus", targets: [preview] },
      { id: "sample.keys.review", method: "human", validator: "contextual-review", expected: "Spoken name", when: "Speech changes", targets: [preview] },
    ];
    expect(() => validate(value)).toThrow("invalid checks");
    row.evidence = { kind: "checks", targets: [preview] };
    expect(() => validate(value)).toThrow("invalid evidence");
    value.version = 2;
    validate(value);
    const mutations: [string, (checks: NonNullable<typeof row.checks>) => void][] = [
      ["invalid checks", a => { a.length = 0; }],
      ["duplicate id", a => a.push(a[0])],
      ["invalid check targets", a => { a[0].targets = ["foreign::Check"]; }],
      ["invalid check ", a => { a[0].id = "sample.other.auto"; }],
      ["invalid case probe", a => { a[0].targets = []; }],
      ["invalid case probe", a => { a[0].validator = "arbitrary" as "case-probe"; }],
      ["invalid browser conditions", a => { a[0].conditions = ["unknown"]; }],
      ["invalid browser conditions", a => { a[0].conditions = ["baseline", "baseline"]; }],
      ["invalid browser conditions", a => { a[1].conditions = ["baseline"]; }],
      ["invalid conditional review", a => { delete a[1].when; }],
    ];
    for (const [error, mutate] of mutations) {
      const copy = structuredClone(value);
      mutate(copy.verificationCases[0].checks!);
      expect(() => validate(copy)).toThrow(error);
    }
  });

  it("checks named tests for modules with no preview", () => {
    const value = fixture();
    value.version = 2;
    const row = value.verificationCases[0];
    row.evidence = { kind: "checks", targets: [] };
    row.checks = [{ id: "sample.keys.auto", method: "unit", validator: "named-test", file: "contract.test.ts",
      test: "checks named tests for modules with no preview", targets: [], expected: "No rendering required" }];
    const run = () => validateContract("sample", import.meta.dirname, ["Sample"], [], value);
    run();
    row.checks[0].test = "absent";
    expect(run).toThrow("invalid named test");
  });

  it("keeps a manual case without a preview distinct from automated evidence", () => {
    const value = fixture();
    value.verificationCases[0].evidence = { kind: "manual", targets: [] };
    validateContract("sample", import.meta.dirname, ["Sample"], [], value);
    expect(() => validate(value)).toThrow("unclassified preview");
    value.verificationCases[0].evidence = { kind: "keyboard", targets: [] };
    expect(() => validate(value)).toThrow("invalid evidence");
  });

  it("rejects unknown owners, cycles, duplicate IDs, missing sources and uncovered behavior", () => {
    const mutations: [string, (c: ComponentContract) => void][] = [
      ["unknown export", c => c.capabilities[0].exports.push("Other")],
      ["duplicate id", c => { c.verificationCases[0].id = "sample.open"; }],
      ["cyclic", c => { c.capabilities[0].uses = ["sample.open"]; }],
      ["unknown capability", c => c.verificationCases[0].capabilities.push("sample.unknown")],
      ["no verification", c => c.verificationCases.pop()],
      ["unknown preview", c => { c.verificationCases[0].evidence = { kind: "browser", targets: ["other::Check"] }; }],
      ["missing test", c => { c.verificationCases[0].evidence = { kind: "unit", file: "other.test.ts", test: "absent" }; }],
      ["invalid unit", c => { c.verificationCases[0].evidence = { kind: "unit", file: "../other.test.ts", test: "absent" }; }],
    ];
    for (const [error, mutate] of mutations) {
      const value = fixture();
      mutate(value);
      expect(() => validate(value)).toThrow(error);
    }
    expect(() => validateContract("sample", "", ["Sample", "Other"], source, fixture())).toThrow("unmapped export");
    expect(() => validateContract("sample", "", ["Sample"], [{ ...source[0], content: "export const Check = {}" }], fixture())).toThrow("missing keyboardFlow");
  });
});
