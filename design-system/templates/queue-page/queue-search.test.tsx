import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { QueueSearch, type QueueFilters } from "./parts/QueueSearch";

it("blocks over-limit searches, then accepts exactly 100 distinct IDs", async () => {
  const user = userEvent.setup();
  const search = vi.fn();
  function Example() {
    const [value, setValue] = useState<QueueFilters>({ q: "", ids: [], basis: "", from: "", to: "" });
    return (
      <QueueSearch
        value={value}
        onChange={setValue}
        onSearch={() => search(value.ids)}
        onReset={() => setValue({ ...value, ids: [] })}
        bases={[]}
        text={{ period: "Period", ids: { label: "IDs", placeholder: "" }, keyword: { label: "Name", placeholder: "" } }}
      />
    );
  }
  render(<Example />);
  const ids = Array.from({ length: 100 }, (_, i) => String(i));
  const toggle = screen.getByRole("button", { name: "Date and IDs" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  await user.click(toggle);
  const input = screen.getByRole("textbox", { name: "IDs" });
  const submit = screen.getByRole("button", { name: "Search" });
  fireEvent.change(input, { target: { value: [...ids, "100"].join(",") } });
  await user.click(submit);
  expect(search).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(input);
  expect(input.getAttribute("aria-invalid")).toBe("true");
  fireEvent.change(input, { target: { value: [...ids, "0"].join(",") } });
  await user.click(submit);
  expect(search).toHaveBeenCalledWith(ids);
});
