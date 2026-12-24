import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agentEnv, converse, judgeFolder, stopLeftovers } from "./agent.mjs";

const task = { prompt: "만들어 줘.", answers: ["네, 만들어 주세요."], ordered: false, choice: "추천하신 걸로요." };
const variants = ["src/variants/t/a.tsx"];
const page = ["src/pages/launch.tsx"];

/** A run whose turns end with the given files changed; each turn costs a dollar, and a resumed session reports its total. */
async function talk(files, { budget = 10, turn = {}, of = task } = {}) {
  const inputs = [];
  const caps = [];
  const agent = await converse({
    task: of,
    budget,
    send: async (input, session, left) => {
      caps.push(left);
      inputs.push([input, session]);
      return { session_id: "s", result: `turn ${inputs.length}`, total_cost_usd: inputs.length, num_turns: 2, duration_ms: 10, subagent_stats: { spawned: 1, completed: 1 }, ...(typeof turn === "function" ? turn(inputs.length) : turn) };
    },
    stop: () => ({ changed: files[inputs.length - 1], variantStories: 0, waiting: [] }),
  });
  return { agent, inputs, caps };
}

describe("converse", () => {
  it("takes a run that stops at variants on to the page, in the same session and within one budget", async () => {
    const { agent, inputs } = await talk([[], variants, page]);
    expect(inputs).toEqual([
      ["만들어 줘.", undefined],
      ["네, 만들어 주세요.", "s"],
      ["추천하신 걸로요.", "s"],
    ]);
    expect(agent).toMatchObject({ result: "turn 3", before: ["turn 1", "turn 2"], answered: true, answersSent: 1, choiceSent: true, capped: false, total_cost_usd: 3, num_turns: 6, duration_ms: 30, subagents: { spawned: 3, completed: 3 } });
    expect(agent.stops.map((s) => s.changed)).toEqual([[], variants]);
  });

  it("says nothing to a run that built the page", async () => {
    const { agent, inputs } = await talk([page]);
    expect(inputs).toHaveLength(1);
    expect(agent).toMatchObject({ answered: false, answersSent: 0, choiceSent: false, before: [], stops: [] });
  });

  it("stops replying when the budget is spent, and keeps a run that reached its cap", async () => {
    const spent = await talk([[], variants], { budget: 2 });
    // The choice was due and could not be sent: not a run that finished.
    expect(spent.inputs).toHaveLength(2);
    expect(spent.agent).toMatchObject({ capped: true, total_cost_usd: 2, result: "turn 2" });
    // Three turns of a dollar fit in three dollars, however the totals add up.
    expect((await talk([[], variants, page], { budget: 3 })).agent).toMatchObject({ capped: false, choiceSent: true });
    const { agent } = await talk([variants], { turn: { is_error: true, subtype: "error_max_budget_usd", result: undefined } });
    expect(agent).toMatchObject({ is_error: false, capped: true });
    expect(agent.result).toMatch(/budget/);
  });

  it("caps every turn at what the turns before it left", async () => {
    expect((await talk([[], variants, page], { budget: 8 })).caps).toEqual([8, 7, 6]);
  });

  it("leaves any other failure a failure", async () => {
    const { agent, inputs } = await talk([[], []], { turn: (n) => (n === 2 ? { is_error: true, subtype: "error_during_execution" } : {}) });
    expect(inputs).toHaveLength(2);
    expect(agent).toMatchObject({ is_error: true, capped: false });
  });
});

describe("agentEnv", () => {
  it("drops the session it was started from and keeps the provider, the login and the rest", () => {
    const env = agentEnv("/c", { PATH: "p", ANTHROPIC_API_KEY: "k", CLAUDECODE: "1", CLAUDE_EFFORT: "high", CLAUDE_CODE_USER_EMAIL: "a@b.c", CLAUDE_CODE_USE_BEDROCK: "1", CLAUDE_CODE_OAUTH_TOKEN: "t", CLAUDE_CONFIG_DIR: "/mine" });
    expect(env).toEqual({ PATH: "p", ANTHROPIC_API_KEY: "k", CLAUDE_CODE_USE_BEDROCK: "1", CLAUDE_CODE_OAUTH_TOKEN: "t", CLAUDE_CONFIG_DIR: "/c" });
  });
});

