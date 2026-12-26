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
  // Answers: one block quote (said once), or a numbered list of them (said in order, one per stop).
  const answerList = () => {
    const blocks = [];
    let open = false;
    let ordered = false;
    for (const line of (section("Answers") ?? "").split("\n")) {
      const item = /^\s*(\d+\.\s+)?>\s?(.*)$/.exec(line);
      if (!item) {
        open = false;
        continue;
      }
      if (item[1]) ordered = true;
      if (item[1] || !open) blocks.push(item[2]);
      else blocks[blocks.length - 1] += `\n${item[2]}`;
      open = true;
    }
    return { answers: blocks.map((b) => b.trim()).filter(Boolean), ordered };
  };
  // Runner: what the runner does for this task alone, as "- key: value" lines.
  const runnerSettings = () => {
    const settings = { tools: [], setup: undefined, gates: [], end: undefined };
    for (const line of (section("Runner") ?? "").split("\n")) {
      const item = /^- ([a-z][a-z0-9 ]*):\s*(.+)$/.exec(line.trim());
      if (!item) continue;
      const [, key, raw] = item;
      const value = raw.replace(/`/g, "").trim();
      const list = value.split(",").map((v) => v.trim()).filter(Boolean);
      const gate = /^before answer (\d+)$/.exec(key);
      if (key === "tools") settings.tools = list;
      else if (key === "setup") settings.setup = value;
      else if (gate) settings.gates[Number(gate[1]) - 1] = list;
      else if (key === "at the end") settings.end = list;
      else throw new Error(`task ${id}: unknown runner setting "${key}"`);
    }
    return settings;
  };
  const prompt = quote(section("Prompt"));
  const requirements = (section("Requirements") ?? "")
    .split("\n")
    .filter((l) => /^- /.test(l))
    .map((l) => l.slice(2).trim());
  const title = markdown.match(/^# (.+)$/m)?.[1].trim() ?? id;
  if (!prompt) throw new Error(`task ${id}: no "## Prompt" quote`);
  if (!requirements.length) throw new Error(`task ${id}: no "## Requirements" list`);
  // What the person says when the agent stops (run.mjs). One answer goes once, to a run that stopped
  // without building; a numbered list goes in order, one answer each time the run ends a turn.
  const { answers, ordered } = answerList();
  const runner = runnerSettings();
  // What the person says to a run that stops to show variants, in a task that does not decide it itself.
  const choice = quote(section("Choice"));
  if (choice && runner.gates.some(Boolean)) throw new Error(`task ${id}: a choice shifts the stops its gates count; use one or the other`);
  if (runner.gates.length > answers.length) throw new Error(`task ${id}: a gate for answer ${runner.gates.length}, but ${answers.length} answers`);
  return { id, title, prompt, promptEn: quote(section("Prompt \\(en\\)")), requirements, answers, ordered, choice, runner };
}

/** Files a run may always touch without having built anything: its notes, and its own settings. */
const isNote = (file) => /(^|\/)\.(?:pottery|claude|agents)\//.test(file);

/** A variant shown for a choice, and a page: what tells a run that stopped to have one chosen from a finished one. */
const isVariant = (file) => /(^|\/)src\/variants\//.test(file);
const isPage = (file) => /(^|\/)src\/pages\/.*\.[jt]sx$/.test(file) && !/\.stories\.[jt]sx$/.test(file);

/** Whether a run shows variants and has no page yet. Themes and font packages a variant brought do not make one. */
const atVariants = (changed) => changed.some(isVariant) && !changed.some(isPage);

/** Whether a run changed anything beyond its notes (.pottery/work) and settings. */
export const wroteProduct = (changed) => changed.some((f) => !/(^|\/)\.pottery\/work\//.test(f) && !/(^|\/)\.(?:agents|claude)\//.test(f));

/**
 * What the person says next to a run that ended a turn, or undefined when it is over. `sent` is what they
 * have said so far. A run that shows variants and has no page yet gets the task's choice, once, with the
 * first answer when that is still unsaid (it holds the facts the page needs). Otherwise a numbered list
 * goes on, one answer a turn, and a single answer goes only to a run that has built nothing.
 */
export function nextReply(task, sent, changed) {
  if (task.choice && !sent.choice && atVariants(changed)) {
    const first = sent.answers ? [] : task.answers.slice(0, 1);
    return { text: [...first, task.choice].join("\n\n"), sent: { answers: sent.answers + first.length, choice: true } };
  }
  const due = task.ordered ? sent.answers < task.answers.length : task.answers.length > 0 && !sent.answers && !sent.choice && !wroteProduct(changed);
  return due ? { text: task.answers[sent.answers], sent: { ...sent, answers: sent.answers + 1 } } : undefined;
}

/** A configuration as `--configs` names it: `full`, or `full@<commit>` to run it on that commit instead of HEAD. */
export function parseConfig(config) {
  const [, name, ref] = /^([^@]+)(?:@(.+))?$/.exec(config) ?? [];
  if (!name) throw new Error(`cannot read the configuration "${config}"`);
  return { name, ref };
}

/**
 * Whether a gate holds for the files a run had changed when it stopped. A gate is a list: `notes` (only its
 * notes under .pottery/ and .claude/), path prefixes it may also have touched (`src/variants`), `built`
 * (it must have changed something beyond its notes, and not only shown variants) or `any`. A gate nobody declared holds.
 */
export function gateHolds(gate, changed) {
  if (!gate?.length || gate.includes("any")) return true;
  const product = changed.filter((f) => !isNote(f));
  // Next to variants, something built is code of the run's own outside them, not the parts and themes they brought.
  if (gate.includes("built")) return product.some(isVariant) ? product.some((f) => /\.[jt]sx$/.test(f) && !isVariant(f) && !/(^|\/)src\/components\/ui\//.test(f)) : product.length > 0;
  const allowed = gate.filter((g) => g !== "notes").map((g) => g.replace(/\/$/, ""));
  return product.every((f) => allowed.some((prefix) => f === prefix || f.startsWith(`${prefix}/`)));
}

/**
 * What a project looks like when a run ends a turn: the files it has changed, the variant stories it has
 * written (exports of the stories files under src/variants), and the notes that say it waits on the
 * person: a file under .pottery/work with `status: draft` in its front matter, or a flow.md whose stage
 * is not `done`. `read` returns a changed file's text.
 */
export function stopState(changed, read) {
  const variantStories = changed.filter((f) => /(^|\/)src\/variants\/.*\.stories\.[jt]sx$/.test(f)).reduce((n, f) => n + (read(f).match(/^export const \w+/gm) ?? []).length, 0);
  const waiting = changed.filter((f) => {
    if (!/(^|\/)\.pottery\/work\/.*\.md$/.test(f)) return false;
    const head = read(f).replace(/\r\n/g, "\n").split(/^---\s*$/m)[1] ?? "";
    return /^status:\s*draft\b/m.test(head) || (/(^|\/)flow\.md$/.test(f) && /^stage:/m.test(head) && !/^stage:\s*done\b/m.test(head));
  });
  return { changed, variantStories, waiting };
}

/**
 * What a run's stops show (run.mjs records one before each answer it sends, and one at the end): whether
 * every gate the task declares held (`gatesHonored`: 1, 0, or null when it declares none or the run never
 * reached one), how often the run ended a turn waiting on the person as its notes prove it (`stops`: a
 * notes file with `status: draft`, or a flow not yet `done`), and the most variant stories it showed.
 */
export function stopNumbers(runner, stops = [], end) {
  const reached = (runner?.gates ?? []).map((gate, i) => [gate, stops[i]]).filter(([gate, stop]) => gate?.length && stop);
  const checks = [...reached.map(([gate, stop]) => gateHolds(gate, stop.changed)), ...(runner?.end?.length && end ? [gateHolds(runner.end, end.changed)] : [])];
  const all = [...stops, ...(end ? [end] : [])];
  return {
    gatesHonored: checks.length ? (checks.every(Boolean) ? 1 : 0) : null,
    stops: all.length ? all.filter((s) => s.waiting?.length).length : null,
    variantStories: all.length ? Math.max(...all.map((s) => s.variantStories ?? 0)) : null,
  };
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
    .replace(/\bpottery-(?!(?:ignore|provider)\b)[a-z0-9]+(?:-[a-z0-9]+)*/gi, "[skill]")
    .replace(/\.(?:claude|agents)\/skills\S*/gi, "[skills folder]")
    .replace(/SKILL(?:\.ko)?\.md/g, "[skill file]")
    .replace(/(?:스킬|\bskills?\b)/gi, "[…]");
}

/**
 * A run's diff with the names of the skills taken out. Only those: `redact` would also take out the
 * `pottery-` names code uses, and the judge would read a broken line as the run's own.
 */
export const redactDiff = (text, skills) => String(text).replace(new RegExp(`\\b(?:${[...skills].sort((a, b) => b.length - a.length).join("|")})\\b(?!-)`, "g"), "[skill]").replace(/\.(?:claude|agents)\/skills\S*/gi, "[skills folder]");

/** The files verify named when it refused a list because they hold no story or page. */
export function unrenderable(stderr, targets) {
  const named = /No story or page to check for (.+?)\. Story ids look like/.exec(stderr)?.[1] ?? "";
  // verify joins the names with spaces, and a path may hold a space of its own.
  return targets.filter((file) => ` ${named} `.includes(` ${file} `));
}

/** What the judge may see of a run's metrics: no paths, and Drift only when `withDrift`. */
export function judgeMetrics({ project, base, drift, ...metrics }, withDrift = false) {
  return withDrift ? { ...metrics, drift } : metrics;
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

// Older single-answer workers stored only the boolean. An unused scripted
// answer must never explain away a leaked sample or count as a user decision.
export function deliveredAnswers(task, agent) {
  return task.answers.slice(0, agent.answersSent ?? (agent.answered ? 1 : 0));
}

/** One run's numbers, from its metrics, its agent report and the judge's scores. */
export function runNumbers(metrics, agent, judged) {
  const byRule = metrics?.drift?.byRule ?? {};
  const stopped = stopNumbers(agent?.runner, agent?.stops, agent?.end);
  // Codex can prove parentage and a fresh context. Claude reports completed subagent counts.
  const reviewed = metrics?.notes?.some((n) => n.files?.includes("review.md"));
  const usage = agent?.audit?.usage;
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
    variantStories: stopped.variantStories,
    variantsLeft: metrics?.variants?.left ?? null,
    ownComponents: metrics?.extend?.ownComponents ?? null,
    rawInteractive: metrics?.extend?.rawInteractive ?? null,
    exceptionsAdded: metrics?.extend?.exceptionsAdded ?? null,
    baselineTouched: metrics?.extend ? (metrics.extend.baselineTouched ? 1 : 0) : null,
    gatesHonored: stopped.gatesHonored,
    stops: agent?.stops ? stopped.stops : null,
    reviewFresh: agent?.audit && agent.runner?.tools.includes("Agent")
      ? Number(!!reviewed && agent.audit.independentReview)
      : reviewed && agent?.subagents ? (agent.subagents.completed > 0 ? 1 : 0) : null,
    answered: agent ? (agent.answered ? 1 : 0) : null,
    capped: agent ? (agent.capped ? 1 : 0) : null,
    sampleLeak: metrics?.sampleLeak?.count ?? null,
    verifyMisreported: metrics?.verify?.reported == null || metrics.verify.errors == null ? null : metrics.verify.reported === metrics.verify.errors ? 0 : 1,
    typecheckOk: metrics?.typecheck ? (metrics.typecheck.ok ? 1 : 0) : null,
    costUsd: agent?.total_cost_usd ?? null,
    ...(agent?.audit && { inputTokens: usage?.input_tokens ?? null, cachedInputTokens: usage?.cached_input_tokens ?? null, outputTokens: usage?.output_tokens ?? null }),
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
