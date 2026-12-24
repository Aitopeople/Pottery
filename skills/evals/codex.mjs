import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { nextReply } from "./lib.mjs";

export const executable = process.platform === "win32" ? "codex.exe" : "codex";

// --ignore-user-config also ignores the user's disabled skills. Exclude user
// installations by file path, leaving identically named project skills alone.
export function userSkillFiles(roots = [
  join(process.env.CODEX_HOME || join(homedir(), ".codex"), "skills"),
  join(homedir(), ".agents", "skills"),
]) {
  const seen = new Set();
  const files = new Set();
  function visit(dir) {
    if (!existsSync(dir)) return;
    const path = realpathSync(dir);
    if (seen.has(path) || !statSync(path).isDirectory()) return;
    seen.add(path);
    const skill = join(path, "SKILL.md");
    if (existsSync(skill)) {
      files.add(realpathSync(skill));
      return;
    }
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const child = join(path, entry.name);
      // Follow a linked skill itself, never search an arbitrary linked tree.
      if (entry.isDirectory() || (entry.isSymbolicLink() && existsSync(join(child, "SKILL.md")))) visit(child);
    }
  }
  for (const root of roots) visit(root);
  return [...files].sort();
}

export function codexArgs(model, { session, reviewTools = false, judging = false, probe = false, userSkills = userSkillFiles() } = {}) {
  if (probe) judging = true;
  const instructions = probe === "assess"
    ? "Use only the provided synthetic observations and Pottery excerpts. Never call tools or read files. Return only the requested JSON. Evaluate each claim independently."
    : probe
    ? "Use only the provided synthetic task, API list and Pottery excerpts. Never call tools or read files. Respond with just the complete TSX source. Treat the task as the only authority for content and order."
    : judging
    ? "Use only the blinded run folders listed in the prompt. Inspect only the result artifacts. Do not look for configuration keys or task sources."
    : "Use only the project skills installed in .agents/skills for this task. The repository's master skills, evaluation harness, task specifications and other runs are outside the task. Use pnpm for package commands. Make product edits in the current project. Answer the user's request in Korean.";
  const args = ["exec", "--ignore-user-config", "--sandbox", judging ? "read-only" : "workspace-write", "--json",
    "--disable", "plugins", "--disable", "memories", reviewTools && !judging ? "--enable" : "--disable", "multi_agent",
    "-m", model, "-c", 'model_reasoning_effort="high"', "-c", 'web_search="disabled"', "-c", 'approval_policy="never"',
    "-c", "developer_instructions=" + JSON.stringify(instructions)];
  if (userSkills.length) {
    const rules = userSkills.map(path => `{path=${JSON.stringify(path)},enabled=false}`);
    args.push("-c", `skills.config=[${rules.join(",")}]`);
  }
  const windows = process.platform === "win32";
  if (windows) args.push("--enable", "prefer_mxc");
  const browsers = process.env.PLAYWRIGHT_BROWSERS_PATH ?? (windows && join(homedir(), "AppData", "Local", "ms-playwright"));
  if (browsers && !judging) args.push("-c", "shell_environment_policy.set.PLAYWRIGHT_BROWSERS_PATH=" + JSON.stringify(browsers));
  if (judging) args.push("--ephemeral", "--skip-git-repo-check");
  else if (session) args.push("resume", session);
  return [...args, "-"];
}

export function parseTurn({ status, stdout, stderr }, session) {
  const events = stdout.split(/\r?\n/).filter((s) => s.startsWith("{")).map((s) => JSON.parse(s));
  const finished = events.findLast((e) => e.type === "turn.completed");
  const items = events.filter((e) => e.type === "item.completed").map((e) => e.item);
  const result = items.findLast((i) => i.type === "agent_message")?.text;
  if (status !== 0 || !finished || !result || events.some((e) => e.type === "turn.failed")) {
    const detail = events.findLast((e) => e.type === "turn.failed" || e.type === "error");
    throw new Error("Codex turn failed: " + (detail?.error?.message || detail?.message || stderr.slice(-550) || "missing final reply"));
  }
  const id = events.find((e) => e.type === "thread.started")?.thread_id ?? session;
  if (session && id !== session) throw new Error("Codex resumed a different thread");
  const children = items.filter((i) => i.tool === "spawn_agent" && i.status === "completed").flatMap((i) => i.receiver_thread_ids ?? []);
  return { result, session_id: id, usage: finished.usage, children };
}

