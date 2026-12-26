import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Editable } from "@/components/ui/editable";

const button = (name: string) => screen.getByRole("button", { name });
const text = () => screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement;

function enter(value: string) {
  fireEvent.click(button("Edit Name"));
  expect(document.activeElement).toBe(text());
  fireEvent.change(text(), { target: { value } });
}

describe("Editable", () => {
  it("keeps a composition in the input and validates before saving once", async () => {
    const save = vi.fn();
    render(<Editable label="Name" onSave={save} validate={s => s.length < 2 ? "Too short" : undefined} />);
    enter("나");
    fireEvent.keyDown(text(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(text(), { key: "Enter", keyCode: 229 });
    fireEvent.keyDown(text(), { key: "Escape", isComposing: true });
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.keyDown(text(), { key: "Enter" });
    expect(screen.getByRole("alert").textContent).toBe("Too short");
    expect(text().getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
    expect(save).not.toHaveBeenCalled();
    await userEvent.setup().keyboard("비{Enter}");
    expect(save).toHaveBeenCalledWith("나비", "", expect.any(AbortSignal));
    expect(screen.getByText("나비")).toBeTruthy();
    expect(document.activeElement).toBe(button("Edit Name"));
  });

  it("keeps rejected drafts, retries and lets the owner set the committed value", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const save = vi.fn().mockRejectedValueOnce(new Error("private detail")).mockResolvedValueOnce(undefined);
    const view = (value: string) => <Editable label="Name" value={value} onSave={save} onValueChange={change} />;
    const { rerender } = render(view("a"));
    enter("b");
    await user.click(button("Save"));
    expect(screen.getByRole("alert").textContent).not.toContain("private detail");
    expect(text().value).toBe("b");
    expect(change).not.toHaveBeenCalled();
    await user.click(button("Save"));
    expect(save).toHaveBeenCalledTimes(2);
    expect(change).toHaveBeenCalledWith("b");
    expect(screen.getByText("a")).toBeTruthy();
    rerender(view("b"));
    expect(screen.getByText("b")).toBeTruthy();
  });

  it.each(["escape", "disabled", "changed", "other record", "unmounted"])("aborts pending work on %s and ignores a late success", async reason => {
    const change = vi.fn();
    let finish!: () => void;
    const save = vi.fn((_next: string, _base: string, _signal: AbortSignal) => new Promise<void>(resolve => { finish = resolve; }));
    const view = (disabled = false, value = "a", key = 1) =>
      <Editable key={key} label="Name" disabled={disabled} value={value} onSave={save} onValueChange={change} />;
    const { rerender, unmount } = render(view());
    enter("draft");
    fireEvent.keyDown(text(), { key: "Enter" });
    fireEvent.keyDown(text(), { key: "Enter" });
    expect(save).toHaveBeenCalledTimes(1);
    expect(text().readOnly).toBe(true);
    const signal = save.mock.calls[0][2];
    if (reason === "escape") fireEvent.keyDown(text(), { key: "Escape" });
    if (reason === "disabled") rerender(view(true));
    if (reason === "changed") {
      rerender(view(false, "new"));
      expect(text().value).toBe("draft");
      expect(text().readOnly).toBe(true);
      expect(screen.getByRole("alert").textContent).toContain("changed");
      fireEvent.click(button("Cancel"));
      expect(screen.getByText("new")).toBeTruthy();
    }
    if (reason === "other record") rerender(view(false, "a", 2));
    if (reason === "unmounted") unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => finish());
    expect(change).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("does not steal focus from another field when a slow save succeeds", async () => {
    let finish!: () => void;
    render(<><Editable label="Name" onSave={() => new Promise<void>(resolve => { finish = resolve; })} /><button>Next</button></>);
    enter("draft");
    fireEvent.click(button("Save"));
    button("Next").focus();
    await act(async () => finish());
    expect(document.activeElement).toBe(button("Next"));
  });

  it("does not scroll the user back into a draft after a late rejection", async () => {
    let fail!: () => void;
    render(<><Editable label="Name" onSave={() => new Promise<void>((_, reject) => { fail = reject; })} /><button>Next</button></>);
    enter("draft");
    await userEvent.setup().click(button("Save"));
    const next = button("Next");
    next.focus();
    const scroll = vi.fn();
    const previous = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");
    Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: scroll });
    try {
      await act(async () => fail());
      expect(document.activeElement).toBe(next);
      expect(scroll).not.toHaveBeenCalled();
      expect(text().value).toBe("draft");
      expect(screen.getByRole("alert")).toBeTruthy();
    } finally {
      if (previous) Object.defineProperty(Element.prototype, "scrollIntoView", previous);
      else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    }
  });
});

describe("Editable when the owner applies the value inside onSave", () => {
  function Owner({ save, change }: { save: (apply: (value: string) => void, signal: AbortSignal) => Promise<void>; change?: (value: string) => void }) {
    const [value, setValue] = useState("a");
    return <Editable label="Name" value={value} onValueChange={change} onSave={(next, _previous, signal) => save((to) => setValue(to === "next" ? next : to), signal)} />;
  }

  it("finishes the save instead of reporting a conflict", async () => {
    const change = vi.fn();
    let finish!: () => void;
    let signal!: AbortSignal;
    render(<Owner change={change} save={(apply, s) => { signal = s; apply("next"); return new Promise<void>((resolve) => { finish = resolve; }); }} />);
    enter("b");
    fireEvent.click(button("Save"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(signal.aborted).toBe(false);
    await act(async () => finish());
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("b")).toBeTruthy();
    expect(change).toHaveBeenCalledExactlyOnceWith("b");
  });

  it("offers a retry when the owner rolls an optimistic value back and rejects", async () => {
    render(<Owner save={async (apply) => { apply("next"); await Promise.resolve(); apply("a"); throw new Error("offline"); }} />);
    enter("b");
    await act(async () => { fireEvent.click(button("Save")); });
    expect(screen.getByRole("alert").textContent).toContain("Try again");
    expect(text().value).toBe("b");
    expect(text().readOnly).toBe(false);
  });
});
