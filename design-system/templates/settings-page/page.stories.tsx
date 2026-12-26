import type { ComponentType } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { createFormat } from "@/lib/format";
import { contentIn, samplesIn } from "./content";
import { SettingsPage, type SaveSettings } from "./page";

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
const saves: Record<"ok" | "never" | "fails" | "refuses", SaveSettings> = {
  ok: () => Promise.resolve(),
  never: () => new Promise(() => {}),
  fails: () => Promise.reject(new Error("offline")),
  refuses: () => Promise.resolve({ errors: { [samples.refused.name]: samples.refused.message } }),
};

// The flows find fields by their labels in content, so they still work when content.ts is rewritten.
const labelOf = (name: string) => content.sections.flatMap((s) => s.fields).find((field) => field.name === name)?.label ?? name;
const saveChanges = f.text({ en: "Save changes", ko: "변경 사항 저장" });

export default {
  title: "Templates/Settings page",
  component: SettingsPage,
  decorators: [withToasts],
  args: { content, save: saves.ok },
};

export const Default = {};

/** The saved values are on their way: the real legends over Skeleton fields, and no save button yet. */
export const Loading = { args: { status: "loading" } };

/** The saved values could not be loaded: what happened, and Try again. */
export const LoadError = { args: { status: "error" } };

/** The longest values the settings can have. */
export const LongText = { args: { content: { ...content, values: { ...content.values, ...samples.longest } } } };

/** A value a field refuses is flagged when focus leaves the field, under the field and tied to it. */
export const Invalid = {
  flow: () => [{ fill: { label: labelOf(samples.invalid.name), value: samples.invalid.value } }, { press: "Tab" }],
};

/** Saving takes a while: the button says so and keeps focus, and every field is locked with its value. */
export const Pending = {
  args: { save: saves.never },
  flow: () => [
    { fill: { label: labelOf(samples.changed.name), value: samples.changed.value } },
    { click: { role: "button", name: saveChanges } },
    { waitFor: { role: "button", name: f.text({ en: "Saving…", ko: "저장하는 중…" }) } },
  ],
};

/** Saving failed: the error says what happened, and the changed value is still in its field. */
export const SaveFailed = {
  args: { save: saves.fails },
  flow: () => [
    { fill: { label: labelOf(samples.changed.name), value: samples.changed.value } },
    { click: { role: "button", name: saveChanges } },
    { waitFor: { role: "alert", name: f.text({ en: "Couldn't save your changes", ko: "변경 사항을 저장하지 못했어요" }) } },
  ],
};

/** The server refused a value: its message shows under that field, and focus moves there. */
export const ServerFieldError = {
  args: { save: saves.refuses },
  flow: () => [
    { click: { role: "button", name: saveChanges } },
    { waitFor: { role: "textbox", name: labelOf(samples.refused.name) } },
  ],
};

/** Saved: a toast says so, and the form stays as it is, ready for the next change. */
export const Saved = {
  flow: () => [
    { click: { role: "button", name: saveChanges } },
    { waitFor: { role: "dialog", name: f.text({ en: "Saved your settings", ko: "설정을 저장했어요" }) } },
  ],
};
