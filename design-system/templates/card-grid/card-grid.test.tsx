import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { content } from "./content";
import { CardGridPage } from "./page";
import { favoriteLabel, openLabel } from "./parts/GalleryCard";

const [orbit, moss] = content.items;

it("intersects category, search and favorites, then resets all three", async () => {
  const user = userEvent.setup();
  render(<CardGridPage />);
  const search = screen.getByRole("searchbox");
  expect(screen.getByRole("combobox").textContent).toBe("All categories");
  await user.click(screen.getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: moss.category }));
  expect(screen.getByRole("status").textContent).toBe("2 projects");
  await user.click(screen.getByRole("button", { name: "Favorites only" }));
  expect(screen.getByRole("status").textContent).toBe("1 project");
  await user.type(search, "paper");
  expect(screen.getByRole("status").textContent).toBe("0 projects");
  await user.click(screen.getByRole("button", { name: "Show all items" }));
  expect(screen.getByRole("status").textContent).toBe("6 projects");
  expect(document.activeElement).toBe(search);
});

it("keeps the search and returns keyboard focus after viewing details", async () => {
  const user = userEvent.setup();
  render(<CardGridPage />);
  await user.type(screen.getByRole("searchbox"), "ORBIT");
  const trigger = screen.getByRole("button", { name: openLabel(orbit.title) });
  trigger.focus();
  await user.keyboard("{Enter}");
  const dialog = await screen.findByRole("dialog", { name: orbit.title });
  expect(within(dialog).getByText(orbit.description)).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(trigger));
  expect(screen.getByRole("status").textContent).toBe("1 project");
});

it("reports changes and focuses search when a favorite disappears", async () => {
  const user = userEvent.setup();
  const onFavoriteChange = vi.fn();
  render(<CardGridPage onFavoriteChange={onFavoriteChange} />);
  await user.click(screen.getByRole("button", { name: "Favorites only" }));
  await user.click(screen.getByRole("button", { name: favoriteLabel(moss.title) }));
  expect(onFavoriteChange).toHaveBeenCalledWith(moss, false);
  expect(screen.queryByText(moss.title)).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("searchbox"));
});

it("recovers when an image is replaced and supports host-provided artwork and actions", async () => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  const gallery = (src: string) => <CardGridPage onOpen={onOpen} content={{ ...content, items: [
    { ...orbit, image: { src, alt: "Sign" } }, { ...moss, cover: <span>Custom cover</span> },
  ] }} />;
  const view = render(gallery("/missing.png"));
  fireEvent.error(screen.getByAltText("Sign"));
  expect(screen.getByText("No preview")).toBeTruthy();
  view.rerender(gallery("/new.png"));
  expect(screen.getByAltText("Sign")).toBeTruthy();
  expect(screen.getByText("Custom cover")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: openLabel(moss.title) }));
  expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: moss.id }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("tracks the nearest scheme and falls back without changing the image description", async () => {
  const gallery = (mode: "light" | "dark") => (
    <div data-color-scheme="dark">
      <div data-color-scheme={mode}>
        <CardGridPage content={{ ...content, items: [
          { ...orbit, image: { src: "/day.png", darkSrc: "/night.png", alt: "Sign" } },
        ] }} />
      </div>
    </div>
  );
  const view = render(gallery("light"));
  const image = () => screen.getByAltText("Sign");
  expect(image().getAttribute("src")).toBe("/day.png");
  view.rerender(gallery("dark"));
  await waitFor(() => expect(image().getAttribute("src")).toBe("/night.png"));
  fireEvent.error(image());
  expect(image().getAttribute("src")).toBe("/day.png");
  fireEvent.error(image());
  expect(screen.getByText("No preview")).toBeTruthy();
});

it("uses favorites from the first loaded collection and preserves local changes", async () => {
  const user = userEvent.setup();
  const view = render(<CardGridPage status="loading" content={{ title: content.title, items: [] }} />);
  view.rerender(<CardGridPage />);
  const star = screen.getByRole("button", { name: favoriteLabel(moss.title) });
  expect(star.getAttribute("aria-pressed")).toBe("true");
  await user.click(star);
  view.rerender(<CardGridPage content={{ ...content, favorites: [orbit.id, moss.id] }} />);
  expect(star.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("button", { name: favoriteLabel(orbit.title) }).getAttribute("aria-pressed")).toBe("true");
});

it("distinguishes retry, loading and first use", async () => {
  const user = userEvent.setup();
  const onRetry = vi.fn();
  const view = render(<CardGridPage status="error" onRetry={onRetry} />);
  await user.click(within(screen.getByRole("alert")).getByRole("button"));
  expect(onRetry).toHaveBeenCalledTimes(1);
  view.rerender(<CardGridPage status="loading" />);
  expect(screen.getByRole("status").textContent).toBe("Loading items…");
  expect(screen.queryByText(moss.title)).toBeNull();
  view.rerender(<CardGridPage content={{ ...content, items: [] }} />);
  expect(screen.getByText("This gallery is empty")).toBeTruthy();
  expect(screen.queryByRole("searchbox")).toBeNull();
});
