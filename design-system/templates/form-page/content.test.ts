import { afterEach, expect, it, vi } from "vitest";
import { createFormat } from "@/lib/format";
import { contentIn } from "./content";
import { brokenRule, fromDateValue, fromDraft, toDateValue, toDraft } from "../shared/parts/validate";
import type { FormDate } from "./parts/types";

afterEach(() => vi.unstubAllGlobals());

it("round-trips local draft dates without shifting years or normalizing impossible dates", () => {
  for (const value of ["0001-01-01", "0099-01-02", "0999-12-31", "2024-02-29"]) {
    expect(toDateValue(fromDateValue(value))).toBe(value);
  }
  expect(fromDateValue("0000-01-01")).toBeUndefined();
  expect(fromDateValue("2025-02-29")).toBeUndefined();
  expect(fromDateValue("2026-13-01")).toBeUndefined();
  expect(toDateValue(undefined)).toBeNull();
  type RecordWithDate = { start: string | null };
  const field: FormDate<RecordWithDate> = { kind: "date", name: "start", label: "Start", placeholder: "Date", required: true };
  expect(brokenRule<RecordWithDate>(field, "2025-02-29")).toBe("badInput");
  expect(brokenRule<RecordWithDate>(field, null)).toBe("valueMissing");
  expect(brokenRule<RecordWithDate>({ ...field, required: false }, null)).toBeUndefined();
  expect(brokenRule<RecordWithDate>(field, "2024-02-29")).toBeUndefined();
});

it.each(["en", "ko", "pseudo"])("preserves category values when editing a record in %s", (locale) => {
  vi.stubGlobal("__POTTERY_LOCALE__", locale);
  const content = contentIn(createFormat());
  const fields = content.sections.flatMap((section) => section.fields);
  const category = fields.find((field) => field.name === "category");
  if (category?.kind !== "select") throw new Error("Missing category select");
  expect(category.options.map((option) => option.value)).toEqual(["clothing", "accessories", "beauty", "home", "food", "digital"]);
  const draft = toDraft(fields, content.record);
  expect(category.options[0].value).toBe(draft.category);
  draft.category = category.options[1].value;
  expect(fromDraft(fields, draft, content.record).category).toBe("accessories");
});
