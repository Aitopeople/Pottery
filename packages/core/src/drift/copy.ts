import { classLiterals } from "./bindings.js";
import { coreMessages, getLocale } from "../i18n/index.js";
import { hasExplicitLevel, severityOf } from "./rules.js";
import type { CheckContext } from "./css.js";
import type { Finding } from "./types.js";

// Babel's AST, walked loosely: only the node shapes below are read.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Attributes whose string value a person reads or hears. */
export const TEXT_ATTRIBUTES = new Set([
  "aria-label",
  "aria-description",
  "aria-roledescription",
  "aria-valuetext",
  "title",
  "placeholder",
  "alt",
  "label",
  "description",
  "helperText",
  "emptyText",
  "empty",
  "tooltip",
  "heading",
  "caption",
  "confirmLabel",
  "cancelLabel",
]);

/**
 * Particles whose form depends on the word before them (사과를 / 귤을). One followed by a letter starts a
 * word instead (이번, 가지). 의, 도 and 만 never change, so they are fine after a value.
 */
const PARTICLE = /^(으로|이나|이랑|이에요|예요|을|를|이|가|은|는|과|와|로|나|랑)(?=$|[\s.,!?)'"’”~…:;])/u;

/** The particle pair to pass to josa(). */
const PAIR: Record<string, string> = { 을: "을/를", 를: "을/를", 이: "이/가", 가: "이/가", 은: "은/는", 는: "은/는", 과: "과/와", 와: "과/와", 으로: "으로/로", 로: "으로/로", 이나: "이나/나", 나: "이나/나", 이랑: "이랑/랑", 랑: "이랑/랑", 이에요: "이에요/예요", 예요: "이에요/예요" };

const HANGUL = /[가-힣]/u;
/** 합니다체 at the end of a sentence: 저장했습니다, 확인하십시오, 계속할까요 is 해요체 and does not match. */
const HAPNIDA_END = /(?:니다|십시오|니까\?)[.!?]?\s*$/u;
/** 해요체 at the end: 저장했어요, 확인해 주세요. */
const HAEYO_END = /요[.!?]?\s*$/u;

/**
 * Copy rules on TSX: words the design system's voice does not use (copy-terms, which also checks the
 * Korean speech level), particles glued to an inserted value (hardcoded-josa), and numbers, money and
 * dates formatted without a locale (locale-free-format). Text is what a person reads: JSX text, text
 * attributes, the strings in `sample({ … })` and `labels={{ … }}`.
 */
export function checkCopy(ast: Node, ctx: CheckContext): Finding[] {
  const findings: Finding[] = [];
  const m = coreMessages().drift;
  let bindings: ReturnType<typeof classLiterals> | undefined;
  function localizedWon(expr: Node) {
    const callee = expr?.callee;
    if (expr?.type !== "CallExpression" || callee?.type !== "MemberExpression" || callee.computed) return false;
    const korean = (node: Node) => node?.type === "StringLiteral" && /^ko(?:-KR)?$/i.test(node.value);
    if (callee.property.name === "toLocaleString") return korean(expr.arguments[0]);
    if (callee.property.name !== "format" || expr.arguments.length !== 1) return false;
    const obj = callee.object;
    const fmt = obj.type === "Identifier" ? (bindings ??= classLiterals(ast.program)).initializer(obj.name) : obj;
    return fmt?.type === "NewExpression" && fmt.callee.type === "MemberExpression" && !fmt.callee.computed
      && fmt.callee.object.name === "Intl" && fmt.callee.property.name === "NumberFormat" && korean(fmt.arguments[0]);
  }
  const level = (rule: "copy-terms" | "hardcoded-josa" | "locale-free-format") => severityOf(ctx.rules, rule);
  const push = (rule: "copy-terms" | "hardcoded-josa" | "locale-free-format", node: Node, message: string, text: string, review = false) => {
    const severity = level(rule);
    if (severity === "off") return;
    const advisory = review && (rule !== "copy-terms" || !ctx.copy?.projectRegister) && severity === "warn" && !hasExplicitLevel(ctx.rules, rule);
    findings.push({ rule, severity, ...(advisory && { designReview: true as const }), file: ctx.file, line: node.loc.start.line, column: node.loc.start.column + 1, message, text });
  };

  /** copy-terms and the speech level on one piece of text a person reads. */
  const checkText = (text: string, node: Node) => {
    const copy = ctx.copy;
    if (!copy || !text.trim()) return;
    const term = copy.terms.find((t) => t.regex.test(text));
    if (term) {
      const found = text.match(term.regex)?.[0] ?? term.find ?? "";
      push("copy-terms", node, m.copyTerm(found, term.use, getLocale() === "ko" ? term.why.ko : term.why.en), found);
      return;
    }
    if (!HANGUL.test(text)) return;
    if (copy.ko.register === "haeyo" && !copy.ko.formalForWarnings && HAPNIDA_END.test(text)) push("copy-terms", node, m.copyRegister(text.trim(), "haeyo"), text.trim(), true);
    else if (copy.ko.register === "hapnida" && HAEYO_END.test(text)) push("copy-terms", node, m.copyRegister(text.trim(), "hapnida"), text.trim(), true);
  };

  /** Strings in a value a person reads: a literal, a template's text, an object's values (labels, sample). */
  const readValue = (v: Node) => {
    if (!v) return;
    if (v.type === "StringLiteral") checkText(v.value, v);
    else if (v.type === "TemplateLiteral") for (const q of v.quasis) checkText(q.value.cooked ?? q.value.raw, q);
    else if (v.type === "JSXExpressionContainer") readValue(v.expression);
    else if (v.type === "ConditionalExpression") {
      readValue(v.consequent);
      readValue(v.alternate);
    } else if (v.type === "LogicalExpression") readValue(v.right);
    else if (v.type === "ObjectExpression") for (const p of v.properties) if (p.type === "ObjectProperty") readValue(p.value);
    else if (v.type === "ArrowFunctionExpression" && v.body.type !== "BlockStatement") readValue(v.body);
  };

  /** hardcoded-josa: a template's text after an inserted value starts with a particle. */
  const amount = (node: Node, expr: Node, text: string) => {
    const localized = localizedWon(expr);
    push("locale-free-format", node, localized ? m.currencyPlacement() : m.localeFreeMoney(), text, localized);
  };
  const checkTemplate = (t: Node) => {
    t.quasis.forEach((q: Node, i: number) => {
      if (i === 0) return;
      const text = q.value.cooked ?? q.value.raw;
      const particle = text.match(PARTICLE)?.[1];
      if (particle && HANGUL.test(text + (t.quasis[i - 1].value.cooked ?? ""))) push("hardcoded-josa", q, m.hardcodedJosa(particle, PAIR[particle]), `\${…}${particle}`);
    });
    // locale-free-format: money written by hand after a value.
    t.quasis.forEach((q: Node, i: number) => {
      if (i > 0 && /^원(?![가-힣])/u.test(q.value.cooked ?? q.value.raw)) amount(q, t.expressions[i - 1], "${…}원");
    });
    for (const e of t.expressions) if (isDatePart(e)) push("locale-free-format", e, m.localeFreeDate(), "getMonth()/getDate()");
  };

  const isDatePart = (e: Node): boolean => {
    const call = e.type === "BinaryExpression" ? e.left : e;
    return call?.type === "CallExpression" && call.callee.type === "MemberExpression" && /^get(FullYear|Month|Date|Day|Hours|Minutes)$/.test(call.callee.property?.name ?? "");
  };

  const walk = (n: Node): void => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "JSXElement") {
      for (const attr of n.openingElement.attributes) {
        if (attr.type !== "JSXAttribute") continue;
        const name = typeof attr.name.name === "string" ? attr.name.name : "";
        if (TEXT_ATTRIBUTES.has(name) || name === "labels") readValue(attr.value);
      }
      // JSX text, and a particle glued to the expression before it: {name}을
      n.children.forEach((child: Node, i: number) => {
        if (child.type !== "JSXText") return;
        checkText(child.value, child);
        const before = n.children[i - 1];
        const particle = child.value.match(PARTICLE)?.[1];
        if (before?.type === "JSXExpressionContainer" && before.expression.type !== "JSXEmptyExpression" && particle) push("hardcoded-josa", child, m.hardcodedJosa(particle, PAIR[particle]), `{…}${particle}`);
        if (before?.type === "JSXExpressionContainer" && /^원(?![가-힣])/u.test(child.value)) amount(child, before.expression, "{…}원");
      });
    }
    if (n.type === "CallExpression") {
      const callee = n.callee;
      if (callee.type === "Identifier" && callee.name === "sample") for (const a of n.arguments) readValue(a);
      if (callee.type === "MemberExpression" && /^toLocale(Date|Time)?String$/.test(callee.property?.name ?? "") && n.arguments.length === 0) {
        push("locale-free-format", n, m.localeFreeCall(callee.property.name), `.${callee.property.name}()`);
      }
    }
    if (n.type === "TemplateLiteral") checkTemplate(n);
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
