import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadCopyRules, resolveCopy } from "../copy/copy.js";
import { setLocale } from "../i18n/index.js";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import type { CheckContext } from "./css.js";
import { resolveRules } from "./rules.js";
import { buildThemeIndex } from "./theme.js";
import { checkTsx } from "./tsx.js";
import type { RuleId } from "./types.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const theme = buildThemeIndex(generateTokens(readTokenSource(systemDir)));
const copy = loadCopyRules(systemDir);
const ctx = (extra: Partial<CheckContext> = {}): CheckContext => ({ file: "src/pages/x.tsx", theme, rules: resolveRules(), spec: new Map(), localVars: new Set(), copy, ...extra });
const found = (code: string, rule: RuleId, extra?: Partial<CheckContext>) => checkTsx(code, ctx(extra)).findings.filter((f) => f.rule === rule);
const texts = (code: string, rule: RuleId, extra?: Partial<CheckContext>) => found(code, rule, extra).map((f) => f.text);

afterEach(() => setLocale("en"));

describe("copy-terms", () => {
  it("finds the design system's terms in JSX text, text attributes, sample() and labels", () => {
    const code = `
      const a = <p>변경하실 수 있어요</p>;
      const b = <Input placeholder="Click here to search" />;
      const c = sample({ en: "Saved successfully", ko: "저장했어요" });
      const d = <Pagination labels={{ next: "An error occurred" }} />;
      const e = <Button aria-label={open ? "삭제하시겠어요?" : "닫기"} />;
    `;
    expect(texts(code, "copy-terms")).toEqual(["하실 수", "Click here", "successfully", "An error occurred", "하시겠어요?".slice(1)]);
  });

  it("says what to write instead and why, in the current language", () => {
    setLocale("ko");
    const [finding] = found(`const a = <p>삭제가 불가능합니다</p>;`, "copy-terms");
    expect(finding.message).toContain("할 수 없어요");
    expect(finding.message).toContain("쉬운 말");
  });

  it("flags 합니다체 in a 해요체 design system, and the reverse", () => {
    expect(texts(`const a = <p>조건에 맞는 주문이 없습니다</p>;`, "copy-terms")).toEqual(["조건에 맞는 주문이 없습니다"]);
    expect(texts(`const a = <p>조건에 맞는 주문이 없어요</p>;`, "copy-terms")).toEqual([]);
    const formal = resolveCopy({ ko: { register: "hapnida" } });
    expect(texts(`const a = <p>저장했어요</p>;`, "copy-terms", { copy: formal })).toEqual(["저장했어요"]);
    const warnings = resolveCopy({ ko: { formalForWarnings: true } });
    expect(texts(`const a = <p>되돌릴 수 없습니다.</p>;`, "copy-terms", { copy: warnings })).toEqual([]);
  });

  it("finds praise that fits any product in each form, and leaves an approval level alone", () => {
    const page = (lines: string[]) => `const a = <main>${lines.map((l) => `<p>${l}</p>`).join("")}</main>;`;
    expect(texts(page(["Supercharge your team", "Supercharged workflows", "Unleashing growth", "Next-level performance", "혁신적인 서비스예요", "압도적 성능"]), "copy-terms")).toEqual([
      "Supercharge", "Supercharged", "Unleashing", "Next-level performance", "혁신적", "압도적",
    ]);
    expect(texts(page(["Send to next level approver", "Next level: 500 points", "혁신을 만들어요"]), "copy-terms")).toEqual([]);
  });

  it("leaves code strings alone: class names, ids, keys", () => {
    expect(texts(`const a = <div className="successfully" id="click-here" data-x="오류가 발생했습니다" />;`, "copy-terms")).toEqual([]);
  });

  it("is off without copy rules", () => {
    expect(texts(`const a = <p>하실 수 있어요</p>;`, "copy-terms", { copy: undefined })).toEqual([]);
  });
});

