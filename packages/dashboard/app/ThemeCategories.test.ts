// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { DashboardState } from "./api.ts";
import { messages } from "./i18n.tsx";
import { ThemeScreen } from "./screens/Theme.tsx";

vi.mock("./PreviewFrame.tsx", () => ({ PreviewFrame: () => null }));

const m = messages().theme;
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  history.replaceState(null, "", "#theme/advanced/color");
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  const state = { seeds: {}, catalog: [], tokens: { semantic: [] }, stories: [] } as unknown as DashboardState;
  act(() => root.render(createElement(ThemeScreen, { state, onDraft: vi.fn(), onApplied: vi.fn(), onConflict: vi.fn() })));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("exposes the advanced filters as one named group of focusable toggle buttons inside the Advanced panel", () => {
  const panel = host.querySelector('[role="tabpanel"][aria-labelledby="theme-tab-advanced"]')!;
  const filters = panel.querySelector(`[aria-label="${m.tokenCategories}"]`)!;
  expect(filters.getAttribute("role")).toBe("group");
  const buttons = [...filters.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")];
  expect(buttons.map(button => button.textContent)).toEqual(Object.values(m.namespaces));
  expect(buttons.every(button => button.tabIndex === 0)).toBe(true);
  buttons[1].focus();
  expect(filters.querySelector('[aria-pressed="true"]')).toBe(buttons[0]);
  act(() => buttons[1].click());
  expect(document.activeElement).toBe(buttons[1]);
  expect([...filters.querySelectorAll('[aria-pressed="true"]')]).toEqual([buttons[1]]);
});

async function traverse(direction: "back" | "forward") {
  await act(async () => {
    const changed = new Promise<void>(resolve => window.addEventListener("hashchange", () => resolve(), { once: true }));
    history[direction]();
    await changed;
  });
}

it("restores focus after history replaces the entire panel", async () => {
  act(() => host.querySelector<HTMLButtonElement>('.nav-chips [value="motion"]')!.click());
  const components = host.querySelector<HTMLButtonElement>("#theme-tab-components")!;
  act(() => components.click());
  host.querySelector<HTMLElement>("#theme-panel")!.focus();
  await traverse("back");
  expect(document.activeElement).toBe(host.querySelector('.nav-chips [value="color"]'));
  await traverse("forward");
  expect(document.activeElement).toBe(components);
});

it("restores selection on Back and Forward, returning focus only when it was in the panel", async () => {
  const length = history.length;
  const buttons = host.querySelectorAll<HTMLButtonElement>('[role="tabpanel"] button[aria-pressed]');
  const motion = [...buttons].find(button => button.textContent === m.namespaces.motion)!;
  act(() => motion.click());
  expect(location.hash).toBe("#theme/advanced/motion");
  act(() => motion.click());
  expect(history.length).toBe(length + 1);
  host.querySelector<HTMLButtonElement>(".motion-note button")!.focus();
  await traverse("back");
  expect(location.hash).toBe("#theme/advanced/color");
  expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
  expect(motion.getAttribute("aria-pressed")).toBe("false");
  expect(document.activeElement).toBe(buttons[0]);

  const tab = host.querySelector<HTMLButtonElement>("#theme-tab-advanced")!;
  tab.focus();
  await traverse("forward");
  expect(motion.getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(tab);
});
