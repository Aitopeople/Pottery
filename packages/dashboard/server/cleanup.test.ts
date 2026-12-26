import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import type { ComponentReport } from "@ptry/core";
import { startDashboard } from "./index.js";

it("previews without writes, rejects stale cleanup, and restores archives and redirects", { timeout: 45_000 }, async () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-review-"));
  const write = (file: string, text: string) => writeFileSync(join(root, file), text);
  const read = (file: string) => readFileSync(join(root, file), "utf8");
  mkdirSync(join(root, "src/components"), { recursive: true });
  write("package.json", '{"name":"cleanup-test","private":true,"type":"module"}');
  write("pottery.config.ts", "export default " + JSON.stringify({ system: { source: resolve(import.meta.dirname, "../../../design-system") } }));
  const card = "src/components/Card.tsx";
  const code = "export function Card() { return <div>Item</div> }";
  write(card, code);
  const server = await startDashboard({ root, port: 5050 + Math.floor(Math.random() * 200) * 2 });
  try {
    const html = await (await fetch(server.url)).text();
    const token = /name="pottery-token" content="([^"]+)"/.exec(html)![1];
    const api = (path: string, id?: string) => fetch(server.url + "/api/" + path, {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" },
      ...(id ? { method: "POST", body: JSON.stringify({ id }) } : {}),
    });
    const scan = async () => (await (await api("components/review")).json() as ComponentReport).parts.find(p => p.file === card)!;
    const undo = async () => {
      const changes = await (await api("changes")).json() as { entries: { id: string }[] };
      return (await api("changes/revert", changes.entries[0].id)).status;
    };
    const id = (await scan()).archive!;
    expect(id).toBeTruthy();
    const preview = await (await api("components/preview", id)).json() as { archive: string };
    expect(read(card)).toBe(code);
    expect(existsSync(join(root, preview.archive))).toBe(false);
    write("tsconfig.json", JSON.stringify({ compilerOptions: { paths: { "@ui/*": ["./src/components/*"] } } }));
    write("src/main.ts", 'import "@ui/Card"');
    expect((await scan()).orphan).toBe(false);
    expect((await api("components/apply", id)).status).toBe(409);
    expect((await api("components/apply", "../package.json")).status).toBe(409);
    write("src/main.ts", "");
    expect((await api("components/apply", id)).status).toBe(200);
    expect(existsSync(join(root, card))).toBe(false);
    expect(read(preview.archive)).toBe(code);
    write(card, "new work");
    expect(await undo()).toBe(409);
    expect(read(card)).toBe("new work");
    rmSync(join(root, card));
    expect(await undo()).toBe(200);
    expect(existsSync(join(root, preview.archive))).toBe(false);
    expect(read(card)).toBe(code);
    write("src/components/Tile.tsx", code.replace("Card", "Tile"));
    const merge = (await scan()).merge[0];
    expect((await api("components/apply", merge.id)).status).toBe(200);
    expect(read(card)).toBe('export { Tile as Card } from "./Tile";\n');
    expect(await undo()).toBe(200);
    expect(read(card)).toBe(code);
  } finally {
    await server.close();
    rmSync(root, { recursive: true, force: true });
  }
});
