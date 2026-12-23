import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { createFormat, formatMoney } from "@/lib/format";
import { displayAmount, sumValues } from "./parts/GroupedRecords";
import { InvoiceGroups } from "./parts/InvoiceGroups";
import { TimeSheet, type SaveTime } from "./parts/TimeSheet";

const f = createFormat();
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const edit = () => button("Edit A-01");
const minutes = () => screen.getByLabelText("Minutes") as HTMLInputElement;
const change = (value: string) => fireEvent.change(minutes(), { target: { value } });
afterEach(() => {
  history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

it("keeps missing, restricted and zero amounts distinct even in mixed groups", () => {
  expect(displayAmount(f, sumValues([0]), formatMoney)).toBe(formatMoney(0));
  expect(displayAmount(f, sumValues([12000, null]), formatMoney)).toBe("Unavailable");
  expect(displayAmount(f, sumValues([null, "restricted", 5000]), formatMoney)).toBe("Restricted");
});

it("totals unpaid invoices across pages and keeps the active row on return", async () => {
  vi.stubGlobal("scrollTo", vi.fn());
  const user = userEvent.setup();
  render(<InvoiceGroups />);
  const totals = (count: number, all: number, page: number) => {
    const summary = screen.getByRole("status").textContent;
    expect(summary).toContain(`Total (${count}) · ${formatMoney(all)}`);
    expect(summary).toContain(`This page · ${formatMoney(page)}`);
  };
  totals(4, 32000, 20000);
  await user.click(screen.getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: "Unpaid" }));
  totals(3, 25000, 20000);
  const group = button(`Overdue (2) · ${formatMoney(13000)}`);
  await user.click(group);
  expect(screen.queryByText("INV-002")).toBeNull();
  totals(3, 25000, 20000);
  await user.click(button("INV-001"));
  expect(screen.queryByRole("button", { name: "Next: INV-002" })).toBeNull();
  await user.click(button("Back to list"));
  await waitFor(() => expect(document.activeElement).toBe(button("INV-001")));
  await user.click(group);
  await user.click(button("Next page"));
  totals(3, 25000, 5000);
  const url = location.href;
  await user.click(button("INV-003"));
  await user.click(button("Back to list"));
  await waitFor(() => expect(document.activeElement).toBe(button("INV-003")));
  expect(location.href).toBe(url);
  totals(3, 25000, 5000);
  await user.click(button("Amount descending"));
  totals(3, 25000, 13000);
  await user.type(screen.getByRole("searchbox"), "INV-002");
  totals(1, 8000, 8000);
  await user.type(screen.getByRole("searchbox"), "x");
  totals(0, 0, 0);
  expect(screen.getByText(/No results/)).toBeTruthy();
});

it("preserves a failed draft and applies a confirmed change exactly once", async () => {
  const user = userEvent.setup();
  let reject!: () => void;
  const save = vi.fn<SaveTime>().mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }))
    .mockImplementation(async row => ({ status: "saved", row }));
  render(<TimeSheet save={save} />);
  expect(screen.queryByRole("button", { name: "Edit B-01" })).toBeNull();
  await user.click(edit());
  expect(document.activeElement).toBe(minutes());
  change("50");
  await user.clear(screen.getByLabelText("Assignee"));
  await user.type(screen.getByLabelText("Assignee"), "Design team");
  await user.click(button("Save"));
  fireEvent.submit(screen.getByRole("form"));
  await user.keyboard("{Escape}");
  expect(save).toHaveBeenCalledTimes(1);
  expect(button("Project B").hasAttribute("disabled")).toBe(true);
  await act(async () => reject());
  expect(minutes().value).toBe("50");
  expect(document.activeElement).toBe(screen.getByRole("alert"));
  expect(screen.getByText(/135 min/)).toBeTruthy();
  await user.click(button("Retry"));
  expect(screen.getByText(/155 min/)).toBeTruthy();
  expect(screen.getByText("Design team")).toBeTruthy();
  expect(document.activeElement).toBe(edit());
  await user.click(button("Project A"));
  expect(screen.getByText("Total (2) · 95 min")).toBeTruthy();
  expect(save).toHaveBeenCalledTimes(2);
});

it("keeps a failed draft available to copy when retry loses edit access", async () => {
  const user = userEvent.setup();
  const save = vi.fn<SaveTime>().mockRejectedValueOnce(new Error("No response"))
    .mockResolvedValueOnce({ status: "forbidden" });
  render(<TimeSheet save={save} />);
  await user.click(edit());
  change("50");
  const owner = screen.getByLabelText("Assignee") as HTMLInputElement;
  await user.clear(owner);
  await user.type(owner, "Design team");
  await user.click(button("Save"));
  expect(save).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Changes saved.")).toBeNull();
  await user.click(button("Retry"));
  expect(save).toHaveBeenCalledTimes(2);
  expect(save.mock.calls[1][0]).toEqual(save.mock.calls[0][0]);
  expect(minutes().value).toBe("50");
  expect(owner.value).toBe("Design team");
  expect(owner.readOnly).toBe(true);
  expect(document.activeElement).toBe(screen.getByRole("alert"));
  expect(screen.queryByRole("button", { name: /Save|Retry/ })).toBeNull();
  await user.click(button("Close"));
  expect(screen.queryByText("Changes saved.")).toBeNull();
  expect(screen.getByText("30 min")).toBeTruthy();
  expect(document.activeElement?.textContent).toBe("Read only");
});

