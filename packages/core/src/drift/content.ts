import { coreMessages } from "../i18n/index.js";
import { TEXT_ATTRIBUTES } from "./copy.js";
import type { CheckContext } from "./css.js";
import type { Finding } from "./types.js";

// Babel's AST, walked loosely: only the node shapes below are read.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

type ContentRule = "filler-copy" | "emoji-icon" | "invented-metric" | "formatted-number-prop";

/** The design-system export a JSX name stands for, as tsx.ts resolves it from the file's imports. */
export type SystemElementOf = (name: string) => { item: string; name: string } | undefined;

/**
 * Filler text: what a page holds before anyone wrote its copy. Generic labels with a number count only at
 * the start of a text ("Item 1", "Feature one: …"), so "Step 1 of 3" and "Add item 2 to the cart" stay; a
 * lone "Test" counts only as the whole text. Symbols before the text (an emoji, a bullet) do not hide it.
 */
const FILLER: RegExp[] = [
  /\blorem ipsum\b|\bdolor sit amet\b|\bconsectetur adipiscing\b/i,
  /^[^\p{L}\p{N}]*(?:item|feature|product|card|section|title|heading|text|content|description|tab|column|row|entry|category|project|name)\s+(?:\d{1,2}|one|two|three|four|five|six)\s*(?:$|[:.\-–—])/iu,
  /^[^\p{L}\p{N}]*(?:test(?:ing)?|asdf|qwerty|x{3,})\s*[.!]?\s*$/iu,
  /\b(?:placeholder|sample|dummy|filler)\s+(?:text|content|copy|title|heading|description)\b/i,
  /로렘\s?입숨|가나다라마바사/u,
  /^[^\p{L}\p{N}]*(?:항목|아이템|기능|상품|카드|섹션|제목|텍스트|내용|탭|카테고리|프로젝트|이름)\s?(?:\d{1,2}|하나|둘|셋|넷)\s*(?:$|[:.\-–—])/u,
  /^[^\p{L}\p{N}]*(?:테스트(?:입니다|용)?|ㅁㄴㅇㄹ|ㅇㅇ+)\s*[.!]?\s*$/u,
  /(?:예시|샘플|더미|임시|플레이스홀더)\s?(?:텍스트|문구|콘텐츠|컨텐츠|내용|제목|설명)/u,
];
const LEADING_SYMBOLS = /^[^\p{L}\p{N}]+/u;

/**
 * A claim with a number nobody measured: a multiplier or a percentage tied to a word that makes it a boast.
 * The number must be written in the text: one inserted from data (`{ratio}× faster`, `${pct}%`) is data.
 * A bare multiplier or percentage (`2×` playback, `1920x1080`, `40% done`, `50% off`) is not a claim.
 */
