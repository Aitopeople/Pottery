import { afterEach, describe, expect, it } from "vitest";
import { expansion, pseudoText, sample, sampleLocale } from "@/lib/sample";

const setLocale = (value?: string) => {
  if (value === undefined) delete (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__;
  else (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ = value;
};
afterEach(() => setLocale(undefined));

describe("sample", () => {
  it("picks the preview's language, English when unset", () => {
    expect(sample({ en: "Save", ko: "저장" })).toBe("Save");
    setLocale("ko");
    expect(sample({ en: "Save", ko: "저장" })).toBe("저장");
    expect(sampleLocale()).toBe("ko");
  });
});

describe("pseudo", () => {
  it("grows short labels the most, by the Korean text's length", () => {
    expect(expansion(2)).toBe(2.5);
    expect(expansion(15)).toBe(1.5);
    expect(expansion(80)).toBe(1);
  });

  it("accents the English, pads it to the expected length and brackets it", () => {
    const text = pseudoText("Save changes", "변경 사항 저장");
    expect(text.startsWith("[Šávé çháñgéš")).toBe(true);
    expect(text.endsWith("]")).toBe(true);
    // 8 Korean characters may become 20.
    expect(text.length).toBeGreaterThanOrEqual(20);
    expect(text).toContain(" ");
  });

  it("pseudo-translates text, lists, objects and label functions; elements and missing English pass through", () => {
    setLocale("pseudo");
    expect(sampleLocale()).toBe("en");
    expect(sample({ en: "Next", ko: "다음" })).toMatch(/^\[Ñéxt/);
    expect(sample({ en: ["Paid", "Shipping"], ko: ["결제", "배송"] })[1]).toMatch(/^\[Šhíppíñg/);
    expect(sample({ en: { next: "Next" }, ko: { next: "다음" } }).next).toMatch(/^\[Ñéxt/);
    expect(sample({ en: (n: number) => `Page ${n}`, ko: (n: number) => `${n}페이지` })(3)).toMatch(/^\[Págé 3/);
    expect(sample({ en: undefined, ko: { slot: "자리" } })).toBeUndefined();
    const element = { $$typeof: Symbol.for("react.element"), props: {} };
    expect(sample({ en: element, ko: element })).toBe(element);
  });
});
