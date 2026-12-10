// Pure parts of the eval runner: tasks, blind labels, statistics and the summary. run.mjs does the I/O.

/** A battery task from its markdown: the prompt `run.mjs` sends (## Prompt) and the judge's checklist (## Requirements). */
export function parseTask(id, markdown) {
  const section = (name) => {
    const match = markdown.match(new RegExp(`^## ${name}\\s*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m"));
    return match ? match[1].trim() : undefined;
  };
  const quote = (text) =>
    text
      ?.split("\n")
      .filter((l) => l.startsWith(">"))
      .map((l) => l.replace(/^>\s?/, ""))
      .join("\n")
      .trim();
  const prompt = quote(section("Prompt"));
  const requirements = (section("Requirements") ?? "")
    .split("\n")
    .filter((l) => /^- /.test(l))
    .map((l) => l.slice(2).trim());
  const title = markdown.match(/^# (.+)$/m)?.[1].trim() ?? id;
  if (!prompt) throw new Error(`task ${id}: no "## Prompt" quote`);
  if (!requirements.length) throw new Error(`task ${id}: no "## Requirements" list`);
  // What the person says, once, when the agent stops to ask or to have a brief approved (run.mjs).
  const answers = quote(section("Answers")) || undefined;
  return { id, title, prompt, promptEn: quote(section("Prompt \\(en\\)")), requirements, answers };
}

/** Labels that say nothing about the configuration: run-<4 letters>, unique, in shuffled order. */
export function blindLabels(count, random = Math.random) {
  const letters = "abcdefghjkmnpqrstuvwxyz";
  const labels = new Set();
  while (labels.size < count) labels.add(`run-${Array.from({ length: 4 }, () => letters[Math.floor(random() * letters.length)]).join("")}`);
  return [...labels];
}

/** Mean and sample standard deviation; null values (a run that failed to report) are left out. */
export function stats(values) {
  const xs = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (!xs.length) return { mean: null, sd: null, n: 0 };
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = xs.length > 1 ? Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1)) : 0;
  return { mean, sd, n: xs.length };
}

/**
 * The agent's final message with the words that name a configuration taken out, so the judge cannot
 * tell which runs had the skills from the runs' own reports.
 */
export function redact(text) {
  return String(text ?? "")
    .replace(/\bpottery-(?:a11y|build|copy|immersive|motion|review|shape|states)\b/gi, "[skill]")
    .replace(/\.claude\/skills\S*/gi, "[skills folder]")
    .replace(/SKILL(?:\.ko)?\.md/g, "[skill file]")
    .replace(/(?:스킬|\bskills?\b)/gi, "[…]");
}

/**
 * The registry index without page templates, for the `full-no-templates` configuration. The registry
 * lists templates apart from the components, in `index.templates`, which is emptied. A template is also
 * an item named after a folder in design-system/templates/, or one the index marks as a template (type
 * `registry:block`, or `template` metadata on the item or under `meta.pottery`), so the filter holds
 * whichever way the index lists them. Returns the index and the names it dropped.
 */
export function withoutTemplates(index, templateNames = []) {
  const names = new Set(templateNames);
  const isTemplate = (item) => names.has(item.name) || item.type === "registry:block" || item.template != null || item.meta?.pottery?.template != null;
  const items = index.items ?? [];
  const removed = [...new Set([...items.filter(isTemplate).map((i) => i.name), ...(index.templates ?? []).map((t) => t.name)])];
  // An empty list, not a missing one: without the key the CLI would read design-system/templates/ instead.
  return { index: { ...index, items: items.filter((i) => !isTemplate(i)), ...(index.templates ? { templates: [] } : {}) }, removed };
}

/**
 * The registry index without effects, recipes and the effects runtime, for the `full-no-effects`
 * configuration. The built registry lists effects and recipes apart from the components, in
 * `index.effects` and `index.recipes`, which are emptied; the runtime is a component item (`effects`).
 * Items named after a folder in design-system/effects/ or recipes/, or marked with `effect` or `recipe`
 * metadata, go too, so the filter holds whichever way the index lists them. Returns the index and the
 * names it dropped.
 */
export function withoutEffects(index, names = [], runtimeItems = ["effects"]) {
  const drop = new Set([...names, ...runtimeItems]);
  const isEffect = (item) => drop.has(item.name) || item.kind === "effect" || item.kind === "recipe" || item.effect != null || item.recipe != null || item.meta?.pottery?.effect != null || item.meta?.pottery?.recipe != null;
  const items = index.items ?? [];
  const removed = [...new Set([...items.filter(isEffect).map((i) => i.name), ...(index.effects ?? []).map((e) => e.name), ...(index.recipes ?? []).map((r) => r.name)])];
  // Empty lists, not missing ones: without the keys the CLI reads design-system/effects/ and recipes/ instead.
  return { index: { ...index, items: items.filter((i) => !isEffect(i)), ...(index.effects ? { effects: [] } : {}), ...(index.recipes ? { recipes: [] } : {}) }, removed };
}

/** The last fenced JSON block in a reply, parsed. */
export function extractJson(text) {
  const blocks = [...String(text).matchAll(/```(?:json)?\s*\n([\s\S]*?)```/g)];
  const raw = blocks.length ? blocks[blocks.length - 1][1] : String(text);
  return JSON.parse(raw);
}

/**
 * The judge's scores, 0–10 (judge.md). `fit` is whether the structure answers the request, not a starting
 * point's shape. `impact` is how well the page's spectacle is spent, read from the filmstrip; the judge
 * leaves it null for a task that asks for none.
 */
export const JUDGE_DIMENSIONS = ["requirements", "fit", "accessibility", "system", "copy", "states", "design", "impact"];

/**
 * verify findings that are about effects and scenes (design-system/effects/README.md, "Stills and verify"):
 * the effect checks, text over an effect and text an effect draws, a lost context, requests to another host, and the scene checks.
 */
export const isEffectFinding = (kind) => /^(effect-|scene-)/.test(kind) || ["text-over-effect", "text-in-effect", "context-loss", "no-third-party", "scroll-hijack", "focus-in-view"].includes(kind);

/**
 * The verify error count an agent's final message claims, from the last line that mentions verify
 * ("9 errors", "오류 0개", "no errors"), or null when it reports none. Compared with what the score
 * measured, it shows whether the agent reported its own check truthfully.
 */
export function reportedVerifyErrors(text) {
  let found = null;
  for (const line of String(text ?? "").split(/\r?\n/)) {
    if (!/verify/i.test(line)) continue;
    const count = line.match(/(\d+)\s*errors?\b/i) ?? line.match(/오류\s*(\d+)\s*개/) ?? line.match(/(\d+)\s*개의?\s*오류/);
    if (count) found = Number(count[1]);
    else if (/\bno errors\b|오류(?:가|는)?\s*없/i.test(line)) found = 0;
  }
  return found;
}

/** One run's numbers, from its metrics, its agent report and the judge's scores. */
export function runNumbers(metrics, agent, judged) {
  const byRule = metrics?.drift?.byRule ?? {};
  return {
    ...Object.fromEntries(JUDGE_DIMENSIONS.map((d) => [d, judged?.[d] ?? null])),
    driftErrors: metrics?.drift?.errors ?? null,
    driftWarnings: metrics?.drift?.warnings ?? null,
    copyFindings: metrics ? (byRule["copy-terms"] ?? 0) + (byRule["hardcoded-josa"] ?? 0) + (byRule["locale-free-format"] ?? 0) : null,
    oneLanguage: metrics?.copy?.oneLanguageSamples ?? null,
    verifyErrors: metrics?.verify?.errors ?? null,
    effectFindings: metrics?.verify?.effectFindings ?? null,
    effectsUsed: metrics?.immersive?.used ?? null,
    customEffects: metrics?.immersive?.customEffects ?? null,
    answered: agent ? (agent.answered ? 1 : 0) : null,
    sampleLeak: metrics?.sampleLeak?.count ?? null,
    verifyMisreported: metrics?.verify?.reported == null || metrics.verify.errors == null ? null : metrics.verify.reported === metrics.verify.errors ? 0 : 1,
    typecheckOk: metrics?.typecheck ? (metrics.typecheck.ok ? 1 : 0) : null,
    costUsd: agent?.total_cost_usd ?? null,
    turns: agent?.num_turns ?? null,
    minutes: agent?.duration_ms != null ? agent.duration_ms / 60000 : null,
  };
}

const fmt = ({ mean, sd, n }, digits = 1) => (n ? `${mean.toFixed(digits)} ± ${sd.toFixed(digits)}` : "—");

/**
 * Per task, a table of configurations by measure (mean ± sd over runs). Higher is better for the judge's
 * dimensions and typecheck; lower for findings, errors, cost, turns and minutes.
 */
export function summarize(rows) {
  const tasks = [...new Set(rows.map((r) => r.task))];
  const configs = [...new Set(rows.map((r) => r.config))];
  const measures = Object.keys(rows[0]?.numbers ?? {});
  const lines = [];
  for (const task of tasks) {
    lines.push(`### ${task}`, "", `| Measure | ${configs.join(" | ")} |`, `| --- | ${configs.map(() => "---").join(" | ")} |`);
    for (const m of measures) {
      const cells = configs.map((c) => fmt(stats(rows.filter((r) => r.task === task && r.config === c).map((r) => r.numbers[m])), m === "costUsd" ? 2 : 1));
      lines.push(`| ${m} | ${cells.join(" | ")} |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

/** Whether two configurations differ by more than their runs vary: the only difference a report may claim. */
export function clearlyDifferent(a, b) {
  if (!a.n || !b.n) return false;
  return Math.abs(a.mean - b.mean) > Math.max(a.sd, b.sd, 0.0001);
}

const LATIN = /[A-Za-z]/;
const isLower = (c) => c != null && c >= "a" && c <= "z";
const isUpper = (c) => c != null && c >= "A" && c <= "Z";

/**
 * Where `term` (lowercase) starts in `text` as a word of its own. A Korean term matches anywhere, since
 * particles attach to it (주문을). A Latin one matches as a word or a camelCase part (`order`,
 * `newOrder`, `orderNumber`, `ORDER_ID`), never inside another word (`border`, `ordering`).
 */
function termHits(text, lower, term) {
  const hits = [];
  const latin = LATIN.test(term);
  for (let at = lower.indexOf(term); at !== -1; at = lower.indexOf(term, at + 1)) {
    if (latin) {
      const before = text[at - 1];
      const first = text[at];
      const after = text[at + term.length];
      const last = text[at + term.length - 1];
      const startsWord = !/[A-Za-z]/.test(before ?? "") || (isLower(before) && isUpper(first));
      // A word ends at a non-letter, or where the next camelCase part starts (orderNumber, not ORDERS).
      const endsWord = !/[A-Za-z]/.test(after ?? "") || (isUpper(after) && !isUpper(last));
      if (!startsWord || !endsWord) continue;
    }
    hits.push(at);
  }
  return hits;
}

/**
 * The sample terms a run may not leave behind: a template's `sampleTerms`, less the words the request
 * itself uses (a task about members may say "member", whatever the template's example was).
 */
export function leakTerms(sampleTerms, requestTexts) {
  const request = requestTexts.filter(Boolean).join("\n");
  const lower = request.toLowerCase();
  const terms = [...new Set(sampleTerms.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];
  const excluded = terms.filter((t) => termHits(request, lower, t).length > 0);
  return { terms: terms.filter((t) => !excluded.includes(t)), excluded };
}

/**
 * How often the terms occur in `text`. Longer terms win where they overlap, so 주문번호 counts once,
 * not also as 주문.
 */
export function countTerms(text, terms) {
  const lower = String(text).toLowerCase();
  const taken = new Uint8Array(lower.length);
  const byTerm = {};
  let count = 0;
  for (const term of [...terms].sort((a, b) => b.length - a.length)) {
    for (const at of termHits(String(text), lower, term)) {
      if (taken.subarray(at, at + term.length).some(Boolean)) continue;
      taken.fill(1, at, at + term.length);
      byTerm[term] = (byTerm[term] ?? 0) + 1;
      count++;
    }
  }
  return { count, byTerm };
}