const COMPARATIVE = "faster|quicker|slower|more|better|cheaper|smaller|bigger|larger|less|fewer|higher|lower|easier|productive|efficient";
const MULTIPLIER_CLAIM = `${COMPARATIVE}|growth|roi|revenue|conversions?|engagement|speed|performance|savings?|productivity|output`;
const PERCENT_CLAIM = `${COMPARATIVE}|growth|uptime|accura(?:cy|te)|satisf(?:action|ied)|reliab(?:ility|le)|productivity|efficiency|increase|reduction|improvement|of (?:users|customers|teams|companies|developers)`;
/** A number too large to be a count on the screen, in digits or in words. */
const BIG = "(?:\\d{1,3}(?:,\\d{3})+|\\d{4,}|\\d[\\d.]*\\s?(?:k|m|thousand|million)\\b)";
const VAGUE = "(?:tens of |hundreds of )?(?:hundreds|thousands|millions) of";
const AUDIENCE = "(?:(?!of\\b)[a-z-]+\\s+){0,2}(?:users|customers|teams|companies|developers|designers|creators|businesses|brands|organi[sz]ations|startups|people|professionals|merchants)";
const BIG_KO = "(?:\\d{1,3}(?:,\\d{3})+|\\d{4,}|\\d[\\d,.]*\\s?(?:천|만|억)|수\\s?(?:백|천|십만|백만|만))\\+?";
/** 만 명이, 만 팀이, 만 개 팀이, 만 개 이상의 기업이, 만 명의 사용자가. */
const AUDIENCE_KO = "(?:(?:개|명|곳|분)?\\s?(?:이상)?(?:의)?\\s?(?:팀|기업|회사|고객|사용자|브랜드|개발자|디자이너|사람)(?:들)?|(?:명|곳|분)(?:\\s?이상)?)";
const METRIC: RegExp[] = [
  new RegExp(`\\b\\d+(?:\\.\\d+)?\\s?[x×]\\s+(?:${MULTIPLIER_CLAIM})\\b`, "i"),
  new RegExp(`\\b\\d+(?:\\.\\d+)?\\s?%\\s+(?:${PERCENT_CLAIM})\\b`, "i"),
  /\d+(?:\.\d+)?\s?배\s?(?:더\s?)?(?:빠르|빠른|빨라|많은|많이|높은|높아|높여|늘|증가|향상|절약|저렴|싸|효율|성장|작|가벼|쉬)/u,
  /\d+(?:\.\d+)?\s?%\s?(?:더\s?)?(?:빠르|빠른|빨라|향상|증가|감소|절감|개선|성장|단축|높은|높아|낮은|낮아|효율|만족)/u,
  // An audience nobody counted: "Trusted by 10,000+ teams", "1만 개 팀이 선택했어요". A small count ("Used by 3 projects",
  // "3명의 사용자가 선택되었어요") and a plan's limit ("For 100+ users") are data.
  new RegExp(`\\b(?:trusted|loved|used|chosen) by (?:over |more than )?(?:(?:${BIG}|\\d+(?=\\+))\\+?|${VAGUE})\\s+${AUDIENCE}\\b`, "i"),
  new RegExp(`\\bjoin (?:over |more than )?(?:${BIG}\\+?|${VAGUE})\\s+${AUDIENCE}\\b`, "i"),
  new RegExp(`(?<!\\b(?:for|to|with|of|per)\\s)(?<![\\d,.])(?:${BIG}|\\d{3})\\+\\s+${AUDIENCE}\\b`, "i"),
  new RegExp(`(?<![\\d,.])${BIG_KO}\\s?(?:여\\s?)?${AUDIENCE_KO}(?:이|가)\\s?(?:이미\\s?|함께\\s?)?(?:선택(?!되|돼|됨|된|한 (?:항목|파일|행))|신뢰|사랑|믿|추천|사용(?!되|돼|됨|된)|쓰고|쓰는)`, "u"),
  /(?:가동률|가용성|만족도|정확도|정확률|전환율|생산성|효율성?|업타임)\s?\d+(?:\.\d+)?\s?%/u,
];

/**
 * Emoji drawn as pictures by default (✨🚀🎯⚡🔥💡✅), or any pictograph followed by the emoji variation
 * selector. Text symbols that merely may become emoji (©, ™, →, ✓) are typography, not icons.
 */
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️/u;

/** Keys of a sample() object that hold code values, not text: ids, links, enum values. */
const CODE_KEYS = new Set(["id", "key", "href", "src", "url", "value", "type", "status", "variant", "icon", "slug", "email", "className", "format", "currency", "goodWhen", "tone", "size"]);

const STAT_PROPS = ["value", "previous"];
const FORMAT_FN = /^format[A-Z]\w*$|^String$/;
const STRING_METHODS = /^(toLocaleString|toFixed|toPrecision|toString|padStart|padEnd)$/;

/**
 * Rules for what reads as a page nobody finished: filler text (filler-copy), emoji standing in for icons
 * (emoji-icon), boasts with invented numbers (invented-metric), and numbers formatted before they reach a
 * component that formats them itself (formatted-number-prop). The text rules read what a person reads: JSX
 * text, string children, text attributes, `labels={{ … }}` and the strings in `sample({ … })`.
 */
