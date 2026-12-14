import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { content } from "./content";
import { KanbanBoard } from "./page";
import { moveLabel, selectLabel } from "./parts/TaskCard";

const [task, second] = content.tasks;
const [origin, target] = content.stages;
const action = () => screen.getByRole("button", { name: moveLabel(task.id) });
const column = (name: string) => screen.getByRole("region", { name });
const titles = (name: string) => within(column(name)).getAllByRole("heading", { level: 3 }).map(node => node.textContent);
const menuItem = () => screen.findByRole("menuitem", { name: target.label });
const change = { id: task.id, from: origin.id, to: target.id };

it("keeps filters, selection and saved moves when switching between board and list", async () => {
  const user = userEvent.setup();
  render(<KanbanBoard />);
  const search = screen.getByRole("searchbox");
  const checkbox = () => screen.getByRole("checkbox", { name: selectLabel(task.id) });
  await user.type(search, task.team!);
  // Two team matches and one task with the team name in its title.
  expect(screen.getByRole("status").textContent).toBe("3 tasks");
  expect(screen.getByRole("article", { name: content.tasks.at(-1)!.title })).toBeTruthy();
  await user.click(checkbox());
  await user.click(screen.getByRole("button", { name: "Selected only" }));
  await user.click(screen.getByRole("button", { name: "List" }));
  expect(screen.queryByRole("region")).toBeNull();
  expect(screen.getByRole("article", { name: task.title }).draggable).toBe(false);
  expect(checkbox().getAttribute("aria-checked")).toBe("true");
  await user.click(action());
  await user.click(await menuItem());
  await user.click(screen.getByRole("button", { name: "Board" }));
  expect(titles(target.label)).toEqual([task.title]);
  expect((search as HTMLInputElement).value).toBe(task.team);
  expect(screen.getAllByRole("article")).toHaveLength(1);
  await user.click(checkbox());
  expect(document.activeElement).toBe(search);
  expect(screen.getByRole("status").textContent).toContain("0 tasks");
  await user.click(screen.getByRole("button", { name: "Show all tasks" }));
  expect(screen.getAllByRole("article")).toHaveLength(content.tasks.length);
  expect(document.activeElement).toBe(search);
});

it("moves by keyboard, appends to the destination and restores the same task's trigger", async () => {
  const user = userEvent.setup();
  const onMove = vi.fn(async () => {});
  render(<KanbanBoard onMove={onMove} />);
  const before = titles(target.label);
  action().focus();
  await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
  expect(onMove).not.toHaveBeenCalled();
  await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
  expect(onMove).toHaveBeenCalledWith(change);
  expect(titles(target.label)).toEqual([...before, task.title]);
  expect(titles(origin.label)).toEqual([second.title]);
  expect(action()).toBe(document.activeElement);
  expect(screen.getByRole("status").textContent).toContain(`Moved ${task.id}`);
  await user.keyboard("{Enter}");
  await screen.findByRole("menu");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(action()));
  expect(onMove).toHaveBeenCalledTimes(1);
});

it("keeps the original order on rejection, blocks duplicate moves and retries the same request", async () => {
  const user = userEvent.setup();
  let fail!: () => void;
  const onMove = vi.fn(async () => {}).mockImplementationOnce(() => new Promise<void>((_, reject) => { fail = reject; }));
  render(<KanbanBoard onMove={onMove} />);
  const before = titles(origin.label);
  await user.click(action());
  await user.click(await menuItem());
  expect(screen.getByRole("article", { name: task.title }).getAttribute("aria-busy")).toBe("true");
  fireEvent.keyDown(action(), { key: "ArrowRight", shiftKey: true });
  expect(onMove).toHaveBeenCalledTimes(1);
  fail();
  expect((await screen.findByRole("alert")).textContent).toContain(task.id);
  expect(titles(origin.label)).toEqual(before);
  await waitFor(() => expect(document.activeElement).toBe(action()));
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(onMove.mock.calls).toEqual([[change], [change]]);
  expect(titles(target.label).at(-1)).toBe(task.title);
  expect(action()).toBe(document.activeElement);
  expect(screen.queryByRole("alert")).toBeNull();
});

