// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  localStorage.clear();
});

const at = "2026-12-23T05:06:07.000Z";
it.each([["ko", "ko-KR"], ["en", "en-US"]])("writes the last operation's time in the dashboard's language (%s)", async (locale, tag) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.setItem("pottery.locale", locale);
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({
    recovery: { id: "x", at, state: "completed", scope: "component", bytes: 1024, files: [], conflicts: [] },
  }), { headers: { "content-type": "application/json" } }));
  const { Installation } = await import("./screens/Installation.tsx");
  const box = document.createElement("div");
  const root = createRoot(box);
  await act(async () => root.render(createElement(Installation, { components: [], snapshot: 0 })));
  expect(box.textContent).toContain(new Date(at).toLocaleString(tag));
  act(() => root.unmount());
});
