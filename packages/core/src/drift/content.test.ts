import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { setLocale } from "../i18n/index.js";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import { parseFormatted } from "./content.js";
import type { CheckContext } from "./css.js";
import { resolveRules } from "./rules.js";
import { buildThemeIndex } from "./theme.js";
import { checkTsx } from "./tsx.js";
import type { RuleId } from "./types.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const theme = buildThemeIndex(generateTokens(readTokenSource(systemDir)));
const ctx = (extra: Partial<CheckContext> = {}): CheckContext => ({ file: "src/pages/x.tsx", theme, rules: resolveRules(), spec: new Map(), localVars: new Set(), ...extra });
const found = (code: string, rule: RuleId, extra?: Partial<CheckContext>) => checkTsx(code, ctx(extra)).findings.filter((f) => f.rule === rule);
const texts = (code: string, rule: RuleId, extra?: Partial<CheckContext>) => found(code, rule, extra).map((f) => f.text);

afterEach(() => setLocale("en"));

describe("filler-copy", () => {
  it("finds filler in JSX text, string children, text attributes and sample()", () => {
    const code = `
      const a = <p>Lorem ipsum dolor sit amet</p>;
      const b = <CardTitle>Item 1</CardTitle>;
      const c = <h3>{"Feature one"}</h3>;
      const d = <Button>Test</Button>;
      const e = <Input placeholder="Placeholder text" />;
      const f = sample({ en: { title: "Sample content" }, ko: { title: "실제 제목" } });
      const g = sample({ en: [{ name: "Product 2" }], ko: [] });
    `;
    expect(texts(code, "filler-copy")).toEqual(["Lorem ipsum", "Item 1", "Feature one", "Test", "Placeholder text", "Sample content", "Product 2"]);
  });

  it("sees filler behind a leading emoji or bullet", () => {
    expect(texts(`const a = <h1>🚀 Item 1</h1>; const b = <li>• 항목 2</li>;`, "filler-copy")).toEqual(["Item 1", "항목 2"]);
  });

  it("finds Korean filler", () => {
    const code = `
      const a = <p>로렘 입숨 돌로르</p>;
      const b = <h2>항목 1</h2>;
      const c = <span>기능 하나</span>;
      const d = <Button>테스트</Button>;
      const e = sample({ en: "Orders", ko: "예시 텍스트" });
      const f = <p>더미 콘텐츠가 들어갑니다</p>;
    `;
    expect(texts(code, "filler-copy")).toEqual(["로렘 입숨", "항목 1", "기능 하나", "테스트", "예시 텍스트", "더미 콘텐츠"]);
  });

  it("leaves real copy that only contains the same words", () => {
    const code = `
      const a = <p>Step 1 of 3</p>;
      const b = <p>Add item 2 to the cart</p>;
      const c = <Button>Test connection</Button>;
      const d = <p>Section A of the contract</p>;
      const e = <p>내용이 없어요</p>;
      const f = <Button>테스트 결제 보내기</Button>;
      const g = <p>탭 이동은 화살표 키로 해요</p>;
      const h = <Input placeholder="Search orders" />;
    `;
    expect(texts(code, "filler-copy")).toEqual([]);
  });

  it("leaves code strings and the code values of sample data alone", () => {
    const code = `
      const a = <div className="item 1" id="test" data-x="lorem ipsum" />;
      const b = sample({ en: [{ id: "test", status: "Item 1", name: "Kim Minji" }], ko: [] });
    `;
    expect(texts(code, "filler-copy")).toEqual([]);
  });

  it("says what to write instead, in the current language", () => {
    setLocale("ko");
    const [finding] = found(`const a = <p>Item 1</p>;`, "filler-copy");
    expect(finding.message).toContain("채움 문구");
    expect(finding.severity).toBe("warn");
  });
});

