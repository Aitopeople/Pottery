import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ButtonGroup } from "@/components/ui/button-group";

it("activates only the requested button and skips disabled neighbors", async () => {
  const user = userEvent.setup();
  const first = vi.fn(), second = vi.fn(), disabled = vi.fn();
  render(<ButtonGroup>
    <button onClick={first}>Save</button>
    <button disabled onClick={disabled}>Discard</button>
    <button onClick={second}>Close</button>
  </ButtonGroup>);
  await user.tab();
  await user.keyboard("{Enter}");
  expect(second).not.toHaveBeenCalled();
  await user.tab();
  await user.keyboard(" ");
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledTimes(1);
  expect(disabled).not.toHaveBeenCalled();
});
