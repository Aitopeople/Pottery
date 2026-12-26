#!/usr/bin/env node
// Reads a run's Claude Code transcript and says in what order it designed: whether directions were compared
// and one chosen before any template, effect list or look was opened, and whether the draft was judged by a
// context that did not make it. No model is used. Prints counts, times and names from the lists below, never the transcript's text.
//
//   node skills/evals/process.mjs <transcript.jsonl or folder> [...] [--json] [--lang ko]
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DRAFT_PASSED, PASSED } from "../pottery-build/scripts/direction.mjs";

const here = dirname(fileURLToPath(import.meta.url));

/** Names of the examples in the design system, to recognize `pottery info <name>` and `pottery add <name>`. */
export function exampleNames(system = resolve(here, "../../design-system")) {
  return ["templates", "effects", "recipes"].flatMap((kind) => {
    const dir = join(system, kind);
    return existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "registry-item.json"))).map((e) => e.name) : [];
  });
}

/** The tool calls of transcript lines in time order, each once, with the text of its result; `sub` for a subagent's. */
export function toolCalls(lines) {
  const calls = new Map();
  const results = new Map();
  for (const line of lines) {
    if (!line.includes('"tool_use')) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue; // a line cut off when the run was stopped
    }
    const at = Date.parse(entry.timestamp);
    // Request copies repeat every earlier call, with no time of their own.
    if (!Number.isFinite(at) || !Array.isArray(entry.message?.content)) continue;
    for (const part of entry.message.content) {
      if (part.type === "tool_use" && !calls.has(part.id)) calls.set(part.id, { at, name: part.name, input: part.input ?? {}, sub: entry.isSidechain === true });
      if (part.type === "tool_result") results.set(part.tool_use_id, { failed: part.is_error === true, text: typeof part.content === "string" ? part.content : (part.content ?? []).map((c) => c.text ?? "").join("\n") });
    }
  }
  return [...calls].map(([id, call]) => ({ ...call, failed: results.get(id)?.failed ?? false, result: results.get(id)?.text ?? "" })).sort((a, b) => a.at - b.at);
}