describe("emoji-icon", () => {
  const imports = `import { Button } from "@/components/ui/button"; import { Heading } from "@/components/ui/typography"; import { DropdownMenuItem } from "@/components/ui/dropdown-menu"; import { CardTitle } from "@/components/ui/card"; import { PageShell } from "@/components/ui/page-shell";`;

  it("finds emoji used as icons in headings, buttons and menu items", () => {
    const code = `${imports}
      const a = <h1>✨ New features</h1>;
      const b = <Heading level={2}>🚀 Launch</Heading>;
      const c = <Button>Save 💾</Button>;
      const d = <button><span>🔥</span> Hot</button>;
      const e = <DropdownMenuItem>🎯 Goals</DropdownMenuItem>;
      const f = <CardTitle>{sample({ en: "💡 Tips", ko: "💡 팁" })}</CardTitle>;
      const g = <PageShell title="⚡ Fast orders">…</PageShell>;
      const h = <div role="menuitem">⚙️ Settings</div>;
    `;
    expect(texts(code, "emoji-icon")).toEqual(["✨", "🚀", "💾", "🔥", "🎯", "💡", "💡", "⚡", "⚙️"]);
  });

  it("finds them in Korean copy too, and names lucide-react", () => {
    setLocale("ko");
    const findings = found(`${imports} const a = <Button>✅ 저장하기</Button>;`, "emoji-icon");
    expect(findings.map((f) => f.text)).toEqual(["✅"]);
    expect(findings[0].message).toContain("lucide-react");
  });

  it("leaves emoji outside headings, buttons and menu items, and text symbols", () => {
    const code = `${imports}
      const a = <p>Thanks for your order 🎉</p>;
      const b = <Badge>🔥</Badge>;
      const c = <h2>Terms © 2026 → next</h2>;
      const d = <Button>✓ Done</Button>;
      const e = <Button aria-label="Close"><XIcon /></Button>;
    `;
    expect(texts(code, "emoji-icon")).toEqual([]);
  });
});

describe("invented-metric", () => {
  it("flags an audience nobody counted, and leaves a small count alone", () => {
    const code = `const a = <main><p>Trusted by 10,000+ teams</p><p>Loved by 2 million people</p><p>1만 개 팀이 선택했어요</p><p>5,000+ customers</p><p>Used by 3 projects</p><p>12 teams</p><p>팀 12개가 참여 중이에요</p><p>5명의 사용자가 보고 있어요</p></main>;`;
    expect(texts(code, "invented-metric")).toEqual(["Trusted by 10,000+ teams", "Loved by 2 million people", "1만 개 팀이 선택", "5,000+ customers"]);
  });

  it("reads a claim by its size and its verb, not by any number beside an audience", () => {
    const data = ["3명의 사용자가 선택되었어요", "2개 팀이 선택됨", "3개 기업이 선택한 항목이에요", "5명의 사용자가 추천했어요", "1,204명의 사용자가 선택되었어요", "For 10+ users", "For 100+ users", "5+ teams", "Used by 1,204 orders", "Used by 1024 MB of cache"];
    const claims = ["10만 명이 선택한 서비스", "1,000개 이상의 기업이 선택했어요", "1만 팀이 사용 중이에요", "수천 개 팀이 신뢰하는 도구", "Join 50,000 developers", "Trusted by thousands of teams", "Trusted by 50+ companies", "Used by 10,000 growing teams"];
    const page = (lines: string[]) => `const a = <main>${lines.map((l) => `<p>${l}</p>`).join("")}</main>;`;
    expect(texts(page(data), "invented-metric")).toEqual([]);
    expect(texts(page(claims), "invented-metric")).toHaveLength(claims.length);
  });

  it("finds multipliers and percentages that make a claim", () => {
    const code = `
      const a = <p>10× faster builds</p>;
      const b = <h2>Ship 3x more features</h2>;
      const c = <p>99.9% uptime, guaranteed</p>;
      const d = sample({ en: "Teams see 40% fewer support tickets", ko: "3배 빠른 정산" });
      const e = <p>95% of customers recommend us</p>;
    `;
    expect(texts(code, "invented-metric")).toEqual(["10× faster", "3x more", "99.9% uptime", "40% fewer", "3배 빠른", "95% of customers"]);
  });

  it("finds Korean claims", () => {
    const code = `
      const a = <p>업무 속도가 2배 빨라져요</p>;
      const b = <p>처리 시간 30% 단축</p>;
      const c = <p>고객 만족도 98%</p>;
      const d = <p>비용을 50% 더 절감해요</p>;
    `;
    expect(texts(code, "invented-metric")).toEqual(["2배 빨라", "30% 단축", "만족도 98%", "50% 더 절감"]);
  });

  it("leaves numbers that are data, and multipliers or percentages that claim nothing", () => {
    const code = `
      const a = <p>{ratio}× faster than last week</p>;
      const b = \`\${pct}% uptime\`;
      const c = <Button>2×</Button>;
      const d = <p>1920x1080 or 2x retina</p>;
      const e = <p>40% done</p>;
      const f = <p>50% off this week</p>;
      const g = <p>{formatPercent(rate)} faster</p>;
      const h = <p>재고 2배로 주문하기</p>;
      const i = <p>업로드 40% 완료</p>;
      const j = <div className="w-1/2" data-label="10x faster" />;
    `;
    expect(texts(code, "invented-metric")).toEqual([]);
  });

  it("says what to do in the current language", () => {
    setLocale("ko");
    const [finding] = found(`const a = <p>10x faster</p>;`, "invented-metric");
    expect(finding.message).toContain("재지 않은 수치");
  });
});

