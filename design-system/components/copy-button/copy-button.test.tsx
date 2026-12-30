import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { CopyButton } from "@/components/ui/copy-button";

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