it("shows the confirmed values when a successful save also makes the row read-only", async () => {
  const user = userEvent.setup();
  const save = vi.fn<SaveTime>(async row => ({
    status: "saved", row: { ...row, minutes: 55, owner: "Design team", revision: 2, readOnly: true },
  }));
  render(<TimeSheet save={save} />);
  await user.click(edit());
  change("50");
  await user.click(button("Save"));
  expect(save).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Changes saved.")).toBeTruthy();
  expect(screen.getByText("Design team")).toBeTruthy();
  expect(screen.getByText("55 min")).toBeTruthy();
  expect(screen.getByText("Total (3) · 160 min")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Edit A-01" })).toBeNull();
  expect(document.activeElement?.textContent).toBe("Read only");
});

it("rejects a saved result for another row and cancels without another call", async () => {
  const user = userEvent.setup();
  const save = vi.fn<SaveTime>(async row => ({ status: "saved", row: { ...row, id: "A-02" } }));
  render(<TimeSheet save={save} />);
  await user.click(edit());
  change("50");
  await user.click(button("Save"));
  expect(document.activeElement).toBe(screen.getByRole("alert"));
  expect(minutes().value).toBe("50");
  expect(screen.queryByText("Changes saved.")).toBeNull();
  await user.click(button("Cancel"));
  expect(save).toHaveBeenCalledTimes(1);
  expect(screen.getByText("30 min")).toBeTruthy();
  expect(screen.getByText("45 min")).toBeTruthy();
  expect(screen.getByText("Total (3) · 135 min")).toBeTruthy();
  expect(document.activeElement).toBe(edit());
});

it("validates both inputs, cancels with Escape and accepts zero", async () => {
  const user = userEvent.setup();
  render(<TimeSheet />);
  await user.click(edit());
  for (const value of ["", "-1", "1.5", "1441"]) {
    change(value);
    await user.click(button("Save"));
    expect(document.activeElement).toBe(minutes());
    expect(minutes().getAttribute("aria-invalid")).toBe("true");
  }
  change("0");
  await user.clear(screen.getByLabelText("Assignee"));
  await user.click(button("Save"));
  expect(document.activeElement).toBe(screen.getByLabelText("Assignee"));
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(edit());
  expect(screen.getByText("30 min")).toBeTruthy();
  await user.click(edit());
  change("0");
  await user.keyboard("{Enter}");
  expect(await screen.findByText("0 min")).toBeTruthy();
});

it.each(["Keep latest", "Save my edits"])("compares a revision conflict before %s", async action => {
  const user = userEvent.setup();
  const save = vi.fn<SaveTime>().mockImplementationOnce(async row =>
    ({ status: "conflict", row: { ...row, minutes: 40, owner: "Research", revision: 2 } }))
    .mockImplementation(async row => ({ status: "saved", row }));
  render(<TimeSheet save={save} />);
  await user.click(edit());
  change("50");
  await user.click(button("Save"));
  expect(screen.getByRole("alert").textContent).toContain("Research · 40 min");
  expect(minutes().value).toBe("50");
  expect(screen.getByText(/145 min/)).toBeTruthy();
  await user.click(button(action));
  if (action === "Save my edits") {
    expect(save.mock.calls[1][0]).toMatchObject({ minutes: 50, owner: "Studio", revision: 2 });
    expect(screen.getByText(/155 min/)).toBeTruthy();
  } else {
    expect(save).toHaveBeenCalledTimes(1);
    expect(screen.getByText("40 min")).toBeTruthy();
  }
  expect(document.activeElement).toBe(edit());
});

it.each(["forbidden", "conflict"] as const)("keeps both edits for copying after a delayed read-only %s", async status => {
  const user = userEvent.setup();
  let respond!: () => void;
  const save = vi.fn<SaveTime>(row => new Promise(resolve => {
    respond = () => resolve(status === "forbidden" ? { status } : {
      status, row: { ...row, minutes: 40, owner: "Research", revision: 2, readOnly: true },
    });
  }));
  render(<TimeSheet save={save} />);
  await user.click(edit());
  change("50");
  const owner = screen.getByLabelText("Assignee") as HTMLInputElement;
  await user.clear(owner);
  await user.type(owner, "기획팀{Enter}");
  const form = screen.getByRole("form");
  fireEvent.submit(form);
  await user.keyboard("{Escape}");
  expect(form.getAttribute("aria-busy")).toBe("true");
  await act(async () => respond());
  expect(form.getAttribute("aria-busy")).toBe("false");
  expect(document.activeElement).toBe(screen.getByRole("alert"));
  expect(screen.getByRole("alert").textContent).toContain("Copy");
  expect(minutes().value).toBe("50");
  expect(minutes().readOnly).toBe(true);
  expect(owner.value).toBe("기획팀");
  expect(owner.readOnly).toBe(true);
  expect(screen.queryByRole("button", { name: /Save|Retry/ })).toBeNull();
  fireEvent.submit(form);
  expect(save).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Changes saved.")).toBeNull();
  expect(screen.getByText(status === "forbidden" ? /135 min/ : /145 min/)).toBeTruthy();
  if (status === "forbidden") await user.click(button("Close"));
  else await user.keyboard("{Escape}");
  expect(screen.queryByRole("form")).toBeNull();
  const entry = screen.getByText("A-01").closest("li")!;
  expect(entry.textContent).toContain(status === "forbidden" ? "Studio" : "Research");
  expect(entry.contains(document.activeElement)).toBe(true);
  expect(screen.queryByRole("button", { name: "Edit A-01" })).toBeNull();
  expect(document.activeElement?.textContent).toBe("Read only");
});