describe("formatted-number-prop", () => {
  const stat = `import { Stat, StatGroup } from "@/components/ui/stat";`;

  it("flags a formatted string in Stat value or previous, with the number and format to pass", () => {
    const code = `${stat}
      const a = <Stat label="Revenue" value="₩48,200,000" previous={44600000} />;
      const b = <Stat label="Refunds" value={2.4} previous="2.9%" />;
      const c = <Stat label="Users" value={\`\${users}\`} />;
      const d = <Stat label="Paid" value={formatMoney(total)} />;
      const e = <Stat label="Rate" value={rate.toFixed(1)} />;
      const f = <Stat label="Views" value={"4.8만"} />;
    `;
    const findings = found(code, "formatted-number-prop");
    expect(findings.map((f) => f.text)).toEqual(['value="₩48,200,000"', 'previous="2.9%"', "value={`${users}`}", "value={formatMoney(total)}", "value={rate.toFixed(1)}", 'value="4.8만"']);
    expect(findings[0].message).toContain("value={48200000}");
    expect(findings[0].message).toContain('format="currency"');
    expect(findings[1].message).toContain("previous={2.9}");
    expect(findings[3].message).toContain('"compact"');
  });

  it("leaves raw numbers, null, variables and other components alone", () => {
    const code = `${stat}
      const a = <Stat label="Revenue" value={48200000} format="currency" previous={44600000} />;
      const b = <Stat label="Missing" value={null} />;
      const c = <Stat label="Orders" value={orders.length} previous={last?.orders ?? null} />;
      const d = <Input value="1,234" />;
      const e = <Meter value="42" />;
    `;
    expect(texts(code, "formatted-number-prop")).toEqual([]);
  });

  it("follows the import, not the name", () => {
    expect(texts(`import { Stat as Kpi } from "@/components/ui/stat"; const a = <Kpi label="x" value="12" />;`, "formatted-number-prop")).toEqual(['value="12"']);
    expect(texts(`import { Stat } from "./my-stat"; const a = <Stat label="x" value="12" />;`, "formatted-number-prop")).toEqual([]);
  });

  it("writes the message in Korean", () => {
    setLocale("ko");
    const [finding] = found(`${stat} const a = <Stat label="매출" value="48,200,000원" />;`, "formatted-number-prop");
    expect(finding.message).toContain("원시 숫자(value={48200000})");
    expect(finding.message).toContain('format="currency"');
  });

  it("reads a formatted string back into a number and a format", () => {
    expect(parseFormatted("1,234")).toEqual({ value: 1234, format: "number" });
    expect(parseFormatted("$1,234.50")).toEqual({ value: 1234.5, format: "currency" });
    expect(parseFormatted("-2.4%")).toEqual({ value: -2.4, format: "percent" });
    expect(parseFormatted("48.2M")).toEqual({ format: "compact" });
    expect(parseFormatted("1.2억")).toEqual({ format: "compact" });
  });
});

describe("content rules", () => {
  it("can be turned off", () => {
    const rules = resolveRules({ severity: { "filler-copy": "off", "emoji-icon": "off", "invented-metric": "off", "formatted-number-prop": "off" } });
    const code = `import { Stat } from "@/components/ui/stat"; const a = <h1>🚀 Item 1</h1>; const b = <p>10x faster</p>; const c = <Stat label="x" value="1" />;`;
    const findings = checkTsx(code, ctx({ rules })).findings.filter((f) => ["filler-copy", "emoji-icon", "invented-metric", "formatted-number-prop"].includes(f.rule));
    expect(findings).toEqual([]);
  });
});
