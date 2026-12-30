import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Text } from "@/components/ui/typography";
import { Link } from "@/components/ui/typography-link";

it("tabs to an inline link and activates it with Enter", async () => {
  const user = userEvent.setup();
  const follow = vi.fn((event: React.MouseEvent) => event.preventDefault());
  render(<Text>Read the <Link href="#notes" onClick={follow}>notes</Link>.</Text>);
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("link", { name: "notes" }));
  await user.keyboard(" ");
  expect(follow).not.toHaveBeenCalled();
  await user.keyboard("{Enter}");
  expect(follow).toHaveBeenCalledOnce();
});