export function checkContent(ast: Node, code: string, ctx: CheckContext, systemElement: SystemElementOf): Finding[] {
  const findings: Finding[] = [];
  const m = coreMessages().drift;
  const seen = new Set<string>();
  const push = (rule: ContentRule, node: Node, message: string, text: string) => {
    const severity = ctx.rules.severity[rule];
    if (severity === "off") return;
    const key = `${rule}:${node.loc.start.line}:${node.loc.start.column}`;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({ rule, severity, file: ctx.file, line: node.loc.start.line, column: node.loc.start.column + 1, message, text });
  };

  /** filler-copy and invented-metric on one piece of text a person reads. */
  const checkText = (text: string, node: Node) => {
    if (!text.trim()) return;
    for (const re of FILLER) {
      const hit = text.match(re)?.[0]?.replace(LEADING_SYMBOLS, "").trim();
      if (hit) {
        push("filler-copy", node, m.fillerCopy(hit), hit);
        break;
      }
    }
    for (const re of METRIC) {
      const hit = text.match(re)?.[0];
      if (hit) {
        push("invented-metric", node, m.inventedMetric(hit.trim()), hit.trim());
        break;
      }
    }
  };

  /** Strings in a value a person reads: a literal, a template's text, the values of an object or array. */
  const readValue = (v: Node, onText: (text: string, node: Node) => void): void => {
    if (!v) return;
    switch (v.type) {
      case "StringLiteral":
        return onText(v.value, v);
      case "TemplateLiteral":
        for (const q of v.quasis) onText(q.value.cooked ?? q.value.raw, q);
        return;
      case "JSXExpressionContainer":
      case "ParenthesizedExpression":
      case "TSAsExpression":
      case "TSSatisfiesExpression":
        return readValue(v.expression, onText);
      case "ConditionalExpression":
        readValue(v.consequent, onText);
        return readValue(v.alternate, onText);
      case "LogicalExpression":
        return readValue(v.right, onText);
      case "ArrayExpression":
        for (const e of v.elements) readValue(e, onText);
        return;
      case "ObjectExpression":
        for (const p of v.properties) {
          if (p.type !== "ObjectProperty") continue;
          const key = p.key.type === "Identifier" ? p.key.name : p.key.type === "StringLiteral" ? p.key.value : "";
          if (!CODE_KEYS.has(key)) readValue(p.value, onText);
        }
        return;
      case "ArrowFunctionExpression":
        if (v.body.type !== "BlockStatement") readValue(v.body, onText);
        return;
    }
  };

  /** Every piece of text inside an element: its text, string children and sample() strings, at any depth. */
  const subtreeText = (n: Node, onText: (text: string, node: Node) => void): void => {
    if (!n) return;
    if (n.type === "JSXText") return onText(n.value, n);
    if (n.type === "JSXElement" || n.type === "JSXFragment") {
      for (const c of n.children) subtreeText(c, onText);
      return;
    }
    if (n.type === "JSXExpressionContainer") return subtreeText(n.expression, onText);
    if (n.type === "ConditionalExpression") {
      subtreeText(n.consequent, onText);
      return subtreeText(n.alternate, onText);
    }
    if (n.type === "LogicalExpression") return subtreeText(n.right, onText);
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "sample") {
      for (const a of n.arguments) readValue(a, onText);
      return;
    }
    if (n.type === "StringLiteral" || n.type === "TemplateLiteral") readValue(n, onText);
  };

  /** What an element is to a reader, for emoji-icon: a heading, a button or a menu item. */
  const roleOf = (open: Node, name: string): "heading" | "button" | "menu item" | undefined => {
    const exported = systemElement(name)?.name ?? name;
    const role = open.attributes.find((a: Node) => a.type === "JSXAttribute" && a.name.name === "role")?.value?.value;
    if (/^h[1-6]$/.test(name) || exported === "Heading" || (systemElement(name) && /Title$/.test(exported)) || role === "heading") return "heading";
    if (/Menu(?:bar)?(?:Radio|Checkbox)?Item$|^CommandItem$/.test(exported) || role === "menuitem") return "menu item";
    if (name === "button" || ["Button", "Toggle", "ToggleGroupItem"].includes(exported) || role === "button") return "button";
    return undefined;
  };

  const emojiIn = (element: string) => (text: string, node: Node) => {
    const hit = text.match(EMOJI)?.[0];
    if (hit) push("emoji-icon", node, m.emojiIcon(hit, element), hit);
  };

  /** formatted-number-prop: a Stat value or previous that is already a string. */
  const checkStatProp = (attr: Node) => {
    const raw = attr.value;
    if (!raw) return;
    const value = raw.type === "JSXExpressionContainer" ? raw.expression : raw;
    const literal = stringLiteralOf(value);
    if (literal === undefined && !isStringExpression(value)) return;
    const prop = attr.name.name;
    const shown = literal ?? sliceOf(value);
    push("formatted-number-prop", value, m.formattedNumberProp("Stat", prop, shown, literal === undefined ? undefined : parseFormatted(literal)), `${prop}=${literal === undefined ? `{${shown}}` : JSON.stringify(literal)}`);
  };

  const sliceOf = (n: Node) => code.slice(n.start, n.end);

  const walk = (n: Node): void => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "JSXElement") {
      const open = n.openingElement;
      const name = elementName(open.name);
      const system = systemElement(name);
      for (const attr of open.attributes) {
        if (attr.type !== "JSXAttribute") continue;
        const attrName = typeof attr.name.name === "string" ? attr.name.name : "";
        if (TEXT_ATTRIBUTES.has(attrName) || attrName === "labels") readValue(attr.value, checkText);
        if (system?.name === "Stat" && STAT_PROPS.includes(attrName)) checkStatProp(attr);
        // PageShell's title is the page's h1.
        if (system?.name === "PageShell" && attrName === "title") readValue(attr.value, emojiIn("PageShell title"));
      }
      for (const child of n.children) {
        if (child.type === "JSXText") checkText(child.value, child);
        else if (child.type === "JSXExpressionContainer" && (child.expression.type === "StringLiteral" || child.expression.type === "TemplateLiteral")) readValue(child.expression, checkText);
      }
      const role = roleOf(open, name);
      if (role) for (const c of n.children) subtreeText(c, emojiIn(name));
    }
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "sample") for (const a of n.arguments) readValue(a, checkText);
    for (const key of Object.keys(n)) {
      if (key === "loc" || key.endsWith("Comments") || key === "comments") continue;
      const value = n[key];
      if (Array.isArray(value)) for (const v of value) walk(v);
      else if (value && typeof value === "object" && typeof value.type === "string") walk(value);
    }
  };
  walk(ast);
  return findings;
}

