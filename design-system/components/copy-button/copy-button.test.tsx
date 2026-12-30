import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { CopyButton } from "@/components/ui/copy-button";

it("ignores an earlier write after switching away and back", async () => {
  const old = Promise.withResolvers<void>(), next = Promise.withResolvers<void>();
  const { rerender } = render(<CopyButton value="A" write={() => old.promise} />);
  const button = screen.getByRole("button");
  button.focus();
  fireEvent.click(button);
  rerender(<CopyButton value="B" />);
  expect(button.dataset.state).toBe("idle");
  rerender(<CopyButton value="A" write={() => next.promise} />);
  fireEvent.click(button);
  await act(async () => old.reject());
  expect(button.dataset.state).toBe("pending");
  await act(async () => next.resolve());
  expect(button.dataset.state).toBe("copied");
  rerender(<CopyButton value="B" />);
  expect(screen.getByRole("status").textContent).toBe("");
  expect(document.activeElement).toBe(button);
});

it("reports the actual clipboard result and ignores repeat clicks", async () => {
  const write=vi.fn().mockRejectedValueOnce(new Error("denied")).mockResolvedValueOnce(undefined);
  render(<CopyButton value="example" write={write}/>);
  const b=screen.getByRole("button");
  fireEvent.click(b);
  fireEvent.click(b);
  await waitFor(()=>expect(screen.getByRole("status").textContent).toBe("Couldn't copy"));
  expect(write).toHaveBeenCalledTimes(1);
  fireEvent.click(b);
  await waitFor(()=>expect(screen.getByRole("status").textContent).toBe("Copied"));
});
