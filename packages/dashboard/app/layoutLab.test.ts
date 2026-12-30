import { describe, it, expect } from "vitest";
import { labLink, linkedLab, validReport } from "./layoutLab.ts";

describe("reproducible view settings", () => {
  const story = "src/pages/구성 요소.stories.tsx::Default";
  const address = { origin: "http://localhost:4704", pathname: "/", hash: "#components/stale?draft=private" };
  const lab = { width: 320, height: 640, large: true, lang: "ko", rtl: false, compact: true } as const;

  it("round-trips only the current story and supported conditions, including page links", () => {
    const link = new URL(labLink(address, story, { ...lab, ...{ values: "private" } }, "dark"));
    expect(link.href).not.toMatch(/private|stale/);
    expect(link.search).toBe("");
    expect(linkedLab(link.hash, story)).toEqual({ lab, scheme: "dark" });
    expect(linkedLab(link.hash, "other")).toBeUndefined();
    expect(labLink({ ...address, hash: "#pages/page" }, story, lab, "dark")).toContain("#pages/");
    expect(labLink(address, "page:order.tsx", lab, "light")).toContain("#pages/");
  });

  it.each(["0", "-1", "3000", "2e3", "NaN", "320.5", "huge"])("rejects unsafe size %s", size => {
    const hash = new URL(labLink(address, story, lab, "light")).hash;
    expect(linkedLab(hash.replace("320", size), story)).toBeUndefined();
  });

  it("does not turn old, partial or malformed reports into a pass", () => {
    const issue = { severity: "error", rule: "document-width", message: "365px > 360px", nodes: ["main"], boxes: [] };
    const r = { id: story, revision: "2", failed: false, count: 1, guides: [], width: 360, height: 280, issues: [issue] };
    expect(validReport(r, story, "2")).toBe(true);
    const item = { container: true, measured: 500, boundary: 480, before: 519 };
    expect(validReport({ ...r, boundaries: { partial: false, items: [item] } }, story, "2")).toBe(true);
    const buttons = { groups: [{ variant: "soft", total: 4, rows: 3 }], bordered: 1, rowBorders: 0,
      icons: 0, pressed: 2, expanded: 0, busy: 0, disabled: 1 };
    expect(validReport({ ...r, buttons }, story, "2")).toBe(true);
    const composition = { partial: false, regions: [{ area: "header", width: 360, height: 44, row: 4, column: null }],
      icons: [{ area: "nav", size: 16, target: 44, count: 2 }] };
    expect(validReport({ ...r, composition }, story, "2")).toBe(true);
    for (const override of [
      { composition: { ...composition, regions: [{ ...composition.regions[0], area: "private text" }] } },
      { composition: { ...composition, icons: [{ ...composition.icons[0], size: -1 }] } },
      { composition: { ...composition, icons: [{ ...composition.icons[0], matched: 6 }] } },
      { composition: { ...composition, icons: [{ ...composition.icons[0], source: "private text" }] } },
      { composition: { ...composition, regions: Array(17).fill(composition.regions[0]) } },
      { buttons: { ...buttons, rowBorders: 2 } },
      { buttons: { ...buttons, groups: [{ variant: "private label", total: 1, rows: 0 }] } },
      { buttons: { ...buttons, groups: [...buttons.groups, ...buttons.groups] } },
      { boundaries: { partial: false, items: [{ ...item, before: 2560 }] } },
      { boundaries: { partial: false, items: [{ ...item, measured: NaN }] } },
      { id: "other" }, { revision: "1" }, { failed: null }, { count: 0 }, { issues: [] },
      { issues: [{ ...issue, nodes: [{}] }] }, { issues: [{ ...issue, boxes: [{ x: NaN }] }] },
    ]) expect(validReport({ ...r, ...override }, story, "2")).toBe(false);
  });
});
