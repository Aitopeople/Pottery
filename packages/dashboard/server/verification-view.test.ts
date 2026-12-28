import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { caseSource } from "./case-links.js";
import { checkViews, readChecks, readReviews, reviewUpdate } from "./check-history.js";
import type { VerificationCase, VerificationCheck } from "@ptry/core";
import { DEFAULT_MATRIX, planConditions, type VerifyRun } from "./verify.js";
import { readKeyboardRecords, readVerification, saveVerification } from "./verification-view.js";

it("attributes a regression only to the same previously passing assertion and environment", () => {
  const root = mkdtempSync(join(tmpdir(), "ptry-change-"));
  try {
    const [base] = planConditions(DEFAULT_MATRIX, "pr").conditions;
    const run: VerifyRun = { target: "item::One", file: "item", screenshot: "example.png", condition: base.label, findings: [] };
    const check: VerificationCheck = { id: "item.size.auto", validator: "case-probe", method: "browser", expected: "fits", targets: [run.target] };
    const links = [{ id: "item.size", kind: "checks", checks: [check], targets: check.targets, expected: check.expected }];
    const issue = { kind: "flow" as const, rule: check.id, severity: "error" as const, message: "out of bounds" };
    const sample = (r: VerifyRun, c = base) => {
      saveVerification(root, [r], [c], links, "item.size");
      expect(readVerification(root).standard.caseId).toBe("item.size");
      return readVerification(root).standard.issues.map((e: {change: string}) => e.change);
    };
    const broken = { ...run, findings: [issue] };
    expect(sample(broken)).toEqual(["unknown"]);
    sample({ ...run, caseResults: [{ caseId: "item.size", checkId: check.id, at: "2026-01-01",
      status: "passed", actual: "fits" }] });
    expect(sample(broken)).toEqual(["regression"]);
    expect(sample({ ...run, findings: [issue, { ...issue, rule: "clip" }] })).toEqual(["existing","new"]);
    expect(sample(broken, { ...base, viewport: 711 })).toEqual(["unknown"]);
    check.expected = "different contract";
    expect(sample(broken)).toEqual(["unknown"]);
    expect(sample({ ...run, findings: [{ ...issue, rule: undefined }, issue] })).toEqual(["unknown", "unknown"]);
    expect(sample(broken)).toEqual(["unknown"]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

it("preserves stress observations across ordinary runs, including a distinct failed probe", () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-observations-"));
  try {
    const { conditions } = planConditions(DEFAULT_MATRIX, "full", true);
    const narrow = conditions.find(c => c.height === 640 && c.engine === "firefox")!;
    const base: VerifyRun = { target: "demo::Story", file: "demo", condition: narrow.label, screenshot: "x.png", findings: [] };
    expect(readVerification(root)).toEqual({ zoom: null, reflow: null, stress: null, standard: null });
    saveVerification(root, [
      { ...base, observations: [{ kind: "overflow", severity: "error", message: "wide" }] },
      { ...base, target: "demo::Crash", findings: [{ kind: "render", severity: "error", message: "failed" }], observations: [] },
    ], conditions);
    saveVerification(root, [{ ...base, condition: "browserZoom:2" }, { ...base, condition: "viewport:320", reused: true }], conditions);
    expect(readVerification(root)).toMatchObject({
      zoom: { runs: 1, issues: [] }, reflow: { runs: 1, reused: 1 },
      stress: { runs: 2, targets: 2, issues: [
        { observation: true, engine: "firefox", width: 320, height: 640, scale: 2, lang: "ko" },
        { observation: false, kind: "render" },
      ] },
    });
  } finally { rmSync(root, { recursive: true, force: true }); }
});

it("records only executed keyboard conditions and keeps them across render-only checks", () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-keyboard-"));
  try {
    const { conditions } = planConditions(DEFAULT_MATRIX, "full", true);
    const keyboard = { ...conditions[0], input: "keyboard" as const, label: "keyboard" };
    const run: VerifyRun = { target: "demo::Keys", file: "demo", condition: "keyboard", screenshot: "x.png",
      findings: [{ kind: "flow", severity: "error", message: "Focus left the dialog" }] };
    const link = { id: "demo.keys", kind: "keyboard", targets: [run.target], expected: "Focus stays" };
    saveVerification(root, [run], [keyboard], [link, { ...link, id: "demo.manual", kind: "manual" }]);
    saveVerification(root, [{ ...run, condition: "baseline", findings: [] }], conditions, [link]);
    const saved = readKeyboardRecords(root);
    expect(Object.keys(saved)).toEqual(["demo.keys"]);
    expect(saved[link.id].runs).toEqual([{ target: run.target, condition: run.condition, reused: false, errors: 1 }]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

it("binds records to the actual installed files, case and package version", () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-history-"));
  try {
    const entry = { implementation: "base-ui", version: "1", files: { "sample.tsx": "locked" } };
    const row = { id: "sample.focus", capabilities: ["sample.open"], given: "Closed", action: "Enter",
      expected: "Focus moves", evidence: { kind: "keyboard" as const, targets: ["sample.stories.tsx::Open"] } };
    const file = join(root, "sample.tsx");
    expect(caseSource(root, entry, row)).toBeUndefined();
    writeFileSync(file, "original");
    const first = caseSource(root, entry, row);
    expect(first).toBeTruthy();
    expect(caseSource(root, { ...entry, version: "2" }, row)).not.toBe(first);
    expect(caseSource(root, entry, { ...row, action: "Space" })).not.toBe(first);
    writeFileSync(file, "edited");
    expect(caseSource(root, entry, row)).not.toBe(first);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

it("keeps browser results per target and condition, exposes partial, unavailable, failed and stale checks", () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-observed-"));
  try {
    const entry = { implementation: "base-ui", version: "1", files: { "demo.stories.tsx": "locked" } };
    writeFileSync(join(root, "demo.stories.tsx"), "fixture");
    const targets = ["demo.stories.tsx::One", "demo.stories.tsx::Two"];
    const check: VerificationCheck = { id: "demo.focus.auto", method: "interaction", validator: "case-probe", expected: "Action visible", targets };
    const row: VerificationCase = { id: "demo.focus", checks: [check], capabilities: ["demo.open"], given: "Closed", action: "Enter",
      expected: "Focus moves", evidence: { kind: "manual", targets } };
    const link = { id: row.id, kind: "manual", checks: row.checks, targets, source: caseSource(root, entry, row, "v1"), expected: row.expected };
    const { conditions } = planConditions(DEFAULT_MATRIX, "pr");
    const render: VerifyRun = { target: targets[0], file: "demo.stories.tsx", condition: conditions[0].label, screenshot: "x.png", findings: [] };
    const pass = { caseId: row.id, checkId: check.id, status: "passed" as const, actual: "Action focused", at: new Date().toISOString() };
    const status = (stamp = "v1") => checkViews(root, entry, [row], stamp, readChecks(root), [])[check.id];
    saveVerification(root, [render, { ...render, target: "other::One", caseResults: [pass] }], conditions, [link]);
    expect(status()).toMatchObject({ status: "missing", selected: true, records: [] });
    saveVerification(root, [{ ...render, caseResults: [pass], reused: true }], conditions, [link]);
    expect(status()).toMatchObject({ status: "missing", missing: [targets[1] + " · baseline"], retry: [targets[1]], records: [{ reused: true, at: pass.at }] });
    const second = { ...render, target: targets[1] };
    saveVerification(root, [{ ...second, caseResults: [{ ...pass, status: "unavailable" }] }], conditions, [link]);
    expect(status().status).toBe("unavailable");
    saveVerification(root, [{ ...second, caseResults: [pass] }], conditions, [link]);
    expect(status().status).toBe("passed");
    saveVerification(root, [{ ...second, condition: conditions[1].label, caseResults: [{ ...pass, status: "failed" }] }], conditions, [link]);
    expect(status().status).toBe("failed");
    expect(status().retry).toEqual([targets[1]]);
    expect(status("v2").status).toBe("stale");
    saveVerification(root, [render], conditions);
    expect(status()).toMatchObject({ status: "failed", selected: false });
    expect(status().records).toHaveLength(3);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

it("binds contextual decisions to the relevant implementation, keeps unrelated decisions and never waives automatic errors", () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-review-"));
  try {
    const entry = { implementation: "base-ui", version: "1", files: { "demo.ts": "locked" } };
    writeFileSync(join(root, "demo.ts"), "implementation");
    const check: VerificationCheck = { id: "demo.ime.review", method: "human", validator: "contextual-review", expected: "One submit", targets: [], when: "IME changes" };
    const identity = { ...check, id: "demo.ime.agent", method: "agent" as const };
    const named: VerificationCheck = { id: "demo.ime.auto", method: "unit", validator: "named-test", expected: "submit once", file: "demo.test.ts", test: "IME", targets: [] };
    const row: VerificationCase = { id: "demo.ime", checks: [check, identity, named], capabilities: ["demo.submit"], given: "Typing", action: "Enter",
      expected: "Submit once", evidence: { kind: "manual", targets: [] } };
    const link = { id: row.id, kind: "manual", checks: row.checks, targets: [], expected: row.expected };
    const view = (before?: string, theme = "dark") => checkViews(root, entry, [row], "v1", readChecks(root), readReviews(before), theme);
    expect(view()[check.id].status).toBe("conditional");
    saveVerification(root, [], [], [link]);
    const pending = view()[check.id];
    expect(pending.status).toBe("human");
    expect(view()[named.id].status).toBe("missing");
    const decision = { id: check.id, revision: pending.revision!, outcome: "confirmed" as const, note: "One submit", environment: "Windows · Korean IME" };
    expect(reviewUpdate(undefined, decision, view()[named.id])).toBeUndefined();
    expect(reviewUpdate(undefined, { ...decision, outcome: "observed" }, pending)).toBeUndefined();
    const saved = reviewUpdate(undefined, decision, pending)!;
    expect(view(saved, "light")[check.id].status).toBe("confirmed");
    expect(reviewUpdate(saved, decision, view(saved)[check.id])).toBeUndefined();
    expect(reviewUpdate("invalid", decision, pending)).toBeUndefined();
    const agent = view(saved)[identity.id];
    const observed = reviewUpdate(saved, { ...decision, outcome: "observed", id: identity.id, revision: agent.revision! }, agent)!;
    expect(view(observed)[identity.id].status).toBe("observed");
    expect(view(observed, "light")[identity.id].status).toBe("agent");
    writeFileSync(join(root, "demo.ts"), "new implementation");
    expect(view(observed)[check.id].status).toBe("human");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

it("requires both comparison widths and retires old results after a failed render", () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-widths-"));
  try {
    const file = "card.stories.tsx";
    const entry = { implementation: "base-ui", version: "1", files: { [file]: "locked" } };
    writeFileSync(join(root, file), "fixture");
    const targets = [file + "::Comparison"];
    const check: VerificationCheck = { id: "card.rows.auto", method: "browser", validator: "case-probe", expected: "Rows align", targets };
    const row: VerificationCase = { id: "card.rows", checks: [check], capabilities: ["card.align"], given: "Cards", action: "Resize",
      expected: check.expected, evidence: { kind: "manual", targets } };
    const link = { id: row.id, kind: "manual", checks: row.checks, targets, source: caseSource(root, entry, row, "v1"), expected: row.expected };
    const { conditions } = planConditions(DEFAULT_MATRIX, "pr");
    const result = { caseId: row.id, checkId: check.id, status: "passed" as const, actual: "Aligned", at: new Date().toISOString() };
    const render: VerifyRun = { target: targets[0], file, condition: "viewport:360 input:touch", screenshot: "x.png", findings: [], caseResults: [result] };
    const status = () => checkViews(root, entry, [row], "v1", readChecks(root), [])[check.id].status;
    saveVerification(root, [render], conditions, [link]);
    expect(status()).toBe("missing");
    saveVerification(root, [{ ...render, condition: "baseline" }], conditions, [link]);
    expect(status()).toBe("passed");
    saveVerification(root, [{ ...render, caseResults: [], findings: [{ kind: "render", severity: "error", message: "Crash" }] }], conditions, [link]);
    expect(status()).toBe("missing");
  } finally { rmSync(root, { recursive: true, force: true }); }
});