describe("hardcoded-josa", () => {
  it("flags a particle glued to an inserted value, in templates and JSX", () => {
    const code = `
      const a = \`\${name}을 삭제했어요\`;
      const b = sample({ en: "x", ko: \`\${count}개 주문이 있어요\` });
      const c = <p>{customer}님이 {item}를 주문했어요</p>;
      const d = \`\${city}으로 보내요\`;
    `;
    expect(texts(code, "hardcoded-josa")).toEqual(["${…}을", "{…}를", "${…}으로"]);
  });

  it("names the josa() pair to use", () => {
    const [finding] = found("const a = `${name}이 바뀌었어요`;", "hardcoded-josa");
    expect(finding.message).toContain('josa(value, "이/가")');
  });

  it("leaves words that only start like a particle, particles that never change, and josa() calls", () => {
    expect(texts("const a = `${n}이번 주`; const b = `${n}가지`; const c = `${name}의 주문`; const d = `${josa(name, \"을/를\")} 지워요`;", "hardcoded-josa")).toEqual([]);
    expect(texts("const a = `${n} is ready`;", "hardcoded-josa")).toEqual([]);
  });
});

describe("locale-free-format", () => {
  it("keeps an explicit Korean number format observable without prescribing a currency layout", () => {
    const code = 'const fmt = new Intl.NumberFormat("ko-KR"); const won = n => `${fmt.format(n)}원`; const view = <p>{n.toLocaleString("ko")}원</p>';
    expect(found(code, "locale-free-format").map(f => f.designReview)).toEqual([true, true]);
    const team = resolveRules({ severity: { "locale-free-format": "error" } });
    expect(found(code, "locale-free-format", { rules: team }).every(f => f.severity === "error" && !f.designReview)).toBe(true);
    for (const unsafe of [code.replace('"ko-KR"', 'undefined'), code.replace('n =>', '(n, fmt) =>'), code.replace('Intl.NumberFormat', 'Custom')]) {
      expect(found(unsafe, "locale-free-format")[0].designReview).toBeUndefined();
    }
  });

  it("flags locale-less toLocale*String, money written by hand and dates put together from parts", () => {
    const code = `
      const a = total.toLocaleString();
      const b = total.toLocaleString("ko-KR");
      const c = \`\${price}원\`;
      const d = <span>{total}원</span>;
      const e = \`\${d.getMonth() + 1}월 \${d.getDate()}일\`;
      const f = \`\${n}원짜리\`;
    `;
    expect(texts(code, "locale-free-format")).toEqual([".toLocaleString()", "${…}원", "{…}원", "getMonth()/getDate()", "getMonth()/getDate()"]);
  });
});

it("leaves editorial register to review unless the project chooses one", () => {
  const code = '<p>시작합니다</p>';
  expect(found(code, "copy-terms")[0]?.designReview).toBe(true);
  const team = resolveRules({ severity: { "copy-terms": "warn" } });
  expect(found(code, "copy-terms", { rules: team })[0]?.designReview).toBeUndefined();
  const chosen = resolveCopy(undefined, { ko: { register: "haeyo" } });
  expect(found(code, "copy-terms", { copy: chosen })[0]?.designReview).toBeUndefined();
  expect(found('<p>변경하실 수 있어요</p>', "copy-terms")[0]?.designReview).toBeUndefined();
});

it("reports navigation order, a snapshot motion preference and offscreen scheduling only for review", () => {
  const code = `
    const view = <><nav id="main"/><Button aria-controls="main" aria-expanded={open}/></>;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(observe);
    function tick() { if (visible) draw(); if (!pause) raf = requestAnimationFrame(tick); }
  `;
  const review = checkTsx(code, ctx()).review;
  expect(review.map(r => r.line)).toEqual([2, 3, 5]);
  expect(checkTsx(code.replace("!pause", "visible && !pause") + "target.focus(); mq.addEventListener('change', update);", ctx()).review).toEqual([]);
});
