import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { play, type Step } from "../../test/play";
import { renderStory, storyNames, type StoryModule } from "../../test/stories";
import { PotteryProvider } from "@/components/ui/pottery-provider";
import { createFormat } from "@/lib/format";
import { contentIn } from "./content";
import { InboxPage } from "./page";

const content = contentIn(createFormat());
const [first, second] = content.messages;
const button = (name: string | RegExp) => screen.getByRole("button", { name });

it("returns keyboard focus to the message and preserves search after opening a resource", async () => {
  const user = userEvent.setup();
  render(<InboxPage />);
  await user.type(screen.getByRole("searchbox"), first.sender);
  await user.tab();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(button("Back to messages"));
  await user.click(button(first.resource!.label));
  expect(screen.getByText(first.resource!.description!)).toBeTruthy();
  await user.click(button("Back to messages"));
  expect(document.activeElement).toBe(button(/Exhibitions/));
  expect(screen.getByDisplayValue(first.sender)).toBeTruthy();
});

it("keeps the detail open when marking read removes a match, then focuses the next match or search", async () => {
  const user = userEvent.setup();
  render(<InboxPage />);
  await user.click(button("Unread only"));
  for (const message of [first, second]) {
    await user.click(button(new RegExp(message.sender)));
    await user.click(button("Mark as read"));
    expect(button("Mark as unread")).toBeTruthy();
    await user.click(button("Back to messages"));
    expect(document.activeElement).toBe(message === first ? button(/Visitor services/) : screen.getByRole("searchbox"));
  }
  await user.click(button("Show all messages"));
  expect(screen.getByText("4 messages · 0 unread")).toBeTruthy();
  await user.click(button(/Exhibitions/));
  await user.click(button("Mark as unread"));
  await user.click(button("Back to messages"));
  expect(screen.getByText("4 messages · 1 unread")).toBeTruthy();
});

it("keeps the supplied read state after a rejected save and delegates resource navigation", async () => {
  const user = userEvent.setup();
  const onReadChange = vi.fn().mockRejectedValue(new Error("Offline"));
  const onOpenResource = vi.fn();
  render(<InboxPage onReadChange={onReadChange} onOpenResource={onOpenResource} />);
  await user.click(button(/Exhibitions/));
  await user.click(button("Mark as read"));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(onReadChange).toHaveBeenCalledWith(first.id, true);
  expect(button("Mark as read")).toBeTruthy();
  await user.click(button(first.resource!.label));
  expect(onOpenResource).toHaveBeenCalledWith(first);
});

it("preserves the query across a failed load and retry", async () => {
  const user = userEvent.setup();
  const retry = vi.fn();
  const page = render(<InboxPage status="error" onRetry={retry} />);
  await user.type(screen.getByRole("searchbox"), "sketchbooks");
  await user.click(button("Try again"));
  expect(retry).toHaveBeenCalledTimes(1);
  page.rerender(<InboxPage />);
  expect(button(/Conservation/)).toBeTruthy();
  expect(screen.getByText("1 message · 0 unread")).toBeTruthy();
});

it("keeps pending saves by message through navigation and lets a failed message retry from the list", async () => {
  const user = userEvent.setup();
  let reject!: (reason: Error) => void;
  const pending = new Promise<void>((_, fail) => { reject = fail; });
  const save = vi.fn().mockReturnValueOnce(pending).mockResolvedValue(undefined);
  render(<InboxPage onReadChange={save} />);
  await user.click(button(/Exhibitions/));
  await user.click(button("Mark as read"));
  await user.click(button("Back to messages"));
  await user.click(button(/Exhibitions/));
  await user.click(button("Saving…"));
  expect(save).toHaveBeenCalledTimes(1);
  await user.click(button("Back to messages"));
  await user.click(button(/Visitor services/));
  expect(button("Mark as read")).toBeTruthy();
  await user.click(button("Back to messages"));
  await act(async () => reject(new Error("Offline")));
  expect(screen.getByRole("alert").textContent).toContain(first.subject);
  await user.click(button("Reopen message"));
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(first.subject);
  await user.click(button("Mark as read"));
  expect(save).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenLastCalledWith(first.id, true);
  await user.click(button("Back to messages"));
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each([0, 1])("plays the inbox flows with %i read messages and no resources in the adapted content", async count => {
  try {
    vi.resetModules();
    const messages = [{ ...first, read: true, resource: undefined }].slice(0, count);
    vi.doMock("./content", () => ({ contentIn: () => ({ title: "Updates", messages }) }));
    const stories = await import("./page.stories") as unknown as StoryModule;
    const played = [];
    for (const name of storyNames(stories)) {
      const { flow } = stories[name] as { flow?: () => Step[] };
      if (!flow) continue;
      const view = renderStory(stories, name);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Updates");
      await play(flow());
      played.push(name);
      view.unmount();
    }
    expect(played).toEqual(expect.arrayContaining(["OpenResource", "MarkRead", "CaughtUp", "SaveFailedInList"]));
  } finally {
    vi.doUnmock("./content");
    vi.resetModules();
  }
});

/** Everything the page says: its text, and the names and hints only some readers get. */
const said = () => [document.body.textContent, ...[...document.querySelectorAll("[aria-label], [placeholder]")].flatMap((n) => [n.getAttribute("aria-label"), n.getAttribute("placeholder")])].join(" ");

it("writes everything in Korean on a Korean page", async () => {
  document.documentElement.lang = "ko";
  try {
    const user = userEvent.setup();
    render(<PotteryProvider timeZone="Asia/Seoul"><InboxPage /></PotteryProvider>);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("받은편지함");
    expect(screen.getByText("메시지 4개 · 안 읽음 2개")).toBeTruthy();
    expect(screen.getByText("6월 18일")).toBeTruthy();
    expect(said()).not.toMatch(/[a-z]{2}/i);
    await user.click(button(/전시기획팀/));
    expect(screen.getByText("6월 18일 (목) 오후 4:10")).toBeTruthy();
    expect(button("읽음으로 표시")).toBeTruthy();
    expect(said()).not.toMatch(/[a-z]{2}/i);
  } finally {
    document.documentElement.lang = "en";
  }
});
