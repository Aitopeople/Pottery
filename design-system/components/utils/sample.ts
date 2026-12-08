export type SampleLocale = "en" | "ko";

/**
 * The language sample content is shown in. Pottery's preview sets `globalThis.__POTTERY_LOCALE__` to the
 * dashboard's language before any story loads. Anywhere else (Storybook, the product app) it is unset and
 * English is used; set it yourself, for example in .storybook/preview.ts, to see Korean.
 */
export function sampleLocale(): SampleLocale {
  return (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ === "ko" ? "ko" : "en";
}

/** Sample content in the preview's language: `sample({ en: "Save", ko: "저장" })`. Any value works: text, lists, rows. */
export function sample<T>(content: { en: T; ko: T }): T {
  return content[sampleLocale()];
}
