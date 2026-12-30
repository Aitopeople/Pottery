import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Badge } from "@/components/ui/badge";
import { Chip } from "@/components/ui/badge-chip";

it("skips static labels and disabled chips and activates each chip control separately", async () => {
  const user = userEvent.setup();
  const press = vi.fn(), remove = vi.fn();
  render(<>
    <Badge>New</Badge>
    <Chip disabled onPress={press} onRemove={remove} removeLabel="Remove blues">Blues</Chip>
    <Chip onPress={press} onRemove={remove} removeLabel="Remove jazz">Jazz</Chip>
  </>);
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Jazz" }));
  await user.keyboard(" ");
  expect(press).toHaveBeenCalledOnce();
  expect(remove).not.toHaveBeenCalled();
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove jazz" }));
  await user.keyboard("{Enter}");
  expect(remove).toHaveBeenCalledOnce();
  expect(press).toHaveBeenCalledOnce();
});