it("only accepts internal drags, including into an empty stage, and ignores cancellation", async () => {
  const onMove = vi.fn(async () => {});
  render(<KanbanBoard content={{ ...content, tasks: [task] }} onMove={onMove} />);
  const source = screen.getByRole("article", { name: task.title });
  const destination = column(target.label);
  const dataTransfer = { setData: vi.fn() };
  fireEvent.drop(destination, { dataTransfer });
  fireEvent.dragStart(source, { dataTransfer });
  fireEvent.dragOver(destination, { dataTransfer });
  expect(destination.getAttribute("data-over")).toBe("true");
  fireEvent.dragEnd(source, { dataTransfer });
  fireEvent.drop(destination, { dataTransfer });
  expect(onMove).not.toHaveBeenCalled();
  fireEvent.dragStart(source, { dataTransfer });
  fireEvent.drop(column(origin.label), { dataTransfer });
  expect(onMove).not.toHaveBeenCalled();
  fireEvent.dragOver(destination, { dataTransfer });
  fireEvent.drop(destination, { dataTransfer });
  await waitFor(() => expect(titles(target.label)).toEqual([task.title]));
  expect(onMove).toHaveBeenCalledExactlyOnceWith(change);
  expect(action()).toBe(document.activeElement);
});

it("keeps read-only cards selectable but prevents attempted drags and menu moves", () => {
  const onMove = vi.fn(async () => {});
  render(<KanbanBoard content={{ ...content, tasks: [{ ...task, readOnly: true }] }} onMove={onMove} />);
  const source = screen.getByRole("article", { name: task.title });
  expect(source.draggable).toBe(false);
  fireEvent.dragStart(source);
  fireEvent.drop(column(target.label));
  expect(onMove).not.toHaveBeenCalled();
  expect(within(source).queryByRole("button")).toBeNull();
  expect(within(source).getByRole("checkbox")).toBeTruthy();
});

it("does not steal focus if the user searches while waiting for a move", async () => {
  const user = userEvent.setup();
  let finish!: () => void;
  const onMove = () => new Promise<void>(resolve => { finish = resolve; });
  render(<KanbanBoard onMove={onMove} />);
  action().focus();
  await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
  const search = screen.getByRole("searchbox");
  await user.type(search, task.id);
  finish();
  await waitFor(() => expect(titles(target.label)).toEqual([task.title]));
  expect(document.activeElement).toBe(search);
});

it("distinguishes empty, loading, failed and inconsistent records", async () => {
  const user = userEvent.setup();
  const retry = vi.fn();
  const { rerender } = render(<KanbanBoard status="loading" />);
  expect(screen.getByRole("status").textContent).toContain("Loading");
  rerender(<KanbanBoard status="error" onRetry={retry} />);
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledTimes(1);
  rerender(<KanbanBoard content={{ ...content, tasks: [] }} />);
  expect(screen.getByRole("heading", { name: "No tasks yet" })).toBeTruthy();
  for (const tasks of [[task, task], [{ ...task, stage: "missing" }]]) {
    rerender(<KanbanBoard content={{ ...content, tasks }} />);
    expect(screen.getByRole("alert").textContent).toContain("duplicate IDs");
    expect(screen.queryByRole("article")).toBeNull();
  }
});

it("ignores a late move after write access was lost and a newer move started", async () => {
  const user = userEvent.setup();
  let finish!: () => void;
  let reject!: () => void;
  const onMove = vi.fn()
    .mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }))
    .mockImplementationOnce(() => new Promise<void>((_, fail) => { reject = fail; }));
  const board = (readOnly: boolean) => <KanbanBoard onMove={onMove} content={{ ...content, tasks: [{ ...task, readOnly }] }} />;
  const { rerender } = render(board(false));
  action().focus();
  await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
  rerender(board(true));
  rerender(board(false));
  action().focus();
  await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
  expect(onMove).toHaveBeenCalledTimes(2);
  await act(async () => finish());
  expect(titles(origin.label)).toEqual([task.title]);
  expect(screen.getByRole("article").getAttribute("aria-busy")).toBe("true");
  await act(async () => reject());
  expect(screen.getByRole("alert").textContent).toContain(task.id);
  rerender(board(true));
  rerender(board(false));
  expect(screen.queryByRole("alert")).toBeNull();
});
