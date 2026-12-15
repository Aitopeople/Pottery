import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { AddressField, type AddressResult, type AddressValue } from "@/components/ui/address-field";

const results: AddressResult[] = [
  { postcode: "06236", address: "서울특별시 강남구 테헤란로 152", extra: "역삼동 737" },
  { postcode: "06164", address: "서울특별시 강남구 테헤란로 521" },
];

function Demo({ onSearch = () => Promise.resolve(results), initial = { postcode: "", address: "", detail: "" }, onChange, ...props }: { initial?: AddressValue } & Partial<React.ComponentProps<typeof AddressField>>) {
  const [value, setValue] = React.useState(initial);
  return (
    <form onSubmit={(e) => { e.preventDefault(); throw new Error("the form must not submit"); }}>
      <AddressField
        {...props}
        id="address"
        value={value}
        onChange={(v, r) => {
          setValue(v);
          onChange?.(v, r);
        }}
        onSearch={onSearch}
      />
    </form>
  );
}

const status = () => document.querySelector('[data-slot="address-field-status"]')!;

describe("AddressField keyboard", () => {
  it("finishes a selection without a postcode or detail and preserves the error target on change and cancel", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const props = { onChange, onSearch: async () => [{ address: "Harbor Walk" }] };
    const { rerender } = render(<Demo {...props} detail="hidden" required />);
    await user.type(screen.getByRole("searchbox"), "harbor{Enter}");
    await screen.findByRole("button", { name: "Harbor Walk" });
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith({ postcode: "", address: "Harbor Walk", detail: "" }, { postcode: "", address: "Harbor Walk" });
    expect(status().textContent).toBe("Selected Harbor Walk");
    expect(screen.queryByText("Postcode")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    const change = screen.getByRole("button", { name: "Change address" });
    expect(document.activeElement).toBe(change);
    expect(change.id).toBe("address");
    rerender(<Demo {...props} detail="hidden" invalid error="Choose another location" />);
    expect(document.getElementById(change.getAttribute("aria-describedby")!)?.textContent).toBe("Choose another location");
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
    expect(document.getElementById("address")).toBe(document.activeElement);
    await user.keyboard("{Tab}{Tab}{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Change address" }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("lets a required address have an optional detail while preserving the previous default", () => {
    const initial = { postcode: "94103", address: "Market Street", detail: "" };
    const { rerender } = render(<Demo required detail="optional" initial={initial} />);
    expect(screen.getByRole("textbox").hasAttribute("aria-required")).toBe(false);
    rerender(<Demo required initial={initial} />);
    expect(screen.getByRole("textbox").getAttribute("aria-required")).toBe("true");
    rerender(<Demo detail="required" initial={initial} />);
    expect(screen.getByRole("textbox").getAttribute("aria-required")).toBe("true");
  });

  it("names each search input once, including multiple instances without explicit IDs", () => {
    const props = { value: { postcode: "", address: "", detail: "" }, onChange: vi.fn(), onSearch: vi.fn() };
    render(<><AddressField {...props} /><AddressField {...props} /><AddressField {...props} id="shipping" /></>);
    const fields = screen.getAllByRole<HTMLInputElement>("searchbox", { name: "Search for an address" });
    expect(fields).toHaveLength(3);
    expect(new Set(fields.map(input => input.id)).size).toBe(3);
    expect(fields[2].id).toBe("shipping");
    for (const input of fields) {
      expect(input.labels).toHaveLength(1);
      expect(input.labels?.[0].htmlFor).toBe(input.id);
      expect(input.hasAttribute("aria-labelledby")).toBe(false);
      expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toBe("Street, building or postcode");
    }
  });

  it("removes old results on edit and ignores a late reply after an empty search", async () => {
    const user = userEvent.setup();
    let reply!: (rows: AddressResult[]) => void;
    const search = vi.fn().mockResolvedValueOnce(results).mockImplementation(() => new Promise<AddressResult[]>((resolve) => { reply = resolve; }));
    render(<Demo onSearch={search} />);
    const box = screen.getByRole("searchbox");
    await user.type(box, "Road{Enter}");
    expect(await screen.findByRole("list")).toBeTruthy();
    await user.type(box, "s");
    expect(screen.queryByRole("list")).toBeNull();
    await user.keyboard("{Enter}");
    await user.clear(box);
    await user.keyboard("{Enter}");
    await act(async () => reply(results));
    expect(status().textContent).toBe("Enter a street, building or postcode to search.");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("searches on Enter without submitting the form, picks with the arrows and Enter, then focuses the detail", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn(() => Promise.resolve(results));
    const onChange = vi.fn();
    render(<Demo onSearch={onSearch} onChange={onChange} />);
    await user.tab();
    const box = screen.getByRole("searchbox", { name: "Search for an address" });
    expect(document.activeElement).toBe(box);
    expect(box.id).toBe("address");
    await user.keyboard("테헤란로{Enter}");
    expect(onSearch).toHaveBeenCalledWith("테헤란로");
    const list = await screen.findByRole("list", { name: "Addresses found" });
    expect(status().textContent).toBe("2 addresses found");
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement?.textContent).toContain("테헤란로 152");
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement?.textContent).toContain("테헤란로 521");
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(document.activeElement).toBe(box);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(list.isConnected).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith({ postcode: "06236", address: "서울특별시 강남구 테헤란로 152", detail: "" }, results[0]);
    const detail = screen.getByRole("textbox", { name: "Detail address" });
    expect(document.activeElement).toBe(detail);
    expect(detail.id).toBe("address");
    expect(status().textContent).toBe("Selected 06236 서울특별시 강남구 테헤란로 152");
    await user.keyboard("12층");
    expect(onChange).toHaveBeenLastCalledWith({ postcode: "06236", address: "서울특별시 강남구 테헤란로 152", detail: "12층" }, undefined);
  });

  it("does not search on the Enter that ends an IME composition", async () => {
    const onSearch = vi.fn(() => Promise.resolve(results));
    render(<Demo onSearch={onSearch} />);
    const box = screen.getByRole("searchbox");
    fireEvent.change(box, { target: { value: "테헤란" } });
    fireEvent.keyDown(box, { key: "Enter", isComposing: true });
    fireEvent.keyDown(box, { key: "Enter", keyCode: 229 });
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("changes a picked address and can keep the old one", async () => {
    const user = userEvent.setup();
    render(<Demo initial={{ postcode: "06236", address: "서울특별시 강남구 테헤란로 152", detail: "12층" }} />);
    await user.click(screen.getByRole("button", { name: "Change address" }));
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Keep current address" }));
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Change address" }));
    expect((screen.getByRole("textbox", { name: "Detail address" }) as HTMLInputElement).value).toBe("12층");
  });
});

describe("AddressField states", () => {
  it("asks for a query instead of searching an empty box", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn(() => Promise.resolve(results));
    render(<Demo onSearch={onSearch} />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(onSearch).not.toHaveBeenCalled();
    expect(status().textContent).toBe("Enter a street, building or postcode to search.");
  });

  it("says searching, then no results with what to try", async () => {
    const user = userEvent.setup();
    let answer: (r: AddressResult[]) => void = () => undefined;
    render(<Demo onSearch={() => new Promise((resolve) => (answer = resolve))} />);
    await user.type(screen.getByRole("searchbox"), "없는길{Enter}");
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(screen.getByRole("button", { name: "Search" }).getAttribute("aria-busy")).toBe("true");
    expect(status().textContent).toBe("Searching…");
    answer([]);
    await waitFor(() => expect(status().textContent).toMatch(/^No addresses found/));
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows a failed search and searches again from Try again", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn().mockRejectedValueOnce(new Error("timeout")).mockResolvedValueOnce(results);
    render(<Demo onSearch={onSearch} />);
    await user.type(screen.getByRole("searchbox"), "테헤란로{Enter}");
    await screen.findByText("Couldn't search for addresses. Try again.");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
    expect(onSearch).toHaveBeenLastCalledWith("테헤란로");
    expect(await screen.findByRole("list", { name: "Addresses found" })).toBeTruthy();
  });

  it("ignores an answer that arrives after a newer search", async () => {
    const user = userEvent.setup();
    const answers: ((r: AddressResult[]) => void)[] = [];
    render(<Demo onSearch={() => new Promise((resolve) => answers.push(resolve))} />);
    const box = screen.getByRole("searchbox");
    await user.type(box, "a{Enter}");
    await user.type(box, "b{Enter}");
    answers[1]([results[1]]);
    await screen.findByText("테헤란로 521", { exact: false });
    answers[0](results);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText("테헤란로 152", { exact: false })).toBeNull();
  });

  it("shows a form error under the control that needs input next, and the labels' words", () => {
    render(<AddressField value={{ postcode: "", address: "", detail: "" }} onChange={() => undefined} onSearch={() => Promise.resolve([])} invalid error="주소를 검색해서 골라 주세요" labels={{ legend: "주소", search: "주소 검색" }} />);
    expect(screen.getByRole("group", { name: "주소" })).toBeTruthy();
    const box = screen.getByRole("searchbox", { name: "주소 검색" });
    expect(box.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("주소를 검색해서 골라 주세요")).toBeTruthy();
  });

  it("discards results that arrive after access is withdrawn", async () => {
    let finish!: (rows: AddressResult[]) => void;
    const props = { value: { postcode: "", address: "", detail: "" }, onChange: vi.fn(),
      onSearch: () => new Promise<AddressResult[]>(resolve => { finish = resolve; }) };
    const view = render(<AddressField {...props} />);
    await userEvent.setup().type(screen.getByRole("searchbox"), "road{Enter}");
    view.rerender(<AddressField {...props} disabled />);
    await act(async () => finish(results));
    view.rerender(<AddressField {...props} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("disables every control", () => {
    render(<AddressField disabled value={{ postcode: "06236", address: "서울특별시 강남구 테헤란로 152", detail: "" }} onChange={() => undefined} onSearch={() => Promise.resolve([])} />);
    expect((screen.getByRole("group") as HTMLFieldSetElement).disabled).toBe(true);
  });
});
