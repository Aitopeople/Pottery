import { fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "@/components/ui/combobox";

const carriers = [
  { label: "CJ", value: "cj" },
  { label: "Hanjin", value: "hanjin" },
  { label: "Lotte", value: "lotte" },
];

const highlighted = () => screen.queryAllByRole("option").find((o) => o.hasAttribute("data-highlighted"));

describe("Combobox keyboard", () => {
  it("opens with ArrowDown, moves the highlight while focus stays in the input, and picks with Enter", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox options={carriers} aria-label="Carrier" onValueChange={onValueChange} />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "Carrier" }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    await user.keyboard("{ArrowDown}");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(highlighted()?.textContent).toBe("CJ");
    await user.keyboard("{ArrowDown}");
    expect(highlighted()?.textContent).toBe("Hanjin");
    expect(input.getAttribute("aria-activedescendant")).toBe(highlighted()?.id);
    expect(document.activeElement).toBe(input);
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(carriers[1]);
    expect(input.value).toBe("Hanjin");
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });

  it("filters as you type, shows the empty text, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<Combobox options={carriers} aria-label="Carrier" emptyText="No match" />);
    await user.tab();
    await user.keyboard("lo");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Lotte"]);
    await user.keyboard("x");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No match")).toBeTruthy();
    const input = screen.getByRole("combobox", { name: "Carrier" });
    await user.keyboard("{Escape}");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(input);
  });

  it("keeps the list button out of the Tab order and skips a disabled combobox", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Combobox options={carriers} aria-label="On" />
        <Combobox options={carriers} aria-label="Off" disabled />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "On" }));
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });
});

describe("Combobox IME", () => {
  it("does not pick the highlighted option with the Enter that commits a composition", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox options={carriers} aria-label="Carrier" onValueChange={onValueChange} />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "Carrier" }) as HTMLInputElement;
    await user.keyboard("{ArrowDown}");
    expect(highlighted()?.textContent).toBe("CJ");
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(carriers[0]);
  });
});

// While the list is open Base UI hides what was outside it from screen readers, chips included.
const chips = () => screen.queryAllByRole("button", { name: /^Remove /, hidden: true }).map((b) => b.getAttribute("aria-label")!.replace("Remove ", ""));

