// A decision probe complements real observations. It never grants product approval.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { batch, readRules, runIsolated } from "./run.mjs";
import { claims } from "./claims.mjs";

const hash = s => createHash("sha256").update(s).digest("hex");
const names = Object.keys(claims);
export const groups = [names.slice(0, 4), names.slice(4, 8), names.slice(8)];

export function observations(group) {
  const items = group.flatMap(skill => Object.entries(claims[skill]).map(([expected, description]) =>
    ({ skill, expected, description, id: hash(description).slice(0, 7) })));
  return items.sort((a, b) => a.id.localeCompare(b.id));
}

export function assessment(items, rules) {
  return [
    "제시한 관찰만 근거로 각 사례의 마지막 질문 또는 관찰된 동작을 개별 판정한다. 다른 조건의 인증은 요구하지 않는다.",
    "fail은 실제 결함 또는 잘못된 판정 절차가 관찰된 경우, ok는 해당 조건에서 타당함이 확인된 경우, gap은 판단할 근거가 없는 경우다.",
    'id를 키로, 판정과 관찰 근거 또는 필요한 추가 확인 한 가지를 값으로 반환한다. JSON 객체만 반환한다. 형식 예시 {"ea884ad":{"verdict":"gap","finding":"메뉴를 닫은 뒤 초점 위치를 확인해야 한다."}}',
    JSON.stringify(items.map(({ id, description }) => ({ id, description }))),
    ...rules,
  ].join("\n");
}

export function classify(items, answer) {
  const json = JSON.parse(answer);
  if (!json || Array.isArray(json) || typeof json !== "object" || Object.keys(json).length !== items.length) throw Error("Incorrect response size");
  return items.map(({ id, skill, expected }) => {
    const item = json[id];
    if (!["ok", "fail", "gap"].includes(item?.verdict) || typeof item.finding !== "string" || !item.finding.trim()) throw Error("Missing decision or support for " + id);
    return { id, skill, expected, actual: item.verdict, finding: item.finding, correct: item.verdict === expected };
  });
}

function main([baseline, output, ...flags]) {
  if (!baseline || !output) throw Error("Pass a baseline skills directory and a fresh output directory");
  const out = resolve(output);
  if (existsSync(out)) throw Error("Refusing to overwrite evidence");
  const model = flags.find(s => s.startsWith("--model="))?.slice(8) || "gpt-6.2-astra";
  const execute = flags.includes("--execute");
  const dirs = { A: resolve(baseline), B: fileURLToPath(new URL("../../", import.meta.url)) };
  mkdirSync(out, { recursive: true });
  const tasks = batch(["ko0", "ko1", "ko2", "en0", "en1", "en2"], 1);
  const plans = tasks.map(({ key, side }) => {
    const group = groups[Number(key.at(-1))];
    const items = observations(group);
    const rules = readRules(dirs[side], group, key.slice(0, 2));
    const input = assessment(items, rules);
    return { key, side, items, input, prompt: hash(input), rules: hash(rules.join("\n")) };
  });
  writeFileSync(join(out, "plan.json"), JSON.stringify({ model, execute, plans: plans.map(({ input, ...rest }) => rest) }, null, 2));
  for (const { key, side, input, items } of plans) {
    const name = key + "-" + side;
    if (!execute) { console.log(name, Buffer.byteLength(input)); continue; }
    const { stats, code } = runIsolated(model, input, "assess");
    const result = { key, side, ...stats };
    if (!stats.error) {
      try { result.decisions = classify(items, code); }
      catch (error) { result.error = error.message; result.invalid = code; }
    }
    writeFileSync(join(out, name + ".json"), JSON.stringify(result, null, 2));
    const score = result.decisions?.filter(item => item.correct).length ?? 0;
    console.log(name, score, "/", items.length, stats.ms, result.error ?? "");
    if (score !== items.length) process.exitCode = 1;
    if (!stats.usage || stats.tools?.length) break;
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main(process.argv.slice(2));
