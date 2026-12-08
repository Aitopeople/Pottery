import { describe, expect, it } from "vitest";
import { replaceInLine } from "./edit.js";

describe("replaceInLine", () => {
  it("swaps the occurrence at the column", () => {
    expect(replaceInLine(`<a className="p-[16px]" /> <b className="p-[16px]" />`, 30, "p-[16px]", "p-md")).toBe(`<a className="p-[16px]" /> <b className="p-md" />`);
  });

  it("deletes a class with one neighbouring space", () => {
    expect(replaceInLine(`<TableCell className="p-[16px] text-right">`, 23, "p-[16px]", "")).toBe(`<TableCell className="text-right">`);
    expect(replaceInLine(`<TableCell className="text-right p-[16px]">`, 34, "p-[16px]", "")).toBe(`<TableCell className="text-right">`);
  });

  it("drops an attribute the deletion empties", () => {
    expect(replaceInLine(`<TableCell className="p-[16px]">`, 23, "p-[16px]", "")).toBe(`<TableCell>`);
    expect(replaceInLine(`<TableCell align="right" className={"p-[16px]"}>`, 1, "p-[16px]", "")).toBe(`<TableCell align="right">`);
  });

  it("reports text that is not on the line", () => {
    expect(replaceInLine(`<div />`, 1, "p-[16px]", "")).toBeUndefined();
  });
});
