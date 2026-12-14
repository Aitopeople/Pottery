import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { renderStory, type StoryModule } from "../test/stories";
import * as address from "../components/address-field/address-field.stories";
import * as button from "../components/button/button.stories";
import * as input from "../components/input/input.stories";
import * as calendar from "./calendar-page/page.stories";
import * as board from "./kanban-board/page.stories";
import * as queue from "./queue-page/page.stories";

type Target = { role: string; name: string; within?: boolean };
type Step = { press: string } | { expectFocus: Target } | { waitFor: Target };

// Replay the published steps themselves, beginning at the document, without clicking or forcing focus.
async function replay(module: StoryModule, name: string) {
  const user = userEvent.setup();
  const story = module[name] as { keyboardFlow: () => Step[] };
  renderStory(module, name);
  for (const step of story.keyboardFlow()) {
    if ("press" in step) {
      const key = step.press;
      await user.keyboard(key.length === 1 ? key : key.startsWith("Shift+") ? `{Shift>}{${key.slice(6)}}{/Shift}` : `{${key}}`);
    } else {
      const { role, name } = "waitFor" in step ? step.waitFor : step.expectFocus;
      const target = await screen.findByRole(role, { name });
      if ("expectFocus" in step) await waitFor(() => {
        if (step.expectFocus.within) expect(target.contains(document.activeElement)).toBe(true);
        else expect(document.activeElement).toBe(target);
      });
    }
  }
}

it("creates a deadline with the keyboard and returns to the title", async () => {
  await replay(calendar as StoryModule, "NewEvent");
  expect(screen.getByRole("button", { name: "Deadline" }).getAttribute("aria-pressed")).toBe("true");
});

it("focuses the conflicting time and returns to Add event after keyboard cancellation", async () => {
  await replay(calendar as StoryModule, "Conflict");
  expect(screen.queryByRole("textbox", { name: "Event title" })).toBeNull();
  expect(screen.queryByRole("button", { name: "x" })).toBeNull();
});

it("retries the same move and restores focus to the relocated card", async () => {
  await replay(board as StoryModule, "MoveRetried");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("Moved ST-31 to In progress");
});

it("skips collapsed queue controls and reopens them using only the keyboard", async () => {
  await replay(queue as StoryModule, "SearchByNumbers");
  expect(document.activeElement?.getAttribute("aria-expanded")).toBe("true");
});

it("retries a failed address search and picks a result without losing focus", async () => {
  await replay(address as unknown as StoryModule, "SearchRetried");
  expect(screen.getByRole("status").textContent).toContain("94103");
});

it("recovers from a failed save without leaving its button", async () => {
  await replay(button as unknown as StoryModule, "SaveRetried");
  expect(screen.getByRole("status").textContent).toBe("Saved");
});

it("keeps the entered order number through keyboard traversal", async () => {
  await replay(input as unknown as StoryModule, "FieldSizes");
  expect((document.activeElement as HTMLInputElement).value).toBe("ORD-20261214-SEOUL-RETAIL-0045");
});
