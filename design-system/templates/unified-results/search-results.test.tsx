import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { SearchResultsPage } from "./page";

afterEach(() => window.history.replaceState(null, "", "/"));

it("keeps the search name when the hint is short and supports content without a separate label", () => {
  const view = render(<SearchResultsPage />);
  expect(screen.getByRole("searchbox", { name: "Search all types" }).getAttribute("placeholder")).toBe("Search");
  view.rerender(<SearchResultsPage content={{ title: "Archive", placeholder: "Search the archive", kinds: [], records: [] }} />);
  expect(screen.getByRole("searchbox", { name: "Search the archive" })).toBeTruthy();
});

it.each([false, true])("matches text entered before hydration with syncUrl=%s", async syncUrl => {
  history.replaceState({ page: 1 }, "", "/search?lang=ko&q=design&kind=doc#results");
  const page = <SearchResultsPage syncUrl={syncUrl} />;
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(page);
  const search = screen.getByRole<HTMLInputElement>("searchbox");
  await userEvent.setup().type(search, "photo");
  render(page, { container, hydrate: true });

  expect(search.value).toBe("photo");
  expect(document.activeElement).toBe(search);
  expect(screen.getByRole("status").textContent).toBe("1 result");
  expect(screen.getByText("Photo selection")).toBeTruthy();
  expect(location.search).toBe(syncUrl ? "?lang=ko&q=photo&kind=doc" : "?lang=ko&q=design&kind=doc");
  expect(location.hash).toBe("#results");
  expect(history.state).toEqual({ page: 1 });
});

it("reads the URL instead of sharing a previous private search when URL sync starts", async () => {
  history.replaceState(null, "", "/search?q=interview&kind=task");
  const view = render(<SearchResultsPage />);
  const search = screen.getByRole<HTMLInputElement>("searchbox");
  await userEvent.setup().type(search, "private notes");
  view.rerender(<SearchResultsPage syncUrl />);
  expect(location.search).toBe("?q=interview&kind=task");
  expect(search.value).toBe("interview");
  expect(screen.getByText("Share the interview draft")).toBeTruthy();
});

it("keeps search text for an empty type, clears it for an empty query result and restores focus", async () => {
  const user = userEvent.setup();
  render(<SearchResultsPage />);
  const search = screen.getByRole("searchbox");
    const reveal = vi.fn();
    Object.defineProperty(search, "scrollIntoView", { value: reveal });
  await user.type(search, "PHOTO selection");
  await user.click(screen.getByRole("button", { name: "Tasks 0" }));
  await user.click(screen.getByText("Show all types"));
  expect(document.activeElement).toBe(search);
    expect(reveal).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
  expect(screen.getByRole("status").textContent).toBe("1 result");
  await user.type(search, "zzz");
  await user.click(screen.getByText("Clear search"));
  expect(document.activeElement).toBe(search);
    expect(reveal).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("status").textContent).toBe("5 results");
  expect(window.location.search).toBe("");
});

it("preserves the host URL and restores the selection on history navigation", async () => {
  const user = userEvent.setup();
  window.history.replaceState({ x: 1 }, "", "/search?lang=en&q=design&kind=gone#here");
  render(<SearchResultsPage syncUrl />);
  await user.click(screen.getByRole("button", { name: "Documents 1" }));
  expect(location.search).toBe("?lang=en&q=design&kind=doc");
  expect(location.hash).toBe("#here");
  expect(history.state).toEqual({ x: 1 });
  window.history.replaceState(null, "", "/search?q=interview&kind=task");
  fireEvent.popState(window);
  expect(screen.getByText("Share the interview draft")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Tasks 1" }).getAttribute("aria-pressed")).toBe("true");
});

it("returns keyboard focus to a preview and delegates navigation when supplied", async () => {
  const user = userEvent.setup();
  const open = vi.fn();
  const view = render(<SearchResultsPage />);
  const trigger = screen.getByRole("button", { name: /Exhibition guide.*Open/ });
  trigger.focus();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("dialog")).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(trigger));
  view.rerender(<SearchResultsPage onOpen={open} />);
  await user.click(screen.getByRole("button", { name: /Exhibition guide.*Open/ }));
  expect(open).toHaveBeenCalledWith(expect.objectContaining({ kind: "doc", id: "2" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("writes the page in the page's language, with no preview", () => {
  document.documentElement.lang = "ko";
  try {
    const { container } = render(<SearchResultsPage />);
    expect(screen.getByRole("status").textContent).toBe("검색 결과 5건");
    expect(screen.getByRole("searchbox", { name: "전체 검색" })).toBeTruthy();
    expect(screen.getByText("전시 안내서")).toBeTruthy();
    const words = Array.from(container.querySelectorAll("*"), (node) => [node.getAttribute("aria-label"), node.getAttribute("placeholder")]).flat();
    expect([container.textContent, ...words].join(" ").match(/[A-Za-z]{3,}/g)).toBeNull();
  } finally {
    document.documentElement.lang = "";
  }
});