describe("Combobox multiple", () => {
  it("lets a long chip wrap and keeps its remove button accessible", async () => {
    const user = userEvent.setup();
    const label = "한국어로작성한긴운송업체이름";
    render(<Combobox multiple options={[{ value: "a", label }]} aria-label="Carriers" defaultValue={["a"]} />);
    expect(screen.getByText(label).classList.contains("wrap-anywhere")).toBe(true);
    const remove = screen.getByRole("button", { name: "Remove " + label });
    expect(remove.classList.contains("size-(--spacing-lg)")).toBe(true);
    await user.click(remove);
    expect(chips()).toEqual([]);
  });

  it("picks several options with Enter, keeps the list open, and shows each as a chip", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox multiple options={carriers} aria-label="Carriers" onValueChange={onValueChange} />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "Carriers" });
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["cj"]);
    expect(input.getAttribute("aria-expanded")).toBe("true");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["cj", "hanjin"]);
    expect(chips()).toEqual(["CJ", "Hanjin"]);
    expect(screen.getByRole("toolbar", { name: "Selected" })).toBeTruthy();
    expect(input.getAttribute("aria-description")).toMatch(/^2 selected/);
    expect(document.activeElement).toBe(input);
  });

  it("removes the last chip with Backspace in the empty input", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox multiple options={carriers} aria-label="Carriers" defaultValue={["cj", "lotte"]} onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard("{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith(["cj"]);
    expect(chips()).toEqual(["CJ"]);
  });

  it("reaches the chips with ArrowLeft from the start of the input and removes one with Delete", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox multiple options={carriers} aria-label="Carriers" defaultValue={["cj", "hanjin", "lotte"]} onValueChange={onValueChange} />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "Carriers" });
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement?.textContent).toBe("Lotte");
    expect(document.activeElement?.getAttribute("aria-description")).toBe("Press Backspace or Delete to remove");
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement?.textContent).toBe("Hanjin");
    await user.keyboard("{Delete}");
    expect(onValueChange).toHaveBeenLastCalledWith(["cj", "lotte"]);
    expect(chips()).toEqual(["CJ", "Lotte"]);
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(document.activeElement).toBe(input);
  });

  it("follows a controlled value and keeps the chips in the order they were picked", async () => {
    function Controlled() {
      const [value, setValue] = React.useState(["lotte"]);
      return <Combobox multiple options={carriers} aria-label="Carriers" value={value} onValueChange={setValue} />;
    }
    const user = userEvent.setup();
    render(<Controlled />);
    await user.tab();
    await user.keyboard("{ArrowDown}");
    // Opening highlights the chosen option; Enter on it would remove it again.
    expect(highlighted()?.textContent).toBe("Lotte");
    await user.keyboard("{ArrowUp}{ArrowUp}{Enter}");
    expect(chips()).toEqual(["Lotte", "CJ"]);
  });

  it("does not pick with the Enter that commits a composition", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox multiple options={carriers} aria-label="Carriers" onValueChange={onValueChange} />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "Carriers" });
    await user.keyboard("{ArrowDown}");
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("Combobox values outside the options", () => {
  it("keeps a chosen value that is not in options when another is picked, and lets it be removed", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox multiple options={carriers} aria-label="Carriers" defaultValue={["cj", "gone"]} onValueChange={onValueChange} />);
    expect(chips()).toEqual(["CJ", "gone"]);
    await user.click(screen.getByRole("combobox", { name: "Carriers" }));
    await user.click(await screen.findByRole("option", { name: "Lotte" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["cj", "gone", "lotte"]);
    await user.keyboard("{Backspace}{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith(["cj"]);
  });

  it("keeps the label of a chosen option after a server search replaces the options", () => {
    const view = (options: typeof carriers) => <Combobox multiple options={options} aria-label="Carriers" value={["cj"]} />;
    const { rerender } = render(view(carriers));
    rerender(view([{ label: "Lotte", value: "lotte" }]));
    expect(chips()).toEqual(["CJ"]);
  });
});

describe("Combobox server search", () => {
  it.each([false, true])("reports the typed text and shows options as given with filter={false} (multiple: %s)", async (multiple) => {
    const user = userEvent.setup();
    const onInputValueChange = vi.fn();
    render(<Combobox multiple={multiple as true} options={carriers} aria-label="Carrier" filter={false} onInputValueChange={onInputValueChange} />);
    expect(onInputValueChange).not.toHaveBeenCalled();
    await user.type(screen.getByRole("combobox", { name: "Carrier" }), "04");
    expect(onInputValueChange.mock.calls).toEqual([["0"], ["04"]]);
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("only forwards a controlled pick to search once the owner accepts it", async () => {
    const user = userEvent.setup();
    const onInputValueChange = vi.fn();
    const onValueChange = vi.fn();
    const view = (value: (typeof carriers)[number]) => (
      <Combobox options={carriers} aria-label="Carrier" value={value} onValueChange={onValueChange}
        onInputValueChange={onInputValueChange} />
    );
    const { rerender } = render(view(carriers[0]));
    const input = screen.getByRole("combobox") as HTMLInputElement;
    await user.click(input);
    await user.click(await screen.findByRole("option", { name: "Lotte" }));
    expect(onValueChange).toHaveBeenLastCalledWith(carriers[2]);
    expect(onInputValueChange).not.toHaveBeenCalledWith("Lotte");
    expect(input.value).toBe("CJ");
    rerender(view(carriers[2]));
    expect(input.value).toBe("Lotte");
    expect(onInputValueChange).toHaveBeenLastCalledWith("Lotte");
  });

  it("follows a controlled single value, including null, and stays put when the owner ignores a pick", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const view = (value: (typeof carriers)[number] | null) => <Combobox options={carriers} aria-label="Carrier" value={value} onValueChange={onValueChange} />;
    const { rerender } = render(view(carriers[0]));
    const input = screen.getByRole("combobox", { name: "Carrier" }) as HTMLInputElement;
    expect(input.value).toBe("CJ");
    await user.click(input);
    await user.click(await screen.findByRole("option", { name: "Lotte" }));
    expect(onValueChange).toHaveBeenLastCalledWith(carriers[2]);
    await user.click(input);
    expect((await screen.findByRole("option", { name: "CJ" })).getAttribute("aria-selected")).toBe("true");
    await user.keyboard("{Escape}");
    rerender(view(carriers[1]));
    expect(input.value).toBe("Hanjin");
    rerender(view(null));
    expect(input.value).toBe("");
  });
});

describe("Combobox in a form", () => {
  const cities = [{ label: "서울", value: "seoul" }, { label: "부산", value: "busan" }];
  const entries = () => new FormData(document.querySelector("form")!).getAll("city");

  it("submits the chosen value, or each of them with multiple", () => {
    const { rerender } = render(<form><Combobox options={cities} name="city" defaultValue={cities[1]} aria-label="City" /></form>);
    expect(entries()).toEqual(["busan"]);
    rerender(<form><Combobox key="m" multiple options={cities} name="city" defaultValue={["seoul", "busan"]} aria-label="City" /></form>);
    expect(entries()).toEqual(["seoul", "busan"]);
  });

  it("stops the submit while a required one is empty", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const form = (multiple: boolean, filled: boolean) => (
      <form onSubmit={onSubmit}>
        {multiple
          ? <Combobox key={"m" + filled} multiple options={cities} name="city" required defaultValue={filled ? ["seoul"] : []} aria-label="City" />
          : <Combobox key={"s" + filled} options={cities} name="city" required defaultValue={filled ? cities[0] : null} aria-label="City" />}
        <button>Send</button>
      </form>
    );
    const { rerender } = render(form(false, false));
    for (const multiple of [false, true]) {
      rerender(form(multiple, false));
      onSubmit.mockClear();
      await user.click(screen.getByRole("button", { name: "Send" }));
      expect(onSubmit).not.toHaveBeenCalled();
      rerender(form(multiple, true));
      await user.click(screen.getByRole("button", { name: "Send" }));
      expect(onSubmit).toHaveBeenCalledOnce();
    }
  });
});

it("exposes portal slots without requiring descendant selectors", async () => {
  render(<Combobox options={carriers} aria-label="Choice" unstyled defaultOpen classNames={{ popup: "surface", item: "choice" }} />);
  const [option] = await screen.findAllByRole("option");
  expect(option.className).toBe("choice");
  expect(option.closest(".surface")).toBeTruthy();
});

it("forgets the label of a removed value after the result set changes", () => {
  const view = (value: string[], options: typeof carriers) => <Combobox multiple options={options} value={value} aria-label="Choose" />;
  const { rerender } = render(view(["cj"], carriers));
  rerender(view([], []));
  rerender(view(["cj"], []));
  expect(chips()).toEqual(["cj"]);
});

it("keeps filtered groups, disabled choices and a compact summary independent", async () => {
  const user = userEvent.setup();
  render(<Combobox multiple defaultValue={["b"]} aria-label="Choose" renderSummary={items => items.length + " chosen"}
    options={[{ value:"a", label:"A", group:"Group", disabled:true }, {value:"b", label:"B", group:"Group"}]} />);
  expect(screen.getByText("1 chosen")).toBeTruthy();
  await user.click(screen.getByRole("combobox"));
  expect(await screen.findByText("Group")).toBeTruthy();
  expect(screen.getByRole("option", {name:"A"}).getAttribute("aria-disabled")).toBe("true");
  expect(chips()).toEqual(["B"]);
});

it("promotes selected options without mutating source order", async () => {
  render(<Combobox aria-label="Carrier" options={carriers} multiple value={["lotte"]} selectionOrder="first" defaultOpen />);
  expect((await screen.findAllByRole("option"))[0].textContent).toContain("Lotte");
  expect(carriers[0].value).toBe("cj");
});
