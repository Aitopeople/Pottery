import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MaskedValue } from "@/components/ui/masked-value";

const text = () => document.querySelector('[data-slot="masked-value-text"]')!;
const message = () => document.querySelector('[data-slot="masked-value-message"]')!;

describe("MaskedValue", () => {
  it("asks again after changing a revealed value or replacing a record with an equal value", async () => {
    const user = userEvent.setup();
    const check = vi.fn(() => true);
    const view = (value: string, id: string) => <MaskedValue key={id} value={value} masked="••" onReveal={check} />;
    const { rerender } = render(view("First", "a"));
    await user.click(screen.getByRole("button", { name: "Show" }));
    expect(text().textContent).toBe("First");
    rerender(view("Second", "a"));
    expect(screen.queryByText("Second")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show" }));
    expect(text().textContent).toBe("Second");
    rerender(view("Second", "b"));
    expect(screen.queryByText("Second")).toBeNull();
    expect(check).toHaveBeenCalledTimes(2);
  });

  it("ignores a late grant after switching away and back to the same value", async () => {
    const user = userEvent.setup();
    let allow!: (allowed: boolean) => void;
    const view = (value: string) => <MaskedValue value={value} masked="••" onReveal={() => new Promise<boolean>((resolve) => { allow = resolve; })} />;
    const { rerender } = render(view("First"));
    await user.click(screen.getByRole("button", { name: "Show" }));
    rerender(view("Second"));
    expect(screen.getByRole("button", { name: "Show" })).toBeTruthy();
    rerender(view("First"));
    await act(async () => allow(true));
    expect(screen.queryByText("First")).toBeNull();
  });

  it("starts hidden: the masked form on screen, the hidden label for screen readers", () => {
    render(<MaskedValue name="Phone number" value="010-2481-5079" masked="010-****-5079" maskedLabel="Hidden, ends in 5079" onReveal={() => true} />);
    expect(screen.getByRole("group", { name: "Phone number" })).toBeTruthy();
    expect(text().querySelector('[aria-hidden="true"]')?.textContent).toBe("010-****-5079");
    expect(text().querySelector(".sr-only")?.textContent).toBe("Hidden, ends in 5079");
    expect(screen.queryByText("010-2481-5079")).toBeNull();
  });

  it("uses the labels' words, hidden included", () => {
    render(<MaskedValue value="x" masked="•" onReveal={() => true} labels={{ reveal: "보기", hidden: "가려짐" }} />);
    expect(screen.getByRole("button", { name: "보기" })).toBeTruthy();
    expect(text().querySelector(".sr-only")?.textContent).toBe("가려짐");
  });
});

describe("MaskedValue keyboard", () => {
  it("reveals on Enter when allowed, and hides again on Space", async () => {
    const user = userEvent.setup();
    const onReveal = vi.fn(() => Promise.resolve(true));
    const onHide = vi.fn();
    render(<MaskedValue value="010-2481-5079" masked="010-****-5079" onReveal={onReveal} onHide={onHide} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Show" }));
    await user.keyboard("{Enter}");
    expect(await screen.findByText("010-2481-5079")).toBeTruthy();
    expect(text().getAttribute("aria-live")).toBe("polite");
    // Focus stays on the same button, now Hide.
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hide" }));
    await user.keyboard(" ");
    expect(screen.queryByText("010-2481-5079")).toBeNull();
    expect(onHide).toHaveBeenCalledOnce();
    // Every reveal asks again.
    await user.keyboard("{Enter}");
    await screen.findByText("010-2481-5079");
    expect(onReveal).toHaveBeenCalledTimes(2);
  });

  it("says a refused reveal and keeps the value hidden", async () => {
    const user = userEvent.setup();
    render(<MaskedValue value="1991-04-23" masked="••••" onReveal={() => false} />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(message().getAttribute("role")).toBe("status");
    expect(message().textContent).toBe("You don't have permission to see this.");
    expect(screen.queryByText("1991-04-23")).toBeNull();
    expect(document.querySelector('[data-slot="masked-value"]')?.getAttribute("data-state")).toBe("refused");
    expect(document.body.innerHTML).not.toContain("1991-04-23");
  });

  it("shows a failed check that can be tried again", async () => {
    const user = userEvent.setup();
    const onReveal = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce(true);
    render(<MaskedValue value="1991-04-23" masked="••••" onReveal={onReveal} />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Couldn't check your permission. Try again.")).toBeTruthy();
    expect(document.body.innerHTML).not.toContain("1991-04-23");
    await user.keyboard("{Enter}");
    expect(await screen.findByText("1991-04-23")).toBeTruthy();
    expect(message().textContent).toBe("");
  });

  it("keeps focus on the button while checking, and ignores a second press", async () => {
    const user = userEvent.setup();
    const onReveal = vi.fn(() => new Promise<boolean>(() => undefined));
    render(<MaskedValue value="1991-04-23" masked="•" onReveal={onReveal} />);
    await user.tab();
    await user.keyboard("{Enter}");
    const button = screen.getByRole("button", { name: "Checking…" });
    expect(document.body.innerHTML).not.toContain("1991-04-23");
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    await user.keyboard("{Enter}");
    expect(onReveal).toHaveBeenCalledOnce();
  });
});

it("resets an equal value on a permission change and ignores an old grant", async () => {
  const user = userEvent.setup();
  let approve!: (result: boolean) => void;
  const view = (key: string) => <MaskedValue disclosureKey={key} value="same" masked="••"
    onReveal={() => new Promise<boolean>(resolve => { approve = resolve; })} />;
  const { rerender } = render(view("first"));
  await user.click(screen.getByRole("button", { name: "Show" }));
  rerender(view("second"));
  await act(async () => approve(true));
  expect(screen.queryByText("same")).toBeNull();
  expect(screen.getByRole("button", { name: "Show" })).toBeTruthy();
});
