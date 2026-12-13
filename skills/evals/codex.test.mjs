import { expect, it } from "vitest";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { codexArgs, evidence, parseTurn, sessionDays, threadProof, userSkillFiles } from "./codex.mjs";
import { redact, runNumbers } from "./lib.mjs";

it("finds local session dates on both sides of midnight while retaining UTC dates", () => {
  const local = (iso, offset) => Object.assign(new Date(iso), { getTimezoneOffset: () => offset });
  const seoul = sessionDays(local("2026-12-12T14:59Z", -540), local("2026-12-12T15:01Z", -540));
  expect([...seoul]).toEqual(["2026-12-12", "2026-12-13"]);
  const west = local("2027-01-01T01:00Z", 480);
  expect([...sessionDays(west, west)]).toEqual(["2027-01-01", "2026-12-31"]);
});

it("excludes personal skills by path on every Codex turn without disabling project copies", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "pottery-skills-")));
  try {
    const personal = join(dir, "user skills");
    const file = (root, name) => {
      mkdirSync(join(root, name), { recursive: true });
      const path = join(root, name, "SKILL.md");
      writeFileSync(path, "# Demo");
      return path;
    };
    const duplicate = file(personal, "pottery");
    const nested = file(personal, "group/layout");
    file(personal, ".system/platform");
    file(join(dir, "project"), "pottery");
    symlinkSync(join(dir, "project"), join(personal, "unrelated"), "junction");
    symlinkSync(join(personal, "pottery"), join(personal, "linked"), "junction");
    const userSkills = userSkillFiles([personal, personal, join(dir, "missing")]);
    expect(userSkills).toEqual([nested, duplicate]);
    for (const turn of [{}, { session: "resume-id" }, { judging: true }]) {
      const args = codexArgs("m", { ...turn, userSkills });
      expect(args).toContain(`skills.config=[{path=${JSON.stringify(nested)},enabled=false},{path=${JSON.stringify(duplicate)},enabled=false}]`);
    }
    expect(codexArgs("m", { userSkills: [] }).some(arg => arg.startsWith("skills.config="))).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("isolates the judge and resumes only the worker", () => {
  const judge = codexArgs("m", { judging: true, reviewTools: true, session: "other", userSkills: [] });
  expect(judge).toEqual(expect.arrayContaining(["--ephemeral", "read-only", "--ignore-user-config"]));
  expect(judge[judge.indexOf("multi_agent") - 1]).toBe("--disable");
  expect(judge).not.toContain("resume");
  const worker = codexArgs("m", { session: "x", reviewTools: true, userSkills: [] });
  expect(worker.slice(-3)).toEqual(["resume", "x", "-"]);
  expect(worker[worker.indexOf("multi_agent") - 1]).toBe("--enable");
  expect(redact(".agents/skills/pottery-flow/SKILL.md")).toBe(redact(".claude/skills/pottery-flow/SKILL.md"));
});

it("keeps the last message and rejects interrupted or unrelated turns", () => {
  const events = [{ type: "thread.started", thread_id: "x" },
    ...["중간", "완료"].map((text) => ({ type: "item.completed", item: { type: "agent_message", text } })),
    { type: "turn.completed", usage: { input_tokens: 21 } }];
  const parse = (id) => parseTurn({ status: 0, stdout: events.map((e) => JSON.stringify(e)).join("\n"), stderr: "" }, id);
  expect(parse("x").result).toBe("완료");
  expect(() => parse("other")).toThrow();
  events.push({ type: "turn.failed", error: { message: "limit" } });
  expect(() => parse("x")).toThrow("limit");
});

it("counts the last cumulative usage once and requires independent review evidence", () => {
  const log = (events) => threadProof(events.map(([type, payload]) => JSON.stringify({ type, payload })));
  const count = (n) => ["event_msg", { type: "token_count", info: { total_token_usage: { input_tokens: n } } }];
  const done = ["event_msg", { type: "task_complete" }];
  const parent = log([count(2), ["response_item", { type: "function_call", name: "spawn_agent",
    arguments: JSON.stringify({ task_name: "review", fork_turns: "none" }) }], count(10), done]);
  const child = log([["session_meta", { source: { subagent: { thread_spawn: { agent_path: "/root/review", parent_thread_id: "p" } } } }],
    ["response_item", { phase: "final_answer", role: "assistant", content: [{ text: "work/review.md" }] }], count(3), done]);
  const turns = [{ session_id: "p", children: ["c", "c"] }, { session_id: "p", children: [] }];
  const inspect = (id) => id === "p" ? parent : child;
  const audit = evidence(turns, inspect);
  expect(audit.usage.input_tokens).toBe(13);
  expect(audit.workerUsage.input_tokens).toBe(10);
  expect(audit.reviewerUsage.input_tokens).toBe(3);
  const agent = { audit, runner: { tools: ["Agent"] } };
  expect(runNumbers({}, agent).reviewFresh).toBe(0);
  expect(runNumbers({ notes: [{ files: ["review.md"] }] }, agent).reviewFresh).toBe(1);
  parent.spawns[0].fresh = false;
  expect(evidence(turns, inspect).independentReview).toBe(false);
  expect(evidence(turns, inspect).reviewerUsage).toBeUndefined();
  expect(evidence(turns, inspect).usage.input_tokens).toBe(13);
  expect(evidence(turns, () => undefined).usage).toBeUndefined();
});

it("attributes only fresh reviewers and withholds the breakdown for incomplete runs", () => {
  const parent = { finished: true, usage: { input_tokens: 40, cached_input_tokens: 20 },
    spawns: ["first", "helper", "second"].map(name => ({ name, fresh: true })) };
  const worker = (name) => name === "p" ? parent : {
    origin: { parent_thread_id: "p", agent_path: "/root/" + name },
    finished: true, returnedReview: name !== "helper", spawns: [],
    usage: { input_tokens: 10, cached_input_tokens: 6 },
  };
  const turns = [{ session_id: "p", children: ["first", "helper", "second", "first"] }];
  const audit = evidence(turns, worker);
  expect(audit.usage).toEqual({ input_tokens: 70, cached_input_tokens: 38 });
  expect(audit.reviewerUsage).toEqual({ input_tokens: 20, cached_input_tokens: 12 });
  const partial = evidence(turns, name => name === "helper" ? undefined : worker(name));
  expect(partial.workerUsage).toBeUndefined();
  expect(partial.reviewerUsage).toBeUndefined();
});
