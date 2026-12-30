import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ErrorSummary } from "@/components/ui/error-summary";

const errors = [
  { id: "name", message: "Enter a product name" },
  { id: "price", message: "Enter a price of 100 or more" },
];

function Form({ list, focusKey }: { list: typeof errors; focusKey?: number }) {
  return (
    <form>
      <ErrorSummary errors={list} focusKey={focusKey} />
      <label htmlFor="name">Product name</label>
      <input id="name" />
      <fieldset id="price">
        <legend>Price</legend>
        <input aria-label="Amount" />
      </fieldset>
    </form>
  );
}

describe("ErrorSummary", () => {
  it("renders nothing without errors", () => {
    render(<Form list={[]} />);
    expect(document.querySelector('[data-slot="error-summary"]')).toBeNull();
  });

  it("takes focus when it appears, and again when focusKey changes", () => {
    const { rerender } = render(<Form list={[]} />);
    rerender(<Form list={errors} focusKey={1} />);
    const summary = document.querySelector<HTMLElement>('[data-slot="error-summary"]')!;
    expect(document.activeElement).toBe(summary);
    (screen.getByLabelText("Product name") as HTMLInputElement).focus();
    rerender(<Form list={errors} focusKey={1} />);
    expect(document.activeElement).toBe(screen.getByLabelText("Product name"));
    rerender(<Form list={errors} focusKey={2} />);
    expect(document.activeElement).toBe(summary);
  });

  it("is an alert with the default heading, a custom title and heading level", () => {
    const { rerender } = render(<ErrorSummary errors={errors} />);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "There is a problem" })).toBeTruthy();
    rerender(<ErrorSummary errors={errors} title="입력한 내용을 확인해 주세요" headingLevel={3} />);
    expect(screen.getByRole("heading", { level: 3, name: "입력한 내용을 확인해 주세요" })).toBeTruthy();
    rerender(<ErrorSummary errors={errors} labels={{ title: "문제가 있어요" }} />);
    expect(screen.getByRole("heading", { name: "문제가 있어요" })).toBeTruthy();
  });

  it("places the explanation before the field links inside the alert", () => {
    render(<ErrorSummary errors={errors} description="Check the earlier step" />);
    const description = screen.getByText("Check the earlier step");
    expect(screen.getByRole("alert").contains(description)).toBe(true);
    expect(description.nextElementSibling).toBe(screen.getByRole("list"));
  });

  it("links each message to its field by id", () => {
    render(<Form list={errors} />);
    expect(screen.getByRole("link", { name: "Enter a product name" }).getAttribute("href")).toBe("#name");
    expect(screen.getByRole("link", { name: "Enter a price of 100 or more" }).getAttribute("href")).toBe("#price");
  });
});

describe("ErrorSummary keyboard", () => {
  it("skips disabled and hidden controls in a group", async () => {
    const user = userEvent.setup();
    render(<>
      <ErrorSummary errors={[{ id: "group", message: "Fix this group" }]} />
      <fieldset id="group">
        <input disabled />
        <div hidden><input /></div>
        <div style={{ display: "none" }}><input /></div>
        <button aria-disabled="true">Unavailable</button>
        <input aria-label="Available" />
      </fieldset>
    </>);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByLabelText("Available"));
  });

  it("tabs from the summary to its links, and Enter moves focus to the field", async () => {
    const user = userEvent.setup();
    render(<Form list={errors} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Enter a product name" }));
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByLabelText("Product name"));
  });

  it("lands on the first control inside a group the id names", async () => {
    const user = userEvent.setup();
    render(<Form list={errors} />);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Enter a price of 100 or more" }));
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByLabelText("Amount"));
  });
});

it("reveals a step before focusing and ignores late navigation", async () => {
  const user = userEvent.setup();
  let finish!: () => void;
  render(<><ErrorSummary errors={errors} revealField={id => {
    if (id === "name") return new Promise<void>(resolve => { finish = resolve; });
    document.getElementById("price")!.hidden = false;
  }} /><input id="name" /><input id="price" hidden /></>);
  const links = screen.getAllByRole("link");
  await user.click(links[0]);
  await user.click(links[1]);
  await waitFor(() => expect(document.activeElement?.id).toBe("price"));
  finish();
  await new Promise<void>(done => requestAnimationFrame(() => done()));
  expect(document.activeElement?.id).toBe("price");
});
