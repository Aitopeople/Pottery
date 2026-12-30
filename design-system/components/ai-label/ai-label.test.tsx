import { render, screen, waitFor, act, renderHook } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import { AILabel } from "@/components/ui/ai-label";
import { aiLabelIcons } from "@/components/ui/ai-label-icons";
import { AIRevisionActions } from "@/components/ui/ai-label-actions";
import { AIProposal } from "@/components/ui/ai-label-proposal";
import { AIExplanation } from "@/components/ui/ai-label-explanation";
import { useAIRevision } from "@/components/ui/ai-label-revision";
import { PotteryProvider } from "@/components/ui/pottery-provider";

it("keeps stage text when icons or motion change", () => {
  const icons = aiLabelIcons(16);
  const { rerender } = render(<AILabel icons={icons} stage="generating" motion="spin" size="md" />);
  const mark = screen.getByText("AI generating").querySelector('[aria-hidden="true"]')!;
  expect(mark.classList.contains("motion-safe:animate-spin")).toBe(true);
  expect(mark.querySelector("svg")?.getAttribute("width")).toBe("16");
  rerender(<AILabel icons={icons} icon="*" stage="edited" motion="spin" emphasis="highlight" />);
  expect(screen.getByText("Edited AI draft").classList.contains("bg-primary-subtle")).toBe(true);
  expect(screen.getByText("*").className).not.toContain("animate-spin");
  rerender(<AILabel icons={icons} icon={null} />);
  expect(screen.getByText("AI-generated").children.length).toBe(0);
});

it("runs only enabled actions without submitting the form", async () => {
  const user = userEvent.setup(), submit = vi.fn(), run = vi.fn();
  render(<PotteryProvider locale="ko"><form onSubmit={submit}>
    <AIRevisionActions actions={[false, { action: "restore", onClick: run, disabled: true },
      { action: "stop", onClick: run, icon: "!" }]} />
  </form></PotteryProvider>);
  await user.click(screen.getByRole("button", { name: "원본 복원" }));
  expect(run).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "생성 중지" }));
  expect(run).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
});

it("offers review controls only for a completed suggestion", () => {
  const view = (revision: React.ComponentProps<typeof AIProposal>["revision"]) =>
    <AIProposal revision={revision}><button>Review</button></AIProposal>;
  const { rerender, container } = render(view({ generating: false }));
  expect(container.childElementCount).toBe(0);
  rerender(view({ generating: true, partial: "In progress" }));
  expect(screen.getByText("In progress").getAttribute("aria-busy")).toBe("true");
  expect(screen.queryByRole("button")).toBeNull();
  rerender(view({ generating: false, failed: true }));
  expect(screen.getByRole("alert").textContent).toContain("Try again");
  expect(screen.queryByRole("button")).toBeNull();
  rerender(view({ generating: false, candidate: { value: "Finished" } }));
  expect(screen.getByText("Finished").getAttribute("aria-busy")).toBe("false");
  expect(screen.getByRole("button")).toBeTruthy();
});

