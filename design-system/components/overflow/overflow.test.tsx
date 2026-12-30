import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Overflow } from "@/components/ui/overflow";

const button = (name: string) => screen.getByRole("button", { name });
const makeActions = (call: (id: string) => void) => ["A", "B", "C", "D"].map(id => ({
  id, label: id, onSelect: () => call(id), disabled: id === "C",
}));

/** Only control measured widths. Roles, menus, focus and invocation still use the real UI. */
function sizeSimulation() {
  let width = 160;
  let measure = () => {};
  const original = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function(this: Element) {
    if (this.matches('[data-slot="overflow-row"]')) return new DOMRect(0, 0, width, 40);
    if (this.closest("[inert]") && this.matches("button")) return new DOMRect(0, 0, 40, 40);
    return original.call(this);
  });
  vi.stubGlobal("ResizeObserver", class {
    constructor(private listener: () => void) {}
    observe(el: Element) { if (el.matches('[data-slot="overflow-row"]')) measure = this.listener; }
    unobserve() {}
    disconnect() {}
  });
  return (next: number) => act(() => { width = next; measure(); });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Overflow", () => {
  it("fits exactly, then transfers focus to More, keeps the hidden order and returns to a visible button", async () => {
    const user = userEvent.setup(), select = vi.fn();
    const resize = sizeSimulation();
    render(<Overflow label="Actions" actions={makeActions(select)} />);
    expect(screen.getAllByRole("button").map(b => b.textContent)).toEqual(["A", "B", "C", "D"]);
    button("D").focus();
    resize(120);
    await waitFor(() => expect(document.activeElement).toBe(button("More")));
    expect(screen.getAllByRole("button").map(b => b.textContent)).toEqual(["A", "B", "More"]);
    await user.keyboard("{Enter}");
    const menu = await screen.findByRole("menu");
    expect(menu.textContent).toBe("CD");
    await user.keyboard("{End}{Enter}");
    expect(select.mock.calls).toEqual([["D"]]);
    await waitFor(() => expect(document.activeElement).toBe(button("More")));
    resize(160);
    expect(document.activeElement).toBe(button("D"));
    await user.click(button("C"));
    expect(select).toHaveBeenCalledOnce();
  });

  it("keeps an external focus target, supports a menu-only width and never runs a measuring copy", async () => {
    const user = userEvent.setup(), select = vi.fn();
    const resize = sizeSimulation();
    render(<><button>Outside</button><Overflow label="Actions" actions={makeActions(select)} /></>);
    button("Outside").focus();
    resize(40);
    expect(document.activeElement).toBe(button("Outside"));
    expect(screen.getAllByRole("button").map(b => b.textContent)).toEqual(["Outside", "More"]);
    document.querySelectorAll<HTMLButtonElement>("[inert] button").forEach(b => b.click());
    expect(select).not.toHaveBeenCalled();
    await user.click(button("More"));
    await user.click(await screen.findByRole("menuitem", { name: "C" }));
    expect(select).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(button("More")));
  });

  it("keeps focus on an available path when the set changes at the same width", async () => {
    const actions = makeActions(vi.fn());
    const resize = sizeSimulation();
    const { rerender } = render(<Overflow label="Actions" actions={actions} />);
    resize(120);
    button("B").focus();
    rerender(<Overflow label="Actions" actions={[actions[3], actions[0], actions[1], actions[2]]} />);
    expect(document.activeElement).toBe(button("More"));
    rerender(<Overflow label="Actions" actions={actions.slice(0, 2)} />);
    expect(document.activeElement).toBe(button("B"));
    button("A").focus();
    rerender(<Overflow label="Actions" actions={actions.slice(1, 3)} />);
    expect(document.activeElement).toBe(button("B"));
  });

  it("wraps without observers and removes an empty group", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const { rerender } = render(<Overflow label="Actions" actions={makeActions(vi.fn())} />);
    expect(screen.getAllByRole("button")).toHaveLength(4);
    rerender(<Overflow label="Actions" actions={[]} />);
    expect(screen.queryByRole("group")).toBeNull();
  });
});

it("preserves caller order while giving a later command priority", async () => {
  const resize = sizeSimulation();
  const actions = makeActions(() => {}).map(action => ({ ...action, priority: action.id === "D" ? 1 : 0 }));
  render(<Overflow label="Tools" actions={actions} />);
  resize(120);
  expect(screen.getAllByRole("button").map(b => b.textContent)).toEqual(["A", "D", "More"]);
  button("More").focus();
  await userEvent.setup().keyboard("{Enter}");
  expect((await screen.findByRole("menu")).textContent).toBe("BC");
});
