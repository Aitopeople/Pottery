#!/usr/bin/env node
// Two moments of pottery-build for a new or reshaped page. Run in the project folder:
//
//   pnpm exec node <this skill directory>/scripts/direction.mjs <task>          before building
//   pnpm exec node <this skill directory>/scripts/direction.mjs <task> --draft  once the whole page is drafted
//
// The first reads .pottery/work/<task>/design.md (its template ships with pottery-direction): were directions
// compared, and is one chosen? The second reads critique.md beside it: was the draft judged, and does it stand?
// It sees that the records say so. Whether the ideas differ and the judgement is right is for people.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** The words pottery's evaluations look for in the output (skills/evals/process.mjs). */
export const PASSED = "Direction check passed";
export const DRAFT_PASSED = "Draft check passed";
/** After this many rounds the best draft goes on, and the report says so. */
export const ROUNDS = 3;
/** What each kind of comparison lists under Options. */
const COMPARE = { directions: [5, "directions"], layouts: [2, "layouts in words"], screens: [3, "first screens"] };

/** Records are typed by hand and by agents: one form for accents and Hangul, and for a full-width colon. */
const plain = (text) => text.normalize("NFC").replaceAll("：", ":");
const same = (text) => plain(text).trim().toLowerCase();
const NAME = /^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u;
const VIEWS = ["desktop", "360"];
const posix = (path) => path.replaceAll("\\", "/");
/** Text with the template's `<fill this in>` marks, comments and empty quotes taken out. */
const filled = (text) => text.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^<>\n]+>/g, "").replace(/["“”'‘’「」]\s*["“”'‘’「」]/g, "").replace(/[\s.…:;,|*_-]+/g, " ").trim();
const quoted = (text) => [...text.matchAll(/(?<=^|[\s:])'([^'\n]+)'(?=[\s.,;]|$)|"([^"]*)"|“([^”]*)”|‘([^’]*)’|「([^」]*)」|『([^』]*)』/g)].some((m) => filled(m.slice(1).join("")) !== "");

/** An image file by its first bytes, so a renamed text file does not count. */
function isImage(bytes) {
  return bytes.subarray(0, 4).toString("latin1") === "\x89PNG" || (bytes[0] === 0xff && bytes[1] === 0xd8)
    || (bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP");
}

/** A record's text, its sections by lower-case heading, and the list items of a section. */
function read(source) {
  const text = plain(source).replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const head = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
  const fields = Object.fromEntries([...(head?.[1] ?? "").matchAll(/^([\w-]+):[ \t]*(.*)$/gm)]
    .map(([, key, value]) => [key, value.replace(/\s+#.*$/, "").replace(/<[^<>]*>/g, "").replace(/[*`]/g, "").trim().replace(/^(["'])(.*)\1$/, "$2")]));
  for (const key of ["status", "compare", "chosen-by"]) if (fields[key]) fields[key] = fields[key].toLowerCase();
  const sections = {};
  for (const part of text.slice(head?.[0].length ?? 0).replace(/<!--[\s\S]*?-->/g, "").split(/^## /m).slice(1)) {
    const end = part.indexOf("\n");
    sections[(end < 0 ? part : part.slice(0, end)).trim().replace(/:$/, "").toLowerCase()] = end < 0 ? "" : part.slice(end + 1);
  }
  // A line may go on below, indented or as a list of the other kind.
  const items = (section) => {
    const body = sections[section] ?? "";
    return body.split(/^(?:[-*+]|\d+\.) /m.exec(body)?.[0].match(/\d/) ? /^\d+\. /m : /^[-*+] /m).slice(1);
  };
  /** "- Label: text" lines as an object. Of two with one label the last counts, or both when joined. */
  const labels = (section, join = false) => items(section).flatMap((item) => {
    const at = item.search(/:| [—–] /);
    return at < 0 ? [] : [[item.slice(0, at).replace(/[*`]/g, "").trim().toLowerCase(), item.slice(at + 1).replace(/^[—–]/, "")]];
  }).reduce((all, [key, value]) => ({ ...all, [key]: join && all[key] ? `${all[key]}\n${value}` : value }), {});
  return { fields, sections, items, labels };
}

export function readRecord(source) {
  const { fields, sections, items, labels } = read(source);
  const options = items("options").flatMap((item) => {
    const match = /^\*\*(.+?)\*\*:?([\s\S]*)$/.exec(item);
    if (!match || !filled(match[1])) return [];
    // Labels are read with or without bold, before a colon or a dash.
    const text = match[2].replace(/[*`]/g, "");
    return [{
      name: match[1].replaceAll("`", "").replace(/:$/, "").trim(),
      text: text.replace(/\b(?:Lead|Flow|Layout|Character)(?:\s*:|\s+[—–])/g, ""),
      flow: filled(/\bFlow(?:\s*:|\s+[—–])([\s\S]*?)(?=\b(?:Lead|Layout|Character)(?:\s*:|\s+[—–])|$)/i.exec(text)?.[1] ?? ""),
    }];
  });
  return { fields, sections, options, choice: labels("choice"), answers: labels("answers", true) };
}

/** What still stands between this task and building: an empty `problems` means it may start. */
export function checkDirection(folder) {
  const file = join(folder, "design.md");
  if (!existsSync(file)) return { problems: ["there is no design.md"] };
  const { fields, sections, options, choice, answers } = readRecord(readFileSync(file, "utf8"));
  const problems = [];
  let expectedChosen = false;
  const judged = existsSync(join(folder, "critique.md")) && /\bverdict\b/i.test(readFileSync(join(folder, "critique.md"), "utf8"));
  const compare = fields.compare;
  for (const section of ["facts", "assumptions"]) {
    if (!filled(sections[section] ?? "")) problems.push(`"## ${section[0].toUpperCase()}${section.slice(1)}" is empty${section === "assumptions" ? '; write what you filled in, or "none"' : ""}`);
  }
  if (compare === "none") {
    if (judged) problems.push('a draft of this page was already judged: keep its directions under Options, add what the person asked for as one more ("chosen-by: person", with their words), and have the new draft judged');
    if (!filled(choice.reason ?? "")) problems.push('comparing nothing needs "- Reason:" under Choice');
    if (!quoted(choice.words ?? "")) problems.push('comparing nothing needs "- Words:" under Choice, quoting what the person said that settles the design, in quotation marks');
  } else if (Object.hasOwn(COMPARE, compare ?? "")) {
    const [needed, what] = COMPARE[compare];
    const names = options.map((o) => o.name);
    const chosen = names.find((n) => same(n) === same(fields.chosen ?? ""));
    if (new Set(names.map(same)).size < needed) problems.push(`Options lists ${names.length} of the ${needed} ${what}, one "- **name**: ..." line each`);
    for (const { name, text } of options) {
      if (!NAME.test(name)) problems.push(`option "${name}": use letters, digits and hyphens`);
      if (!filled(text)) problems.push(`option "${name}" does not say what it is`);
    }
    // What the person asked for after a draft was judged was never drawn as an option.
    if (compare === "screens") problems.push(...imageProblems(folder, names.filter((n) => NAME.test(n) && !(judged && fields["chosen-by"] === "person" && n === chosen && names.length > needed))));
    if (compare === "directions") problems.push(...flowProblems(options));
    if (!chosen) problems.push(fields.chosen ? `chosen: ${fields.chosen} is not one of the options` : "nothing is chosen yet");
    else {
      if (!filled(choice.why ?? "")) problems.push('say why it was chosen ("- Why:" under Choice)');
      // Five one-line ideas need one reason, and the one everybody has named. The person may still want that one.
      if (compare === "directions") {
        const byPerson = fields["chosen-by"] === "person";
        const expected = optionIn(choice.expected ?? "", names);
        expectedChosen = expected === chosen;
        if (!expected && !byPerson) problems.push('name the direction any page like this would have ("- Expected: <name>, <why>" under Choice)');
        else if (expectedChosen && !byPerson && (!filled(choice.own ?? "") || /^(?:none|nothing|n\/a|없음|없다)$/i.test(filled(choice.own)))) {
          problems.push(`${chosen} is the one you marked as expected: say which habits of such a page you leave out and what only this product has that takes their place ("- Own:" under Choice), or choose another`);
        }
      }
      if (compare !== "directions") for (const name of names) if (name !== chosen && !filled(choice[`dropped ${name}`.toLowerCase()] ?? "")) problems.push(`say why ${name} was dropped ("- Dropped ${name}:" under Choice)`);
    }
    if (fields["chosen-by"] === "person" && !quoted(choice.words ?? "")) problems.push('a choice the person made quotes them, in quotation marks ("- Words:" under Choice)');
  } else problems.push("compare: is not directions, layouts, screens or none");
  // A draft waits for the person (pottery-variants V7).
  if (fields.status !== "chosen") problems.push(`status: is ${fields.status || "empty"}, not chosen`);
  return { problems, compare, expectedChosen, byPerson: fields["chosen-by"] === "person", answers, chosen: options.map((o) => o.name).find((n) => same(n) === same(fields.chosen ?? "")), options: options.map((o) => o.name) };
}

/** Pages of different products came out with the same order of sections: the order is part of the idea. */
function flowProblems(options) {
  const problems = [];
  const seen = new Map();
  for (const { name, flow } of options) {
    if (!flow) problems.push(`option "${name}" does not say how the page runs from top to bottom ("Flow:")`);
    else if (seen.has(same(flow))) problems.push(`${name} runs in the same order as ${seen.get(same(flow))}`);
    else seen.set(same(flow), name);
  }
  return problems;
}

/** The option a text starts with, whatever quotes or brackets stand around its name. */
function optionIn(text, names) {
  const said = same(text.replace(/[*`"'“”‘’「」『』]/g, "").replace(/^[^\p{L}\p{N}]+/u, ""));
  return names.filter((name) => said.startsWith(same(name)) && !/^[\p{L}\p{N}_-]/u.test(said.slice(same(name).length))).sort((a, b) => b.length - a.length)[0];
}

/** The rounds in critique.md, in order. The heading may name the direction that was judged: "## Round 1: <name>". */
function readRounds(folder) {
  const { sections, labels } = read(readFileSync(join(folder, "critique.md"), "utf8"));
  return Object.keys(sections).flatMap((heading) => {
    const [, number, rest] = /^round (\d+)\b(.*)$/.exec(heading) ?? [];
    if (!number) return [];
    const said = labels(heading);
    const word = (label) => /^[a-z]+/.exec(same((said[label] ?? "").replace(/[*`"]/g, "")))?.[0];
    return [{ number: Number(number), of: /[\p{L}\p{N}]/u.test(filled(rest)) ? rest.replace(/^[\s:,—–-]+/, "").trim() : "", judge: word("judge"), verdict: word("verdict"), weakest: said.weakest, next: said.do }];
  }).sort((a, b) => a.number - b.number);
}

/**
 * What the critique says about the draft: an empty `problems` means it may be finished. A critique is about
 * the direction it saw, so only the rounds on the chosen one count; a round without a name counts for any.
 * A direction the person chose is theirs: on `change` it is reworked inside that direction, or they say
 * what they want, and its rounds are counted on their own.
 */
export function checkDraft(folder, { byPerson = false, answers = {}, chosen, options = [] } = {}) {
  if (!existsSync(join(folder, "critique.md"))) return { problems: ["there is no critique.md: nobody has judged the draft"], rounds: [] };
  const rounds = readRounds(folder).map((round) => ({ ...round, option: optionIn(round.of, options) }));
  const problems = rounds.length ? [] : ['critique.md has no "## Round 1"'];
  for (const { number, of, option, judge, verdict, weakest, next } of rounds) {
    if (of && !option) problems.push(`round ${number} is headed "${of}", which is not under Options: head it with the direction it judged, and put that one back if it was taken out`);
    if (judge !== "fresh" && judge !== "self") problems.push(`round ${number}: "- Judge:" is not fresh or self`);
    if (verdict !== "refine" && verdict !== "change") problems.push(`round ${number}: "- Verdict:" is not refine or change`);
    if (!filled(weakest ?? "")) problems.push(`round ${number} does not name the weakest thing ("- Weakest:")`);
    if (!filled(next ?? "")) problems.push(`round ${number} does not say what to do ("- Do:")`);
  }
  const own = rounds.filter((round) => !round.option || round.option === chosen);
  const last = own.at(-1);
  const spent = (byPerson ? own : rounds).length >= ROUNDS;
  const kept = byPerson && last?.verdict === "change" && quoted(answers[`round ${last.number}`] ?? "");
  if (rounds.length && !last) {
    problems.push(`round ${rounds.at(-1).number} judged ${rounds.at(-1).option}, and ${chosen} is chosen now: ${spent ? "the rounds are used up, so choose a direction whose draft was judged and finish that" : `draft ${chosen} and have that judged`}`);
  } else if (last?.verdict === "change" && !spent && !kept) {
    problems.push(byPerson
      ? `round ${last.number} says change, and the person chose this direction: draft it again inside that direction and have it judged, or show them the critique and quote their answer in design.md ("- Round ${last.number}:" under "## Answers")`
      : `round ${last.number} says change: choose another direction in design.md, draft the page again and have that judged`);
  }
  return { problems, rounds, last, kept };
}

function imageProblems(folder, names) {
  const problems = [];
  const files = readdirSync(folder);
  const seen = new Map();
  for (const name of names) for (const view of VIEWS) {
    const file = files.find((f) => ["png", "jpg", "jpeg", "webp"].some((type) => same(f) === same(`${name}-${view}.${type}`)));
    if (!file) {
      problems.push(`no ${name}-${view}.png`);
      continue;
    }
    const bytes = readFileSync(join(folder, file));
    if (!isImage(bytes)) {
      problems.push(`${file} is not an image`);
      continue;
    }
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (seen.has(hash)) problems.push(`${file} is the same picture as ${seen.get(hash)}`);
    else seen.set(hash, file);
  }
  return problems;
}

function main(task, draft) {
  if (!task || !/^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u.test(task)) {
    console.error("Usage: direction.mjs <task> [--draft], <task> being the folder name under .pottery/work");
    return 1;
  }
  const folder = join(process.cwd(), ".pottery", "work", task);
  const shown = `.pottery/work/${task}`;
  const direction = checkDirection(folder);
  const { problems, compare, chosen, options, expectedChosen } = direction;
  if (problems.length) {
    console.log([
      `No direction to build yet (${shown}):`,
      ...problems.map((p) => `- ${p}`),
      "",
      "Follow pottery-direction D1, D7 and D11 (its table says how much to compare), then run this again. Open no template, effect list or look before it passes.",
    ].join("\n"));
    return 1;
  }
  if (draft) return mainDraft(folder, shown, direction);
  const skills = resolve(dirname(realpathSync(fileURLToPath(import.meta.url))), "../..");
  const how = ["looks", "catalog"].map((name) => join(skills, "pottery-immersive", "references", `${name}.md`)).filter((path) => existsSync(path));
  console.log([
    `${PASSED}: ${compare === "none" ? "the person settled the design" : `${chosen}, chosen from ${options.join(", ")}${compare === "screens" ? "" : compare === "layouts" ? ", in words, as a work screen that joins a product" : ", in words"}${expectedChosen ? "; it is the expected one" : ""}`}.`,
    "",
    "These may be opened now, for how something is made and not for the idea:",
    "- templates: pottery find --kind template <purpose>",
    "- effects and scroll recipes: pottery find --kind effect <purpose>, pottery find --kind recipe <purpose>",
    ...(how.length ? [`- layers and their props: ${how.map((path) => posix(relative(process.cwd(), path))).join(", ")}`] : []),
    ...(compare === "none" ? [] : ["", "Draft the whole page next, then have it judged before you polish it (pottery-direction D10) and run this with --draft."]),
  ].join("\n"));
  return 0;
}

function mainDraft(folder, shown, direction) {
  if (direction.compare === "none") {
    console.log(`${DRAFT_PASSED}: the person settled the design, so its composition is not judged again.`);
    return 0;
  }
  const { problems, rounds, last, kept } = checkDraft(folder, direction);
  if (problems.length) {
    console.log([`The draft is not ready to finish (${shown}):`, ...problems.map((p) => `- ${p}`), "", "Follow pottery-direction D10, then run this again. Leave states and polish for later."].join("\n"));
    return 1;
  }
  console.log([
    `${DRAFT_PASSED}: ${last.verdict} after ${rounds.length} round${rounds.length === 1 ? "" : "s"}.`,
    kept ? "The person keeps this direction: do what they said, and what the critique says that fits it." : last.verdict === "change" ? "The rounds are used up: go on with the best draft, and say in the report what the critique still holds against it." : `Do what round ${last.number} says, the composition first. Take the pictures again, hold each point against them and write what they show under Answers; a new lead or order of sections is judged once more. Then the states and the checks.`,
    ...(last.judge === "self" ? ["You judged it yourself: say so in the report."] : []),
  ].join("\n"));
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  process.exitCode = main(args.find((a) => !a.startsWith("--")), args.includes("--draft"));
}
