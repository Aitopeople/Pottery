/**
 * The dashboard server end to end, against the test consumer: session token, Host checks,
 * routing, error responses and per-request language. Read-only routes only, so the example is never
 * written. Starts the real preview server too (Vite), hence the longer timeout.
 */
import { statSync, utimesSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startDashboard, type DashboardServer } from "./index.js";
import { PREVIEW_PATH } from "./preview.js";

const root = resolve(import.meta.dirname, "../../../tests/consumer");
// Away from the default 4100/4101 so a running `pottery dev` does not collide with the test.
const port = 4310 + Math.floor(Math.random() * 200) * 2;
let server: DashboardServer;
let token = "";

const api = (path: string, init: RequestInit & { lang?: string } = {}) =>
  fetch(`${server.url}${path}`, {
    ...init,
    headers: { "x-pottery-token": token, ...(init.lang ? { "x-pottery-lang": init.lang } : {}), ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
  });

beforeAll(async () => {
  server = await startDashboard({ root, port });
  const html = await (await fetch(server.url)).text();
  token = /name="pottery-token" content="([^"]+)"/.exec(html)?.[1] ?? "";
}, 60_000);

afterAll(async () => {
  await server?.close();
});

// Every test here waits on the real servers, whose answers slow down with the machine: 0.2 s alone, 1 s with a
// second full run beside it, and past the default 5 s when several sessions ran their suites at once.
describe("dashboard server", { timeout: 30_000 }, () => {
  it("serves the app with a session token, and refuses API calls without it", async () => {
    expect(token).toMatch(/^[\w-]{20,}$/);
    expect((await fetch(`${server.url}/api/state`)).status).toBe(401);
    expect((await api("/api/state")).status).toBe(200);
  });

  it("answers state and Drift from the same analysis", async () => {
    const state = (await (await api("/api/state")).json()) as { stories: unknown[]; catalog: unknown[]; usage: Record<string, number> };
    expect(state.stories.length).toBeGreaterThan(50);
    expect(state.catalog.length).toBeGreaterThan(50);
    const drift = (await (await api("/api/drift")).json()) as { files: { file: string; tokens: string[] }[] };
    const counts: Record<string, number> = {};
    for (const f of drift.files) for (const t of f.tokens) counts[t] = (counts[t] ?? 0) + 1;
    expect(state.usage).toEqual(counts);
  });

  it("returns errors as JSON instead of failing the process", async () => {
    expect((await api("/api/nope")).status).toBe(404);
    const bad = await api("/api/source/inspect", { method: "POST", body: "{not json" });
    expect(bad.status).toBe(400);
    expect(await bad.json()).toHaveProperty("error");
    // A header the length of the token but not ASCII used to throw and take the server down.
    const sneaky = await fetch(`${server.url}/api/state`, { headers: { "x-pottery-token": "é".repeat(token.length) } });
    expect(sneaky.status).toBe(401);
    expect((await api("/api/state")).status).toBe(200);
  });

  it("rejects decisions for automatic checks and out-of-date review inputs", async () => {
    for (const id of ["card.frame.auto", "card.frame.review"]) {
      const result = await api("/api/verification/review", {
        method: "POST", body: JSON.stringify({ id, outcome: "confirmed", note: "Readability", environment: "Chromium", revision: "invalid" }),
      });
      expect(result.status).toBe(409);
    }
  });

  it("answers in the language each request asks for", async () => {
    const ask = async (lang: string) => {
      const r = await api("/api/source/inspect", { method: "POST", body: "{}", lang });
      return ((await r.json()) as { error: string }).error;
    };
    expect(await ask("en")).toMatch(/no source location/i);
    expect(await ask("ko")).toMatch(/소스 위치가 없다/);
  });

  it("serves design-system content in the request language, English by default", async () => {
    type State = { catalog: { name: string; description: string; spec?: string }[]; tokens: { semantic: { path: string; description?: string }[] } };
    const read = async (lang: string) => (await (await api("/api/state", { lang })).json()) as State;
    const [en, ko] = [await read("en"), await read("ko")];
    const button = (s: State) => s.catalog.find((c) => c.name === "button")!;
    const body = (s: State) => s.tokens.semantic.find((t) => t.path === "color.fg.default")!;
    expect(button(en).description).not.toMatch(/[가-힣]/);
    expect(button(ko).description).toMatch(/[가-힣]/);
    expect(button(en).spec).toContain("## Caller decisions");
    expect(button(en).spec).toEqual(button(ko).spec);
    expect(button(ko)).toMatchObject({ specLocale: "en", previews: expect.arrayContaining(["src/components/ui/button.stories.tsx"]),
      contract: { capabilities: expect.any(Array), verificationCases: expect.any(Array), examples: expect.any(Array) } });
    for (const name of ["marquee", "aurora"]) {
      expect(ko.catalog.find(item => item.name === name)).toMatchObject({ specLocale: "ko", spec: expect.any(String) });
    }
    expect(body(en).description).toBe("Body text");
    expect(body(ko).description).toBe("본문 텍스트");
  });

  it("gives the preview page the dashboard language before stories load, English by default", async () => {
    const page = async (query: string) => (await fetch(`${server.previewUrl}${PREVIEW_PATH}${query}`)).text();
    const [ko, en, other] = [await page("?lang=ko"), await page(""), await page('?lang="><script>')];
    expect(ko).toContain('<html lang="ko">');
    expect(ko).toContain('window.__POTTERY_LOCALE__ = "ko";');
    expect(en).toContain('<html lang="en">');
    expect(en).toContain('window.__POTTERY_LOCALE__ = "en";');
    expect(other).toContain('window.__POTTERY_LOCALE__ = "en";');
    // As in a product: the page says Korean and nothing sets the preview's language.
    const product = await page("?lang=page");
    expect(product).toContain('<html lang="ko">');
    expect(product).not.toMatch(/window\.__POTTERY_LOCALE__ = "\w+";<|window\.__POTTERY_LOCALE__ = "\w+";\s*window\.__POTTERY_ROOTS__/);
  });

  it("serves project modules but not linked files outside the allow-list, even by module URL", async () => {
    const get = async (path: string) => (await fetch(`${server.previewUrl}${path}`, { headers: { "sec-fetch-dest": "script" } })).status;
    expect(await get("/src/main.tsx")).toBe(200);
    // node_modules/@ptry/core links to packages/core, outside the project and the design system.
    // fs.strict "extended" refuses it; plain strict mode transformed and served it.
    expect(await get("/node_modules/@ptry/core/package.json?import")).toBe(403);
  });

  it("restarts the preview on its own port when the config file changes", async () => {
    const file = join(root, "pottery.config.ts");
    const { atime, mtime } = statSync(file);
    const logs: string[] = [];
    const log = vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => void logs.push(args.join(" ")));
    const restarted = () => logs.filter((l) => /pottery.config.ts/.test(l));
    const before = server.previewUrl;
    try {
      // Touch, not edit: the stamp changes and the example stays as committed.
      const now = new Date();
      utimesSync(file, now, new Date(now.getTime() + 2000));
      await vi.waitFor(() => expect(restarted()).toHaveLength(1), { timeout: 30_000, interval: 50 });
      expect(restarted()[0]).toMatch(/restarted the preview server|미리보기 서버를 다시 시작했다/);
      expect(server.previewUrl).toBe(before);
      const page = await fetch(`${server.previewUrl}${PREVIEW_PATH}`);
      expect(page.status).toBe(200);
      expect((await api("/api/state")).status).toBe(200);
    } finally {
      utimesSync(file, atime, mtime);
      // Putting the time back is a change too; let that restart finish before the server closes.
      await vi.waitFor(() => expect(restarted()).toHaveLength(2), { timeout: 30_000, interval: 50 }).catch(() => undefined);
      log.mockRestore();
    }
  }, 70_000);
});
