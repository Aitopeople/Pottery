import { describe, expect, it } from "vitest";
import { en } from "./en.js";
import { coreMessages, detectLocale, getLocale, localeFromAcceptLanguage, parseLocale, setLocale, withLocale } from "./index.js";
import { ko } from "./ko.js";

/** Every leaf path in a message tree, so a key present in one locale and missing in the other is caught at runtime too. */
const leaves = (o: object, prefix = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? leaves(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

describe("i18n: locale resolution", () => {
  it("parses language tags and POSIX locale names", () => {
    expect(parseLocale("ko")).toBe("ko");
    expect(parseLocale("ko-KR")).toBe("ko");
    expect(parseLocale("ko_KR.UTF-8")).toBe("ko");
    expect(parseLocale("en-US")).toBe("en");
    expect(parseLocale("ja-JP")).toBeUndefined();
    expect(parseLocale("C.UTF-8")).toBeUndefined();
  });

  it("prefers POTTERY_LANG, then the POSIX variables", () => {
    expect(detectLocale({ POTTERY_LANG: "ko", LANG: "en_US.UTF-8" })).toBe("ko");
    expect(detectLocale({ LANG: "ko_KR.UTF-8" })).toBe("ko");
    expect(detectLocale({ LC_ALL: "en_US.UTF-8", LANG: "ko_KR.UTF-8" })).toBe("en");
    // A language Pottery does not have yet means English, not the next variable.
    expect(detectLocale({ POTTERY_LANG: "ja", LANG: "ko_KR.UTF-8" })).toBe("en");
  });

  it("reads Accept-Language by quality", () => {
    expect(localeFromAcceptLanguage("ja-JP,ko;q=0.9,en;q=0.8")).toBe("ko");
    expect(localeFromAcceptLanguage("en;q=0.5,ko;q=0.9")).toBe("ko");
    expect(localeFromAcceptLanguage("fr-FR")).toBeUndefined();
    expect(localeFromAcceptLanguage(undefined)).toBeUndefined();
  });

  it("scopes the locale to a call chain, across awaits", async () => {
    setLocale("en");
    const inner = await withLocale("ko", async () => {
      await new Promise((r) => setTimeout(r, 1));
      return getLocale();
    });
    expect(inner).toBe("ko");
    expect(getLocale()).toBe("en");
    expect(withLocale("ko", () => coreMessages().report.candidate)).toBe("후보");
    expect(coreMessages().report.candidate).toBe("candidate");
  });
});

describe("i18n: catalogs", () => {
  it("have the same keys in English and Korean", () => {
    expect(leaves(ko).sort()).toEqual(leaves(en).sort());
  });
});