function elementName(name: Node): string {
  if (name.type === "JSXIdentifier") return name.name;
  if (name.type === "JSXMemberExpression") return `${elementName(name.object)}.${name.property.name}`;
  if (name.type === "JSXNamespacedName") return `${name.namespace.name}:${name.name.name}`;
  return "?";
}

/** The text of a string literal or a template without expressions. */
function stringLiteralOf(n: Node): string | undefined {
  if (n.type === "StringLiteral") return n.value;
  if (n.type === "TemplateLiteral" && n.expressions.length === 0) return n.quasis[0]?.value.cooked ?? "";
  return undefined;
}

/** An expression that gives a string: a template, String(), a format helper, toFixed() and the like. */
function isStringExpression(n: Node): boolean {
  if (!n) return false;
  switch (n.type) {
    case "StringLiteral":
    case "TemplateLiteral":
      return true;
    case "CallExpression":
      if (n.callee.type === "Identifier") return FORMAT_FN.test(n.callee.name);
      return n.callee.type === "MemberExpression" && STRING_METHODS.test(n.callee.property?.name ?? "");
    case "ConditionalExpression":
      return isStringExpression(n.consequent) || isStringExpression(n.alternate);
    case "LogicalExpression":
      return isStringExpression(n.right);
    case "ParenthesizedExpression":
      return isStringExpression(n.expression);
  }
  return false;
}

/** What a formatted string was: the number to pass and the Stat format that writes it, when it can be read back. */
export function parseFormatted(text: string): { value?: number; format: "number" | "compact" | "currency" | "percent" } {
  const format = /%/.test(text)
    ? "percent"
    : /\d\s*(?:만|억|조|[kmb])\b|\d\s*(?:만|억|조)/i.test(text)
      ? "compact"
      : /[₩$€£¥]|원|\b(?:KRW|USD|EUR|JPY)\b/.test(text)
        ? "currency"
        : "number";
  if (format === "compact") return { format };
  const digits = text.replace(/[^\d.\-−]/g, "").replace("−", "-");
  const value = digits ? Number(digits) : NaN;
  return Number.isFinite(value) ? { value, format } : { format };
}
