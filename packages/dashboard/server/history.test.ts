import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ChangeHistory } from "./history.js";

const dirs: string[] = [];
const project = () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-history-"));
  dirs.push(root);
  return root;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** Write the file as the dashboard would, and record the write. */
const edit = (history: ChangeHistory, abs: string, after: string) => {
  const before = readFileSync(abs, "utf8");
  writeFileSync(abs, after);
  return history.record({ kind: "drift", title: "t", details: [], files: [{ display: "a.tsx", abs, before, after }] });
};

describe("ChangeHistory", () => {
  it("removes only the two newly created theme files on the first undo", () => {
    const root = project();
    mkdirSync(join(root, "pottery"));
    const history = new ChangeHistory(root);
    const files = ["pottery/theme.json", "pottery/theme.css", "global.css"].map(display => ({
      display, abs: join(root, display), before: "", after: display, created: display.startsWith("pottery/"),
    }));
    for (const f of files) writeFileSync(f.abs, f.after);
    const entry = history.record({ kind: "tokens", title: "Theme", details: [], files });
    history.revert(entry.id, () => true);
    expect(files.map(f => existsSync(f.abs))).toEqual([false, false, true]);
    expect(readFileSync(files[2].abs, "utf8")).toBe("");
  });

  it("lists a recorded write with its diff and reverts it", () => {
    const root = project();
    const abs = join(root, "a.tsx");
    writeFileSync(abs, "one\ntwo\n");
    const history = new ChangeHistory(root);
    const entry = edit(history, abs, "one\n2\n");

    const [listed] = history.list();
    expect(listed.revertable).toBe(true);
    expect(listed.files[0].diff.map((l) => l.type + l.text)).toEqual([" one", "-two", "+2", " "]);
    expect(history.touches(abs)).toBe(true);

    history.revert(entry.id, () => true);
    expect(readFileSync(abs, "utf8")).toBe("one\ntwo\n");
    expect(history.list()[0].revertable).toBe(false);
    expect(history.touches(abs)).toBe(false);
  });

  it("refuses to revert over a newer edit and outside the allowed paths", () => {
    const root = project();
    const abs = join(root, "a.tsx");
    writeFileSync(abs, "one\n");
    const history = new ChangeHistory(root);
    const entry = edit(history, abs, "two\n");
    writeFileSync(abs, "three\n");
    expect(history.list()[0].revertable).toBe(false);
    expect(() => history.revert(entry.id, () => true)).toThrow();
    expect(() => history.revert(entry.id, () => false)).toThrow();
    expect(readFileSync(abs, "utf8")).toBe("three\n");
  });

  it("survives a restart and explains a file back to HEAD through its writes", () => {
    const root = project();
    const abs = join(root, "a.tsx");
    writeFileSync(abs, "head\n");
    edit(new ChangeHistory(root), abs, "first\n");
    const reopened = new ChangeHistory(root);
    edit(reopened, abs, "second\n");
    expect(reopened.list()).toHaveLength(2);
    expect(reopened.explains(abs, "second\n", "head\n")).toBe(true);
    expect(reopened.explains(abs, "second\r\n", "head\n")).toBe(true);
    expect(reopened.explains(abs, "edited by hand\n", "head\n")).toBe(false);
    expect(reopened.touches(join(root, "other.tsx"))).toBe(false);
  });
});