it("keeps localized attribution visible without controls", () => {
  render(<PotteryProvider locale="ko"><AILabel stage="edited" label=" " /></PotteryProvider>);
  expect(screen.getByText("AI 초안 수정됨")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
it("returns focus to the disclosure without submitting", async () => {
  const user = userEvent.setup();
  render(<form><AIExplanation title="Origin" trigger={<AILabel />} sources="Schedule" guidance="Check times">
    Sample
  </AIExplanation></form>);
  const trigger = screen.getByRole("button");
  expect(trigger.getAttribute("type")).toBe("button");
  await user.click(trigger);
  const dialog = await screen.findByRole("dialog");
  expect(dialog.textContent).toContain("Sample");
  expect(dialog.textContent).toContain("Schedule");
  expect(dialog.textContent).toContain("Check times");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});
it("keeps the explanation separate from form submission for pointer and keyboard users", async () => {
  const user = userEvent.setup(), submit = vi.fn();
  // Untyped consumers can still spread a submit type at runtime.
  const props = { "aria-label": "Details", type: "submit" as const };
  render(<form onSubmit={event => { event.preventDefault(); submit(); }}>
    <AIExplanation trigger="Details" title="Origin" sources="Schedule" triggerProps={props} />
    <button type="submit">Save</button>
  </form>);
  const trigger = screen.getByRole("button", { name: "Details" });
  for (const key of [null, "{Enter}", " "]) {
    if (key) await user.keyboard(key);
    else await user.click(trigger);
    expect(submit).not.toHaveBeenCalled();
    expect((await screen.findByRole("dialog")).textContent).toContain("Schedule");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  }
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save" }));
  await user.keyboard("{Enter}");
  expect(submit).toHaveBeenCalledTimes(1);
});

it("keeps attribution visible without an empty disclosure", () => {
  render(<AIExplanation title="Origin" trigger={<AILabel />} />);
  expect(screen.getByText("AI-generated")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

it("requires fresh approval after a draft changes, even if its text is restored", () => {
  const { result } = renderHook(() => useAIRevision("1", "A"));
  const ticket = actStart(result.current.start);
  act(() => ticket.resolve("B"));
  const approveOriginal = result.current.accept;
  act(() => result.current.edit("new edit"));
  act(approveOriginal);
  expect(result.current.value).toBe("new edit");
  expect(result.current.candidate?.value).toBe("B");
  act(() => result.current.restore());
  act(approveOriginal);
  expect(result.current.value).toBe("A");
  act(result.current.accept);
  expect(result.current.value).toBe("B");
  expect(result.current.candidate).toBeUndefined();
});

it("keeps edits until acceptance and rejects superseded results", () => {
  const {result, rerender} = renderHook((key: string) => useAIRevision(key, "A"), {initialProps:"1"});
  const start = () => actStart(result.current.start);
  const first = start(), second = start();
  act(() => { result.current.edit("typed"); first.resolve("old"); second.resolve("B"); });
  expect(result.current.value).toBe("typed");
  expect(result.current.candidate?.value).toBe("B");
  act(() => result.current.restore());
  expect(result.current.value).toBe("A");
  act(() => result.current.accept());
  expect(result.current.value).toBe("B");
  const cancelled = start();
  act(() => { cancelled.cancel(); cancelled.resolve("late"); });
  expect(result.current.candidate).toBeUndefined();
  const failed = start();
  act(() => failed.reject());
  expect(result.current.failed).toBe(true);
  const prior = start();
  rerender("2");
  act(() => prior.resolve("wrong record"));
  expect(result.current.candidate).toBeUndefined();
  expect(result.current.value).toBe("A");
});
it("ignores late previews after cancellation, failure, replacement or record changes", () => {
  const { result, rerender } = renderHook((key: string) => useAIRevision(key, ""), { initialProps: "1" });
  const start = () => actStart(result.current.start);
  const first = start();
  act(() => { first.preview("a"); result.current.edit("typed"); first.preview("ab"); result.current.accept(); });
  expect(result.current.partial).toBe("ab");
  expect(result.current.candidate).toBeUndefined();
  expect(result.current.value).toBe("typed");
  const second = start();
  act(() => { second.preview("new"); first.preview("late"); first.resolve("stale"); });
  expect(result.current.partial).toBe("new");
  act(() => { second.cancel(); second.preview("late"); });
  expect(result.current.partial).toBeUndefined();
  const third = start();
  act(() => { third.preview("c"); third.reject(); third.preview("late"); });
  expect(result.current.partial).toBeUndefined();
  expect(result.current.failed).toBe(true);
  const retry = start();
  act(() => { retry.preview("ok"); retry.resolve("ok!"); retry.preview("late"); });
  expect(result.current.partial).toBeUndefined();
  expect(result.current.value).toBe("typed");
  const stale = result.current;
  const next = start();
  act(() => { next.resolve("next"); stale.dismiss(); stale.accept(); });
  expect(result.current.candidate?.value).toBe("next");
  act(() => result.current.dismiss());
  expect(result.current.value).toBe("typed");
  const prior = start();
  rerender("2");
  act(() => prior.preview("late"));
  expect(result.current.partial).toBeUndefined();
  expect(result.current.value).toBe("");
});

function actStart<T>(begin: () => T) {
  let output!: T;
  act(() => { output = begin(); });
  return output;
}
