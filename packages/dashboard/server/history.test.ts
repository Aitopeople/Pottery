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
  it("restores source and generated files together if the history cannot be saved", () => {
    const root = project();
    const abs = join(root, "global.css");
    const generated = join(root, "tokens.css");
    const theme = join(root, "pottery/theme.json");
    const history = new ChangeHistory(root);
    writeFileSync(abs, "original");
    writeFileSync(generated, "old tokens");
    mkdirSync(join(root, ".pottery/cache/history.json"), { recursive: true });
    const files = [
      { display: "pottery/theme.json", abs: theme, before: "", after: "custom", created: true },
      { display: "global.css", abs, before: "original", after: "updated" },
    ];
    expect(() => history.apply({ kind: "tokens", title: "theme", details: [], files },
      [{ abs: generated, before: "old tokens", after: "new tokens" }])).toThrow();
    expect(history.list()).toEqual([]);
    expect(readFileSync(abs, "utf8")).toBe("original");
    expect(readFileSync(generated, "utf8")).toBe("old tokens");
    expect(existsSync(theme)).toBe(false);
  });

  it("preserves an unreadable history and the edited source", () => {
    const root = project();
    const file = join(root, ".pottery/cache/history.json");
    const abs = join(root, "a.tsx");
    mkdirSync(join(root, ".pottery/cache"), { recursive: true });
    writeFileSync(file, "[{");
    writeFileSync(abs, "prior");
    const history = new ChangeHistory(root);
    const files = [{ display: "a.tsx", abs, before: "prior", after: "changed" }];
    expect(() => history.apply({ kind: "props", title: "test", details: [], files })).toThrow(/history\.json/);
    expect(readFileSync(file, "utf8")).toBe("[{");
    expect(readFileSync(abs, "utf8")).toBe("prior");
  });

  it("leaves undo retryable if a generated target changed, and never lists generated diffs", () => {
    const root = project();
    const abs = join(root, "seeds.json");
    const generated = join(root, "tokens.css");
    writeFileSync(abs, "prior");
    writeFileSync(generated, "old tokens");
    const history = new ChangeHistory(root);
    const files = [{ display: "seeds.json", abs, before: "prior", after: "changed" }];
    history.apply({ kind: "tokens", title: "theme", details: [], files, rebuild: true },
      [{ abs: generated, before: "old tokens", after: "new tokens" }]);
    const [entry] = history.list();
    expect(entry.files.map(f => f.display)).toEqual(["seeds.json"]);
    const undo = () => history.revert(entry.id, () => true, () => [
      { abs: generated, before: "new tokens", after: "old tokens" },
    ]);
    writeFileSync(generated, "project edit");
    expect(undo).toThrow(/tokens\.css/);
    expect(readFileSync(abs, "utf8")).toBe("changed");
    expect(readFileSync(generated, "utf8")).toBe("project edit");
    expect(history.list()[0].revertable).toBe(true);
    writeFileSync(generated, "new tokens");
    undo();
    expect(readFileSync(abs, "utf8")).toBe("prior");
    expect(readFileSync(generated, "utf8")).toBe("old tokens");
    expect(new ChangeHistory(root).list()[0].revertable).toBe(false);
  });

  it("does not report a failed save as a change in memory", () => {
    const root = project();
    const abs = join(root, "a.tsx");
    const history = new ChangeHistory(root);
    writeFileSync(abs, "first");
    mkdirSync(join(root, ".pottery/cache/history.json"), { recursive: true });
    expect(() => edit(history, abs, "second")).toThrow();
    expect(history.list()).toEqual([]);
    expect(history.touches(abs)).toBe(false);
  });

  it("keeps another dashboard's newer record when a stale window saves", () => {
    const root = project();
    const abs = join(root, "a.tsx");
    writeFileSync(abs, "a");
    const first = new ChangeHistory(root);
    const other = new ChangeHistory(root);
    const entry = edit(first, abs, "b");
    expect(() => other.record({ kind: "props", title: "late", details: [], files: [
      { display: "a.tsx", abs, before: "a", after: "b" },
    ] })).toThrow();
    expect(other.list()).toEqual([]);
    expect(new ChangeHistory(root).list().map(e => e.id)).toEqual([entry.id]);
  });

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