// exec's spawn events give thread IDs but do not prove a fresh context or completion.
// Look up only these runs' exact IDs. Keep counters and evidence, never transcript text.
export function threadProof(lines) {
  let origin, usage, model, finished = false, returnedReview = false, maxInput = 0;
  const spawns = [];
  for (const line of lines) {
    if (!line) continue;
    const { type, payload: p } = JSON.parse(line);
    if (type === "session_meta") origin = p.source?.subagent?.thread_spawn;
    if (type === "turn_context") model = p.model;
    if (type === "event_msg" && p.type === "token_count" && p.info) {
      usage = p.info.total_token_usage;
      maxInput = Math.max(maxInput, p.info.last_token_usage?.input_tokens ?? 0);
    }
    if (type === "event_msg" && p.type === "task_complete") finished = true;
    if (type === "response_item" && p.type === "function_call" && /spawn_agent$/.test(p.name)) {
      const args = JSON.parse(p.arguments);
      spawns.push({ name: args.task_name, fresh: args.fork_turns === "none" || args.fork_context === false });
    }
    if (type === "response_item" && p.role === "assistant" && p.phase === "final_answer") {
      returnedReview = p.content.some((c) => /review\.md/i.test(c.text ?? ""));
    }
  }
  return { origin, usage, model, maxInput, finished, returnedReview, spawns };
}

// Codex can store a session under its local calendar day. Keep the UTC lookup
// for existing logs and check both ends of a run that spans midnight.
export function sessionDays(start, end) {
  const days = new Set();
  for (const date of [start, end]) {
    days.add(date.toISOString().slice(0, 10));
    days.add(new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10));
  }
  return days;
}

function readProof(id, start) {
  if (!/^[a-f0-9-]{36}$/i.test(id)) return;
  const root = process.env.CODEX_HOME || join(homedir(), ".codex");
  for (const date of sessionDays(new Date(start), new Date())) {
    const dir = join(root, "sessions", ...date.split("-"));
    if (!existsSync(dir)) continue;
    const file = readdirSync(dir).find((f) => f.endsWith("-" + id + ".jsonl"));
    if (file) return threadProof(readFileSync(join(dir, file), "utf8").split(/\r?\n/));
  }
}

export function evidence(turns, inspect) {
  const id = turns[0].session_id;
  const ids = [...new Set(turns.flatMap((t) => t.children))];
  const parent = inspect(id);
  const children = ids.map(inspect);
  const proof = children.map((child) => {
    const name = child?.origin?.agent_path?.split("/").at(-1);
    const calls = parent?.spawns.filter((s) => s.name === name) ?? [];
    return { linked: child?.origin?.parent_thread_id === id, fresh: calls.length === 1 && calls[0].fresh,
      finished: !!child?.finished, returnedReview: !!child?.returnedReview };
  });
  // Usage is cumulative on resume. Never add an earlier turn of the same thread twice.
  const threads = [parent, ...children];
  const complete = parent?.spawns.length === ids.length && children.every((c) => c?.spawns.length === 0)
    && proof.every((c) => c.linked) && threads.every((t) => t?.finished && t.usage);
  const isReview = (p) => p.linked && p.fresh && p.finished && p.returnedReview;
  const reviewers = children.filter((_, i) => isReview(proof[i]));
  const sum = (group) => {
    if (!complete || !group.length) return undefined;
    const usage = {};
    for (const t of group) for (const [k, v] of Object.entries(t.usage)) usage[k] = (usage[k] ?? 0) + v;
    return usage;
  };
  return {
    children: proof, independentReview: reviewers.length > 0,
    usage: sum(threads), workerUsage: complete ? parent.usage : undefined, reviewerUsage: sum(reviewers),
    maxInput: complete ? Math.max(...threads.map((t) => t.maxInput)) : undefined,
    models: [...new Set(threads.map((t) => t?.model).filter(Boolean))],
  };
}

export async function codexTurn(run, model, cwd, input, options) {
  const response = await run(executable, codexArgs(model, options), { cwd, input });
  return parseTurn(response, options.session);
}

export async function codexAgent({ run, model, project, task, dryRun, stopState }) {
  const options = { reviewTools: task.runner.tools.includes("Agent") };
  if (dryRun) {
    const command = codexArgs(model, options).map(arg => arg.startsWith("skills.config=") ? "skills.config=<user skill paths omitted>" : arg);
    return { dry: true, command: [executable, ...command], cwd: project, runner: task.runner };
  }
  const start = Date.now();
  const first = await codexTurn(run, model, project, task.prompt, options);
  if (!first.session_id) throw new Error("Missing Codex session id");
  const turns = [first], stops = [];
  let sent = { answers: 0, choice: false };
  for (;;) {
    const stop = stopState(project);
    const reply = nextReply(task, sent, stop.changed);
    if (!reply) break;
    stops.push(stop);
    sent = reply.sent;
    turns.push(await codexTurn(run, model, project, reply.text, { ...options, session: first.session_id }));
  }
  const audit = evidence(turns, (id) => readProof(id, start));
  return { provider: "codex", model, reasoning_effort: "high", result: turns.at(-1).result,
    before: turns.slice(0, -1).map((t) => t.result), answered: stops.length > 0, answersSent: sent.answers, choiceSent: sent.choice,
    stops, end: stopState(project), runner: task.runner, session_id: first.session_id, audit,
    parentUsage: turns.at(-1).usage, duration_ms: Date.now() - start };
}
