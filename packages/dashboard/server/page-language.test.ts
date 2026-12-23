import { describe, expect, it } from "vitest";
import { englishOnKoreanPage, pageLanguageFindings, type PageTexts } from "./page-language.js";
import { storySample } from "./preview.js";

const at = (texts: Record<string, string>): PageTexts => Object.fromEntries(Object.entries(texts).map(([k, text]) => [k, { text }]));

describe("text a Korean page leaves in English", () => {
  it("names what only the preview translates, whole or in part", () => {
    const page = at({ a: "Save", b: "좌석 4석 left", c: "주문" });
    const ko = at({ a: "저장", b: "좌석 4석 남음", c: "주문" });
    expect(englishOnKoreanPage(page, ko, at({ a: "Save", b: "4 seats left", c: "Orders" })).map((f) => f.text)).toEqual(["Save", "좌석 4석 left"]);
  });

  it("leaves names, ids, English both renders keep and live data alone", () => {
    const page = at({ a: "Slack을 연결했어요", b: "NAVER", c: "요청 req_ab 완료", d: "담당 Kim", e: "Beta", f: "report.pdf 받기" });
    const ko = at({ a: "Slack을 연결했어요", b: "NAVER", c: "요청 req_cd 완료", d: "담당 Lee", e: "Beta", f: "계약서.pdf 받기" });
    expect(englishOnKoreanPage(page, ko, at({ d: "Owner Park" }))).toEqual([]);
  });

  it("asks for the English render only when something looks wrong, and quotes the source", async () => {
    const asked: string[] = [];
    const read = (ko: PageTexts, en: PageTexts) => async (lang: "ko" | "en") => (asked.push(lang), lang === "ko" ? ko : en);
    expect(await pageLanguageFindings(at({ a: "저장" }), read(at({ a: "저장" }), at({})))).toEqual([]);
    expect(asked).toEqual(["ko"]);
    const [finding] = await pageLanguageFindings({ a: { text: "Save", source: "src/pages/a.tsx:3:5" } }, read(at({ a: "저장" }), at({ a: "Save" })));
    expect(finding).toMatchObject({ kind: "language", severity: "warn", nodes: ["src/pages/a.tsx:3:5"], message: expect.stringContaining('"Save" ("저장")') });
  });
});

describe("a story's own sample text", () => {
  it("wraps the imported names and leaves the rest of the file and its lines alone", () => {
    expect(storySample('import { sample } from "@/lib/sample";\nexport const A = sample({});')).toBe(
      'import { sample as __pottery_sample } from "@/lib/sample"; const sample = window.__POTTERY_STORY__?.(__pottery_sample) ?? __pottery_sample;\nexport const A = sample({});',
    );
    expect(storySample("import { type SampleLocale, sample as s, sampleLocale } from '../lib/sample'")).toBe(
      "import { type SampleLocale, sample as __pottery_sample, sampleLocale as __pottery_sampleLocale } from '../lib/sample'; const s = window.__POTTERY_STORY__?.(__pottery_sample) ?? __pottery_sample; const sampleLocale = window.__POTTERY_STORY__?.(__pottery_sampleLocale) ?? __pottery_sampleLocale;",
    );
    for (const other of ['import { sample } from "lodash";', 'import { samples } from "./sample";']) expect(storySample(other)).toBe(other);
  });
});