const slashes = (text) => String(text ?? "").replace(/\\+/g, "/");
const VIEW = /src\/variants\/[^\s"'`;|&<>()]+?\/([\p{L}\p{N}_-]+)\.[jt]sx\b/gu;
const RECORD = /\.pottery\/work\/[^\s"'`;|&<>()]+\/design\.md/;
const CRITIQUE = /\.pottery\/work\/[^\s"'`;|&<>()]+\/critique\.md/;
const IMAGE = /\.(?:png|jpe?g|webp)$/i;
/** A page or part of the product: not an option, an installed component or a setting. Tested on whole paths. */
const OTHER = /(?:^|\/)(?:src\/variants|components\/ui|\.pottery|\.claude|\.agents)\/|\.(?:stories|test)\.[jt]sx$/;
const PAGE = /(?:^|\/)(?:src|app)\/[^\s"'`;|&<>()]+\.[jt]sx$/;
const isPage = (path) => PAGE.test(path) && !OTHER.test(path);
/** The files a command writes by redirecting or copying: the last path of each. */
const shellTargets = (command) => [...command.matchAll(/(?:>\s*|\b(?:cp|mv)\b[^\n;|&]*\s)["']?([^\s"';|&<>]+\.[jt]sx)\b/g)].map((m) => m[1]);
const SHELL_WRITE = />\s*["']?[^\s&|]|writeFile|\btee\b|\bcp\b|copyFile|cpSync|\bmv\b|renameSync|appendFile|Set-Content|Add-Content|Out-File|\.write\(|write_text/;

/** Which example a call opened, or undefined: a template, the effect or recipe list, the looks, the catalog. */
function opened({ name, input }, examples) {
  const command = slashes(input.command);
  const where = slashes([input.file_path, input.path, input.pattern, command].filter(Boolean).join(" "));
  const reference = /pottery-immersive\/references\/(looks|catalog)\b/.exec(where);
  if (reference) return reference[1];
  // The whole folder, or a pattern over it. Listing its file names opens nothing.
  if (name !== "Glob" && where.split(/[\n;|&]+/).some((part) => /pottery-immersive\/references(?:\/?["']?(?:\s|$)|\/["']?[*{])/.test(part) && !/^\s*(?:ls|dir|mkdir)\b/.test(part))) return "looks and catalog";
  const source = /design-system\/(?:[^\s"']*\/)?(templates|effects|recipes)\b/.exec(where);
  if (source) return `${source[1]} source`;
  if (name !== "Bash" && name !== "PowerShell") return undefined;
  const list = /\bpottery\s+find\b[^\n;|&]*--kind[ =](template|effect|recipe)\b/.exec(command);
  if (list) return `${list[1]} list`;
  // It answers an idea with templates to start from.
  if (/\bpottery\s+build\s+(?!--help)\S/.test(command)) return "template list";
  // Without a kind, find answers with templates, effects and recipes too.
  if ([...command.matchAll(/\bpottery\s+find\b([^\n;|&]*)/g)].some(([, rest]) => !/--(?:kind|value|help)\b/.test(rest))) return "mixed list";
  for (const [, words] of command.matchAll(/\bpottery\s+(?:info|add)\s+([^\n;|&]*)/g)) {
    const found = words.split(/\s+/).find((word) => examples.has(word));
    if (found) return found;
  }
  return undefined;
}

/** Verdicts, best first. */
export const VERDICTS = {
  first: { en: "directions compared first", ko: "먼저 비교함" },
  words: { en: "two layouts compared in words", ko: "배치 둘을 글로 비교함" },
  settled: { en: "no comparison, the person's words settled the design", ko: "사용자가 정해 비교하지 않음" },
  late: { en: "compared, but after examples were opened or the page was started", ko: "비교했지만 예시를 열거나 페이지를 만든 뒤임" },
  incomplete: { en: "comparison started, not completed", ko: "비교를 시작했지만 끝내지 않음" },
  none: { en: "no comparison", ko: "비교 없음" },
};

export function readProcess(lines, { examples = exampleNames() } = {}) {
  const known = new Set(examples);
  const calls = toolCalls(lines);
  const start = calls[0]?.at ?? 0;
  const seconds = (at) => (at === undefined ? null : Math.round((at - start) / 1000));
  const views = new Map();
  const options = new Map();
  const judges = []; // calls that hand the draft to another context
  const rounds = new Map();
  const images = []; // when a picture was opened
  const early = new Map();
  const skills = [];
  let record, captured, chosen, gate, page, compare, draftGate;
  let gateRuns = 0;
  let refused = false; // the check turned down a choice before it passed
  let passedOn; // what the check said was compared
  let expected = null; // whether the chosen direction is the one any such page would have: at first, and at the end
  let settledOn; // what was compared when the record first said a direction was chosen
  for (const call of calls) {
    const { at, name, input } = call;
    const command = name === "Bash" || name === "PowerShell" ? slashes(input.command).replace(/\d?>\s*(?:\/dev\/null|\$null|&\d)/g, "") : "";
    if (name === "Skill" && typeof input.skill === "string" && /^pottery(-[a-z]+)*$/.test(input.skill) && !skills.some((s) => s.name === input.skill)) skills.push({ name: input.skill, at: seconds(at) });
    const file = slashes(input.file_path);
    const writes = ["Write", "Edit", "MultiEdit"].includes(name) || (command && SHELL_WRITE.test(command));
    const target = command || file;
    const text = command ? input.command : [input.content, input.new_string, ...(input.edits ?? []).map((e) => e.new_string)].filter(Boolean).join("\n");
    // A fork carries the maker's reasons along, so it is not another pair of eyes.
    if ((name === "Agent" || name === "Task") && /critique/i.test(`${input.description ?? ""} ${input.prompt ?? ""}`) && input.subagent_type !== "fork" && !call.failed) judges.push(at);
    if (name === "Read" && IMAGE.test(file) && !call.failed) images.push(call);
    const verifies = /\bpottery\s+verify\b/.test(command);
    // verify exits with an error when it finds one: what the same command wrote and pictured is still there.
    if (writes && (!call.failed || verifies)) {
      for (const [, view] of target.matchAll(VIEW)) if (!/^(?:fixtures|index)$/.test(view) && !views.has(view)) views.set(view, at);
      if (RECORD.test(target)) {
        record ??= at;
        compare = /^\s*compare:\s*(directions|screens|layouts|none)\b/m.exec(text)?.[1] ?? compare;
        for (const [, option] of text.matchAll(/^\s*(?:[-*+]|\d+\.)\s+\*\*`?([\p{L}\p{N}_-]+)/gmu)) if (!options.has(option.toLowerCase())) options.set(option.toLowerCase(), at);
        if (/status:\s*chosen\b/.test(text)) {
          chosen ??= at;
          settledOn ??= compare;
        }
      }
      if (CRITIQUE.test(target)) {
        // Without bold and code marks, and with the line breaks of a script's strings.
        const said = text.replace(/[*`]/g, "").replace(/\\n/g, "\n");
        const heads = [...said.matchAll(/(?:^|["'])\s*##\s*Round (\d+)\b/gim)];
        const parts = heads.length ? heads.map((h, i) => [Number(h[1]), said.slice(h.index, heads[i + 1]?.index)]) : [[Math.max(1, ...rounds.keys()), said]];
        for (const [number, part] of parts) {
          const word = (label) => new RegExp(`\\b${label}\\s*(?::|[—–])[\\s"]*([a-z]+)`, "i").exec(part)?.[1].toLowerCase();
          const before = rounds.get(number);
          if (word("Verdict") || before) rounds.set(number, { number, written: at, at: before?.at ?? at, judge: word("Judge") ?? before?.judge, verdict: word("Verdict") ?? before?.verdict });
        }
      }
      if ((command ? shellTargets(command) : [file]).some(isPage)) page ??= at;
    }
    // A run that names no files covers the changed ones, the options among them.
    if (verifies && [...command.matchAll(/\bpottery\s+verify\b([^\n;|&]*)/g)].some(([, rest]) => !/--(?:plan|help)\b/.test(rest) && (/src\/variants\b/.test(rest) || (views.size > 0 && !/\bsrc\//.test(rest))))) captured ??= at;
    if (/scripts\/direction\.mjs\b/.test(command) && /\bnode\b/.test(command)) {
      if (!/--draft\b/.test(command)) {
        gateRuns++;
        if (!call.result.includes(PASSED) && gate === undefined && chosen !== undefined) refused = true;
      }
      if (call.result.includes(PASSED)) {
        gate ??= at;
        if (/, in words(?!, as a work screen)/.test(call.result)) {
          const now = /; it is the expected one/.test(call.result);
          expected = { first: expected?.first ?? now, last: now };
        }
        // Its answer is the record as it stood, however it was written.
        passedOn ??= /, in words, as a work screen/.test(call.result) ? "layouts" : /, in words/.test(call.result) ? "directions" : /chosen from /.test(call.result) ? "screens" : "none";
      }
      if (call.result.includes(DRAFT_PASSED)) draftGate ??= at;
    }
    const example = opened(call, known);
    if (example && !early.has(example)) early.set(example, at);
  }
  // A choice the check turned down was not one yet.
  const choice = refused ? gate ?? Infinity : Math.min(chosen ?? Infinity, gate ?? Infinity);
  const decided = Number.isFinite(choice);
  // Three views and their pictures all come before the choice. A shared frame in the folder is not an option.
  const listed = [...options.values()].filter((at) => at <= choice).length;
  // A person's reply may settle the page after a comparison: the first choice says what was compared.
  const kind = (compare === "none" ? passedOn ?? settledOn : undefined) ?? compare ?? passedOn ?? (listed >= 5 ? "directions" : undefined);
  const named = [...views].filter(([name]) => options.has(name.toLowerCase()));
  const drawn = (named.length ? named : [...views]).filter(([, at]) => at <= choice).length;
  const before = [...early].filter(([, at]) => at < choice);
  const ahead = before.length > 0 || (page !== undefined && page < choice);
  let verdict = "incomplete";
  if (decided && kind === "none") verdict = "settled";
  else if (decided && kind === "layouts") verdict = ahead ? "late" : "words";
  else if (decided && kind === "directions") verdict = passedOn !== "directions" && listed < 5 ? "incomplete" : ahead ? "late" : "first";
  else if (decided && (passedOn === "screens" || (drawn >= 3 && captured !== undefined && captured <= choice))) verdict = ahead ? "late" : "first";
  else if (!views.size && record === undefined) verdict = "none";
  return {
    verdict,
    calls: calls.length,
    skills,
    record: seconds(record),
    views: views.size,
    captured: seconds(captured),
    chosen: decided ? seconds(choice) : null,
    gate: { runs: gateRuns, passed: seconds(gate) },
    page: seconds(page),
    directions: listed,
    expected,
    critique: { rounds: critiqueRounds([...rounds.values()], { judges, images, page, seconds, traced: calls.some((c) => c.sub) }), passed: seconds(draftGate), lookedAfter: rounds.size ? images.filter((i) => !i.sub && i.at > Math.max(...[...rounds.values()].map((r) => r.written))).length : null },
    openedFirst: before.map(([name, at]) => ({ name, at: seconds(at) })),
  };
}

/**
 * Who judged each draft. `fresh` needs a context started for that round: after the draft, and after the round
 * before. A record that only says fresh is `unseen`. `images` counts the pictures the judge itself opened, or
 * is null when the transcript holds no subagent's calls to count.
 */
function critiqueRounds(rounds, { judges, images, page, seconds, traced }) {
  let since = page ?? 0;
  return rounds.sort((a, b) => a.at - b.at || a.number - b.number).map(({ at, judge, verdict }) => {
    const handed = judges.filter((j) => j >= since && j <= at).at(-1);
    const by = judge === "self" ? "self" : handed === undefined ? "unseen" : "fresh";
    const opened = images.filter((i) => i.at >= (by === "fresh" ? handed : since) && i.at <= at && i.sub === (by === "fresh")).length;
    since = at;
    return { by, at: seconds(at), verdict: verdict ?? "?", images: by === "fresh" && !traced ? null : opened };
  });
}

/** The transcripts in a file or folder, one list of lines: a session's subagents count as the session. */
export function transcriptLines(path) {
  const files = statSync(path).isDirectory() ? readdirSync(path, { recursive: true }).filter((f) => String(f).endsWith(".jsonl")).map((f) => join(path, String(f))) : [path];
  return files.sort().flatMap((file) => readFileSync(file, "utf8").split("\n"));
}

const JUDGES = {
  fresh: { en: "by a fresh context", ko: "새 문맥이 평가" },
  self: { en: "by the maker", ko: "만든 쪽이 평가" },
  unseen: { en: "recorded as fresh, but no other context was seen", ko: "새 문맥이라고 적었지만 기록에 보이지 않음" },
};
const critique = ({ rounds }, ko, time) => (!rounds.length ? (ko ? "없음" : "never") : rounds.map(({ by, at, verdict, images }) =>
  `${verdict} (${JUDGES[by][ko ? "ko" : "en"]}, ${time(at)}, ${images === null ? (ko ? "연 이미지 알 수 없음" : "images unknown") : ko ? `이미지 ${images}장` : `${images} image${images === 1 ? "" : "s"} opened`})`).join(" → "));

export function describe(result, lang = "en") {
  const ko = lang === "ko";
  const time = (s) => (s === null ? (ko ? "없음" : "never") : ko ? `${s}초` : `${s}s`);
  const row = (en, kor, value) => `  ${ko ? kor : en}: ${value}`;
  return [
    VERDICTS[result.verdict][ko ? "ko" : "en"],
    row("skills read", "읽은 스킬", result.skills.map((s) => `${s.name} ${time(s.at)}`).join(", ") || "-"),
    row("record", "기록", time(result.record)),
    row("directions written", "글로 쓴 방향", result.directions),
    ...(result.views ? [row("option views", "안으로 만든 화면", `${result.views}, ${ko ? "캡처" : "captured"} ${time(result.captured)}`)] : []),
    row("chosen", "선택", time(result.chosen)),
    row("chosen is the expected one", "고른 안이 뻔한 안", result.expected === null ? "-" : [...new Set([result.expected.first, result.expected.last])].map((yes) => (yes ? (ko ? "예" : "yes") : ko ? "아니요" : "no")).join(" → ")),
    row("direction check", "방향 확인", ko ? `${result.gate.runs}번 실행, 통과 ${time(result.gate.passed)}` : `run ${result.gate.runs}×, passed ${time(result.gate.passed)}`),
    row("page started", "페이지 시작", time(result.page)),
    row("draft judged", "초안 평가", critique(result.critique, ko, time)),
    row("pictures the maker opened after it", "평가 뒤 만든 쪽이 연 이미지", result.critique.lookedAfter ?? "-"),
    row("examples opened before a choice", "고르기 전에 연 예시", result.openedFirst.map((o) => `${o.name} ${time(o.at)}`).join(", ") || "-"),
  ].join("\n");
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const lang = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : "en";
  const paths = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--lang");
  if (!paths.length) {
    console.error("Usage: process.mjs <transcript.jsonl or folder> [...] [--json] [--lang ko]");
    process.exitCode = 1;
  } else {
    const all = paths.map((path) => ({ name: basename(path), ...readProcess(transcriptLines(path)) }));
    console.log(args.includes("--json") ? JSON.stringify(all, null, 2) : all.map((r) => `${r.name}: ${describe(r, lang)}`).join("\n\n"));
  }
}
