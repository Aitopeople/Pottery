import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { MultiValueInput, SearchField, SearchPanel, splitValues } from "@/components/ui/search-panel";

function Panel({ onSearch = vi.fn(), collapsible = false, defaultOpen }: { onSearch?: (data: FormData) => void; collapsible?: boolean; defaultOpen?: boolean }) {
  const [ids, setIds] = React.useState<string[]>([]);
  const [keyword, setKeyword] = React.useState("");
  return (
    <SearchPanel
      onSearch={onSearch}
      onReset={() => {
        setIds([]);
        setKeyword("");
      }}
      collapsible={collapsible}
      defaultOpen={defaultOpen}
      labels={{ title: "검색 조건", search: "검색", reset: "초기화" }}
    >
      <SearchField label="주문번호">
        <MultiValueInput name="ids" value={ids} onChange={setIds} max={3} labels={{ count: (n, d) => `${n}개 입력${d ? ` · 중복 ${d}개 제외` : ""}`, tooMany: (n, m) => `${n}개 중 ${m}개까지` }} />
      </SearchField>
      <SearchField label="검색어" htmlFor="kw">
        <input id="kw" name="keyword" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      </SearchField>
    </SearchPanel>
  );
}

describe("splitValues", () => {
  it("splits at commas, spaces, tabs and line breaks and leaves out blanks and repeats", () => {
    expect(splitValues(" A-1, A-2\tA-3\r\nA-2,,\n\nA-4 ")).toEqual({ values: ["A-1", "A-2", "A-3", "A-4"], duplicates: 1 });
    expect(splitValues("   ")).toEqual({ values: [], duplicates: 0 });
  });
});

describe("SearchPanel", () => {
  it("is a search landmark named by its title, and labels each condition", () => {
    render(<Panel />);
    expect(screen.getByRole("search", { name: "검색 조건" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "주문번호" }).tagName).toBe("TEXTAREA");
    expect(screen.getByRole("textbox", { name: "검색어" }).id).toBe("kw");
  });

  it("names a field with several controls as a group", () => {
    render(
      <SearchPanel>
        <SearchField label="기간">
          <input aria-label="시작일" />
          <input aria-label="종료일" />
        </SearchField>
      </SearchPanel>,
    );
    expect(screen.getByRole("group", { name: "기간" })).toBeTruthy();
  });

  it("moves through the conditions, then Search and Reset with Tab", async () => {
    const user = userEvent.setup();
    render(<Panel />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "주문번호" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "검색어" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "검색" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "초기화" }));
  });

  it("searches with Enter in a one-line input and passes the form's data, one entry per value", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<Panel onSearch={onSearch} />);
    await user.click(screen.getByRole("textbox", { name: "주문번호" }));
    await user.keyboard("A-1, A-2{Enter}A-2");
    expect(onSearch).not.toHaveBeenCalled();
    await user.click(screen.getByRole("textbox", { name: "검색어" }));
    await user.keyboard("김하늘{Enter}");
    expect(onSearch).toHaveBeenCalledTimes(1);
    const data = onSearch.mock.calls[0][0] as FormData;
    expect(data.getAll("ids")).toEqual(["A-1", "A-2"]);
    expect(data.get("keyword")).toBe("김하늘");
  });

  it("does not search on Enter while an IME composition is open", () => {
    const onSearch = vi.fn();
    render(<Panel onSearch={onSearch} />);
    const input = screen.getByRole("textbox", { name: "검색어" });
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, isComposing: true });
    input.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    const plain = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    input.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
  });

  it("searches and resets with the buttons from the keyboard", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<Panel onSearch={onSearch} />);
    const ids = screen.getByRole("textbox", { name: "주문번호" }) as HTMLTextAreaElement;
    await user.click(ids);
    await user.keyboard("A-1 A-2");
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onSearch).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "초기화" }));
    await user.keyboard(" ");
    expect(ids.value).toBe("");
  });

  it("shows and hides the conditions from the header toggle with Enter and Space", async () => {
    const user = userEvent.setup();
    render(<Panel collapsible defaultOpen={false} />);
    const toggle = screen.getByRole("button", { name: "검색 조건" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("textbox", { name: "주문번호" })).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(toggle);
    await user.keyboard("{Enter}");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("textbox", { name: "주문번호" })).toBeTruthy();
    await user.keyboard(" ");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("MultiValueInput", () => {
  it("says how many values it read and how many repeats it left out", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MultiValueInput aria-label="주문번호" onChange={onChange} />);
    const input = screen.getByRole("textbox", { name: "주문번호" });
    expect(screen.getByText("Separate values with commas, spaces or line breaks")).toBeTruthy();
    await user.click(input);
    await user.keyboard("A-1, A-2{Enter}A-1");
    expect(onChange).toHaveBeenLastCalledWith(["A-1", "A-2"]);
    expect(screen.getByText("2 values, 1 duplicate left out")).toBeTruthy();
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByText("2 values, 1 duplicate left out").id);
  });

  it("reads a pasted spreadsheet column", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MultiValueInput aria-label="주문번호" onChange={onChange} />);
    await user.click(screen.getByRole("textbox"));
    await user.paste("2026120900012\r\n2026120900013\r\n2026120800157\r\n");
    expect(onChange).toHaveBeenLastCalledWith(["2026120900012", "2026120900013", "2026120800157"]);
    expect(screen.getByText("3 values")).toBeTruthy();
  });

  it("does not report a change that adds no value, such as a separator", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MultiValueInput aria-label="주문번호" defaultValue={["A-1"]} onChange={onChange} />);
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("{End}, ");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("marks more values than max as invalid and says the limit", () => {
    render(<MultiValueInput aria-label="주문번호" value={["A", "B", "C"]} max={2} />);
    expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("3 values entered. Search up to 2 at a time")).toBeTruthy();
  });

  it("rewrites its text, one value per line, when the value is set from outside", () => {
    const { rerender } = render(<MultiValueInput aria-label="주문번호" value={["A"]} />);
    const input = screen.getByRole("textbox") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "A, B" } });
    rerender(<MultiValueInput aria-label="주문번호" value={["X", "Y"]} />);
    expect(input.value).toBe("X\nY");
    rerender(<MultiValueInput aria-label="주문번호" value={[]} />);
    expect(input.value).toBe("");
  });
});

it("keeps what was typed in uncontrolled conditions while the panel is closed", async () => {
  const user = userEvent.setup();
  render(
    <SearchPanel collapsible>
      <SearchField label="Orders"><MultiValueInput name="ids" /></SearchField>
      <SearchField label="Keyword" htmlFor="kw"><input id="kw" name="keyword" /></SearchField>
    </SearchPanel>,
  );
  await user.type(screen.getByRole("textbox", { name: "Orders" }), "A-1 A-2");
  await user.type(screen.getByRole("textbox", { name: "Keyword" }), "blue");
  const toggle = screen.getByRole("button", { name: "Search filters" });
  await user.click(toggle);
  expect(screen.queryByRole("textbox")).toBeNull();
  const data = new FormData(screen.getByRole("search") as HTMLFormElement);
  expect([data.getAll("ids"), data.get("keyword")]).toEqual([["A-1", "A-2"], "blue"]);
  await user.click(toggle);
  expect((screen.getByRole("textbox", { name: "Orders" }) as HTMLTextAreaElement).value).toBe("A-1 A-2");
  expect((screen.getByRole("textbox", { name: "Keyword" }) as HTMLInputElement).value).toBe("blue");
});
