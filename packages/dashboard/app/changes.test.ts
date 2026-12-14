// @vitest-environment jsdom
/**
 * The change list is fetched once per moment it can have changed: opening the dashboard on the changes
 * screen, a write, a revert and coming back to the window each cost one /api/changes request, however
 * many parts of the page show the list (the rail badge and the changes screen both do).
 */
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChangeEntry, DashboardState } from "./api.ts";

const entry: ChangeEntry = {
  id: "c1",
  at: "2026-01-01T00:00:00.000Z",
  kind: "tokens",
  title: "Changed color.primary",
  details: [],
  files: [],
  revertable: true,
};

const calls = { changes: 0 };
vi.mock("./api.ts", async (importOriginal) => {
  const real = await importOriginal<typeof import("./api.ts")>();
  const state = {
    catalog: [],
    usage: {},
    project: { root: "/p", name: "p" },
    system: { dir: "/p/design-system" },
    previewUrl: "http://127.0.0.1:4999/__pottery/preview",
    tokens: { semantic: [], primitives: [], contrast: [] },
    seeds: {},
    overrides: {},
    stories: [],
    components: [],
  } as unknown as DashboardState;
  // Writes announce themselves the way the real client does, after the server answered.
  const write = <T>(result: T) => Promise.resolve().then(() => {
    window.dispatchEvent(new Event(real.CHANGED_EVENT));
    return result;
  });
  return {
    ...real,
    api: {
      ...real.api,
      state: async () => state,
      changes: async () => {
        calls.changes++;
        return { entries: [entry], working: { available: true, files: [] } };
      },
      beforeCss: async () => ({ css: "" }),
      revertChange: (id: string) => write({ id }),
    },
  };
});

const { App } = await import("./App.tsx");
const { LocaleProvider } = await import("./i18n.tsx");
const { resetChanges } = await import("./changes.ts");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const settle = () => act(async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
});

beforeEach(() => {
  calls.changes = 0;
  resetChanges();
  localStorage.setItem("pottery.locale", "en");
  location.hash = "#changes";
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("/api/changes requests", () => {
  it("costs one request per moment the list can have changed", async () => {
    act(() => root.render(createElement(LocaleProvider, null, createElement(App))));
    await settle();
    // Wait for the lazy route itself. A few event loop turns don't guarantee the chunk has loaded.
    await act(async () => { await import("./screens/Changes.tsx"); });
    const revertButton = () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Revert");
    expect(revertButton()).toBeTruthy();
    const counts = [calls.changes];

    // A write anywhere in the dashboard (an Apply, a props save, a Drift fix).
    calls.changes = 0;
    act(() => void window.dispatchEvent(new Event("pottery:changed")));
    await settle();
    counts.push(calls.changes);

    // Revert from the changes screen.
    calls.changes = 0;
    const revert = revertButton()!;
    expect(revert).toBeTruthy();
    act(() => revert.click());
    await settle();
    counts.push(calls.changes);

    // Back from the editor.
    calls.changes = 0;
    act(() => void window.dispatchEvent(new Event("focus")));
    await settle();
    counts.push(calls.changes);
    // Opening, a write, a revert, a focus.
    expect(counts).toEqual([1, 1, 1, 1]);
  });

  it("shares one request between callers that ask at the same time", async () => {
    const { refreshChanges } = await import("./changes.ts");
    await Promise.all([refreshChanges(), refreshChanges(), refreshChanges()]);
    expect(calls.changes).toBe(1);
  });
});
