import { afterEach, expect, it, vi } from "vitest";
import { fromDraft, toDraft } from "./parts/validate";

afterEach(() => vi.unstubAllGlobals());

it.each(["en", "ko", "pseudo"])("preserves category values when editing a record in %s", async (locale) => {
  vi.stubGlobal("__POTTERY_LOCALE__", locale);
  vi.resetModules();
  const { content } = await import("./content");
  const fields = content.sections.flatMap((section) => section.fields);
  const category = fields.find((field) => field.name === "category");
  if (category?.kind !== "select") throw new Error("Missing category select");
  expect(category.options.map((option) => option.value)).toEqual(["clothing", "accessories", "beauty", "home", "food", "digital"]);
  const draft = toDraft(fields, content.record);
  expect(category.options[0].value).toBe(draft.category);
  draft.category = category.options[1].value;
  expect(fromDraft(fields, draft, content.record).category).toBe("accessories");
});
