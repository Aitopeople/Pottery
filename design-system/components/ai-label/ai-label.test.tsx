import { render, screen, waitFor, act, renderHook } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect } from "vitest";
import { AILabel } from "@/components/ui/ai-label";
import { AIExplanation } from "@/components/ui/ai-label-explanation";
import { useAIRevision } from "@/components/ui/ai-label-revision";
import { PotteryProvider } from "@/components/ui/pottery-provider";

it("keeps localized attribution visible without controls", () => {
  render(<PotteryProvider locale="ko"><AILabel stage="edited" label=" " /></PotteryProvider>);
  expect(screen.getByText("AI 초안 수정됨")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
it("returns focus to the disclosure without submitting", async () => {
  const user = userEvent.setup();
  render(<form><AIExplanation title="Origin" trigger={<AILabel />}>Sample</AIExplanation></form>);
  const trigger = screen.getByRole("button");
  expect(trigger.getAttribute("type")).toBe("button");
  await user.click(trigger);
  expect(await screen.findByText("Sample")).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(trigger));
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
function actStart<T>(begin: () => T) {
  let output!: T;
  act(() => { output = begin(); });
  return output;
}
