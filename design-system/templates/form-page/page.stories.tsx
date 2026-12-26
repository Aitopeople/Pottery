import type { ComponentType } from "react";
import type { AddressResult } from "@/components/ui/address-field";
import { ToastProvider } from "@/components/ui/toast";
import { createFormat } from "@/lib/format";
import { contentIn, samplesIn } from "./content";
import { FormPage, type SaveRecord } from "./page";

const f = createFormat();
const content = contentIn(f);
const samples = samplesIn(f);

/** The app's ToastProvider, which the saved notice needs. A product wraps the app in it once. */
const withToasts = (Story: ComponentType) => (
  <ToastProvider>
    <Story />
  </ToastProvider>
);

/** Stand-in services: one that answers, one that never answers, one that fails, one that refuses a value. */
const saves: Record<"ok" | "never" | "fails" | "refuses", SaveRecord> = {
  ok: () => Promise.resolve(),
  never: () => new Promise(() => {}),
  fails: () => Promise.reject(new Error("offline")),
  refuses: () => Promise.resolve({ errors: { [samples.refused.name]: samples.refused.message } }),
};

/** A stand-in address provider for the Korean example's return address; a product passes its own. */
const searchAddress = (query: string): Promise<AddressResult[]> =>
  Promise.resolve(
    [
      { postcode: "04799", address: "서울특별시 성동구 성수이로 113", extra: "성수동2가 333-16" },
      { postcode: "04780", address: "서울특별시 성동구 왕십리로 83-21", extra: "성수동1가 685-696" },
    ].filter((a) => `${a.postcode} ${a.address} ${a.extra}`.includes(query.trim())),
  );

// The flows find fields by their labels in content, so they still work when content.ts is rewritten.
const fields = content.sections.flatMap((s) => s.fields);
const labelOf = (name: string) => fields.find((item) => item.name === name)?.label ?? name;
const messageOf = (name: string) => {
  const field = fields.find((item) => item.name === name);
  return field && "errors" in field ? (field.errors?.valueMissing ?? name) : name;
};

export default {
  title: "Templates/Form page",
  component: FormPage,
  decorators: [withToasts],
  args: { content, save: saves.ok, searchAddress },
};

/** Making a new record: every field empty, the optional ones marked, one primary button and Cancel. */
export const Create = {};

/** Changing a record: the form starts from its values, and the description names it. */
export const Edit = { args: { record: content.record } };

/** The record is on its way: the real legends over Skeleton fields, and no button yet. */
export const Loading = { args: { record: content.record, status: "loading" } };

/** The record could not be loaded: what happened, and Try again. */
export const LoadError = { args: { record: content.record, status: "error" } };

/** The longest values a record can have: a 60-character name, a long description, the largest numbers. */
export const LongText = { args: { record: { ...content.record, ...samples.longest } } };

/** A value a field refuses is flagged when focus leaves the field, under the field and tied to it. */
export const Invalid = {
  flow: () => [{ fill: { label: labelOf(samples.invalid.name), value: samples.invalid.value } }, { press: "Tab" }],
};

/** Pressing the button on an empty form: the error summary above the form takes focus and links to each field. */
export const ErrorsAfterSubmit = {
  flow: () => [
    { click: { role: "button", name: content.submit.create.label } },
    { waitFor: { role: "link", name: messageOf("name") } },
  ],
};

/** Following a summary link puts focus in its field, with the field's label in view. */
export const ErrorFieldFocused = {
  flow: () => [
    { click: { role: "button", name: content.submit.create.label } },
    { click: { role: "link", name: messageOf("price") } },
  ],
};

/** Sending takes a while: the button says so and keeps focus, and every field is locked with its value. */
export const Submitting = {
  args: { record: content.record, save: saves.never },
  flow: () => [
    { fill: { label: labelOf(samples.changed.name), value: samples.changed.value } },
    { click: { role: "button", name: content.submit.edit.label } },
    { waitFor: { role: "button", name: content.submit.edit.pending } },
  ],
};

/** Sending failed: the error says what happened, and the changed value is still in its field. */
export const SaveFailed = {
  args: { record: content.record, save: saves.fails },
  flow: () => [
    { fill: { label: labelOf(samples.changed.name), value: samples.changed.value } },
    { click: { role: "button", name: content.submit.edit.label } },
    { waitFor: { role: "alert", name: f.text({ en: "Couldn't save your changes", ko: "변경 사항을 저장하지 못했어요" }) } },
  ],
};

/** The server refused a value only it can check: the summary links to the field, and the message shows under it. */
export const ServerFieldError = {
  args: { record: content.record, save: saves.refuses },
  flow: () => [
    { click: { role: "button", name: content.submit.edit.label } },
    { waitFor: { role: "link", name: samples.refused.message } },
  ],
};

/** Kept: a toast says so, and the product moves on to the record (`onSaved`). */
export const Saved = {
  args: { record: content.record },
  flow: () => [
    { click: { role: "button", name: content.submit.edit.label } },
    { waitFor: { role: "dialog", name: content.saved.edit } },
  ],
};

/** Cancel after typing: asked before what was typed is thrown away; keeping it is the first choice. */
export const DiscardChanges = {
  args: { record: content.record },
  flow: () => [
    { fill: { label: labelOf(samples.changed.name), value: samples.changed.value } },
    { click: { role: "button", name: f.text({ en: "Cancel", ko: "취소" }) } },
    { waitFor: { role: "alertdialog", name: f.text({ en: "Discard your changes?", ko: "입력한 내용을 버릴까요?" }) } },
  ],
};
