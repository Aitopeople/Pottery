import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Message } from "@/components/ui/message";
import userEvent from "@testing-library/user-event";

it("associates each message with its own author and action", async () => {
  const user = userEvent.setup();
  const replies: number[] = [];
  render(<>{["Kim", "Lee"].map((author, id) =>
    <Message key={id} name={author} actions={<button onClick={() => replies.push(id)}>Reply</button>}>
      {String(id)}
    </Message>)}</>);
  const second = screen.getByText("Lee").closest("[data-slot=message]")!;
  expect(second.contains(screen.getByText("1"))).toBe(true);
  await user.click(second.querySelector("button")!);
  expect(replies).toEqual([1]);
});

it("keeps identity independent from placement, portrait and tone", () => {
  const { container, rerender } = render(<Message from="team" name="Lee" avatar={<span>01</span>}
    align="end" bubble={{ tone: "muted", corner: "none" }}>Hello</Message>);
  expect(screen.getByText("01")).toBeTruthy();
  const bubble = screen.getByText("Hello");
  expect(bubble.className).toContain("bg-surface-muted");
  expect(bubble.className).toContain("ms-auto");
  expect(bubble.className).not.toContain("rounded-ee");
  rerender(<Message from="assistant" avatar={null} header="Notice" bubble={false} align="center">Body</Message>);
  expect(container.querySelector("[data-slot=bubble], [data-slot=avatar]")).toBeNull();
  expect(screen.getByText("Notice").parentElement?.className).toContain("items-center");
});

it("keeps attachments and sources independent of the message bubble", () => {
  render(<Message bubble={false} attachments={<button>Open</button>} sources={<a href="#notes">Notes</a>}>Answer</Message>);
  expect(screen.getByRole("button").closest("[data-slot=message-attachments]")).toBeTruthy();
  expect(screen.getByRole("link").closest("[data-slot=message-sources]")).toBeTruthy();
});