describe("stopLeftovers", () => {
  it("stops a server started from the run's folder and nothing else", async () => {
    const [mine, other] = ["run", "other"].map((name) => mkdtempSync(join(tmpdir(), `left-${name}-`)));
    const start = (dir) => {
      writeFileSync(join(dir, "serve.mjs"), "setInterval(() => {}, 1000); console.log('up');");
      const child = spawn(process.execPath, [join(dir, "serve.mjs")], { stdio: ["ignore", "pipe", "ignore"] });
      return { child, up: new Promise((r) => child.stdout.once("data", r)), gone: new Promise((r) => child.once("exit", r)) };
    };
    const servers = [start(mine), start(other)];
    try {
      await Promise.all(servers.map((s) => s.up));
      expect(await stopLeftovers(mine)).toBe(1);
      await servers[0].gone;
      expect(servers[1].child.exitCode ?? servers[1].child.signalCode).toBeNull();
      expect(await stopLeftovers(mine)).toBe(0);
    } finally {
      for (const s of servers) s.child.kill();
      await Promise.all(servers.map((s) => s.gone));
      for (const dir of [mine, other]) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  }, 60_000);
});

describe("judgeFolder", () => {
  it("copies what the judge reads, and nothing that says which side a run is on", () => {
    const out = mkdtempSync(join(tmpdir(), "runs-"));
    let dir;
    try {
      const run = join(out, "run-abcd");
      for (const sub of ["work/launch", "screens/page"]) mkdirSync(join(run, sub), { recursive: true });
      const files = { "final.md": "끝", "agent.json": '{"total_cost_usd":3}', "diff.patch": "diff --git a/.pottery/work/x/critique.md b/.pottery/work/x/critique.md\n+- Verdict: refine\ndiff --git a/src/a.ts b/src/a.ts\n+ pottery-direction\n", "metrics.json": '{"project":"C:/scratch/run-abcd","drift":{"errors":1},"lines":3}', "work/launch/brief.md": "pottery-direction D1", "work/launch/design.md": "x", "work/launch/critique.md": "- Verdict: refine", "screens/page/baseline.png": "png" };
      for (const [name, text] of Object.entries(files)) writeFileSync(join(run, name), text);
      writeFileSync(join(out, "key.json"), "{}");
      dir = judgeFolder({ out, labels: ["run-abcd"], skills: ["pottery-direction"], drift: false });
      expect(readdirSync(dir)).toEqual(["run-abcd"]);
      expect(readdirSync(join(dir, "run-abcd")).sort()).toEqual(["diff.patch", "final.md", "metrics.json", "screens", "work"]);
      expect(JSON.parse(readFileSync(join(dir, "run-abcd", "metrics.json"), "utf8"))).toEqual({ lines: 3 });
      expect(readFileSync(join(dir, "run-abcd", "work/launch/brief.md"), "utf8")).not.toMatch(/pottery|direction/);
      expect(readdirSync(join(dir, "run-abcd", "work/launch"))).toEqual(["brief.md"]);
      expect(readFileSync(join(dir, "run-abcd", "diff.patch"), "utf8")).toBe("diff --git a/src/a.ts b/src/a.ts\n+ [skill]\n");
      expect(existsSync(join(dir, "run-abcd", "screens/page/baseline.png"))).toBe(true);
      // The run's own record keeps its words.
      expect(readFileSync(join(run, "work/launch/brief.md"), "utf8")).toBe("pottery-direction D1");
    } finally {
      for (const folder of [out, dir]) if (folder) rmSync(folder, { recursive: true, force: true });
    }
  });
});
