// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { relatedFindings, VerificationPanel } from "./VerificationPanel.tsx";
import { linkedLab } from "./layoutLab.ts";
import { LatestChecks } from "./CheckEvidence.tsx";
import type { DashboardState, VerificationIssue } from "./api.ts";

it("groups matching signals without merging errors with observations or unrelated controls", () => {
  const issue: VerificationIssue = { target: "a", width: 360, scale: 1, engine: "chromium", lang: "ko", condition: "small", scheme: "light",
    rule: "label", nodes: [".action"], kind: "axe", severity: "error", observation: false, message: "missing name" };
  const groups = relatedFindings([issue, {...issue, target:"b"}, {...issue, observation:true}, {...issue, nodes:[".other"]}]);
  expect(groups.map(group => group.length)).toEqual([2,1,1]);
  expect(groups[0].map(r => r.target)).toEqual(["a","b"]);
});

it("shows a stress observation separately and links the same root font, size and language", async () => {
  const target = "src/components/ui/card.stories.tsx::Stress";
  const issue = { target, width: 360, height: 280, scale: 2, scheme: "light", lang: "ko",
    rule: "text-clipped", severity: "error", observation: true, condition: "viewport:360 textScale:2", message: "clipped" };
  const stress = { at: "2026-01-01", targets: 1, runs: 1, reused: 0, issues: [issue] };
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const standard = { ...stress, caseId: "card.rows", issues: [{ ...issue, condition: "baseline", scale: 1, observation: false }] };
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ stress, zoom: null, reflow: null, standard })));
  const box = document.createElement("div");
  const root = createRoot(box);
  try {
    await act(async () => root.render(createElement(VerificationPanel)));
    await act(async () => box.querySelector("button")!.click());
    expect(box.querySelector(".pill")?.textContent).toBe("Observation");
    expect(box.querySelector(".pill-error")).toBeNull();
    expect(linkedLab(box.querySelector("a")!.hash, target)?.lab).toMatchObject({ large: true, width: 360, height: 280, lang: "ko" });
    await act(async () => box.querySelector<HTMLButtonElement>(".drift-kinds button")!.click());
    expect(box.textContent).toContain("No saved results");
    expect(box.querySelector("li")).toBeNull();
    await act(async () => box.querySelectorAll<HTMLButtonElement>(".drift-kinds button")[3].click());
    expect(box.textContent).toContain("Partial development check · card.rows");
    expect(box.querySelector("li")?.textContent).toContain("baseline");
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it("shows selected review counts and suggests only installed, portable, deduplicated browser targets", async () => {
  const file = "src/components/card.stories.tsx";
  const stories = [
    [file, "Comparison"], [file, "Profile"], [file, "Failed"], [file, "Fresh"],
    ["src/bad;cmd/card.stories.tsx", "Unsafe"], ["src/../card.stories.tsx", "Parent"], ["local/card.stories.tsx", "Local"],
  ].map(([file, name]) => ({ file, name, id: file + "::" + name, title: "Card" }));
  const statuses = ["missing", "stale", "failed", "passed", "agent", "human", "human", "missing"];
  const checks = statuses.map((_, i) => ({
    id: "card.test." + i, validator: i === 7 ? "named-test" : i >= 4 ? "contextual-review" : "case-probe",
    targets: stories.map(s => "card.stories.tsx::" + s.name),
  }));
  const selected = [0, 1, 2, 3, 4, 5, 7];
  const views = Object.fromEntries(checks.map(({ id }, i) => [id, {
    status: statuses[i], selected: selected.includes(i), records: [], missing: [],
    retry: (i === 0 ? [0, 4, 5, 6] : i === 1 ? [0, 1] : i === 2 ? [2] : [3]).map(n => stories[n].id),
  }]));
  const item = { name: "card", previews: stories.slice(0, -1).map(s => s.file), checks: views, contract: { verificationCases: [{ checks }] } };
  const state = { catalog: [item], stories } as unknown as DashboardState;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const box = document.createElement("div");
  const root = createRoot(box);
  try {
    await act(async () => root.render(createElement(LatestChecks, { state })));
    expect(box.querySelector('[data-status="human"] b')?.textContent).toBe("1");
    expect(box.querySelector('[data-status="agent"] b')?.textContent).toBe("1");
    expect(box.querySelector("code")?.textContent).toBe("pnpm exec pottery verify " + stories.slice(0, 3).map(s => s.id).join(" "));
    expect(box.querySelector("button")).toBeNull();
    for (const view of Object.values(views)) view.selected = false;
    await act(async () => root.render(createElement(LatestChecks, { state: { ...state } })));
    expect(box.textContent).toBe("");
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
