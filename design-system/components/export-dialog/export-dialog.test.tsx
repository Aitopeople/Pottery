import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ExportDialog,
  type ExportColumn,
  type ExportRequest,
} from "@/components/ui/export-dialog";

const scopes = [
  { value: "page", count: 20 },
  { value: "filtered", count: 1284 },
  { value: "selected", count: 3 },
];
const columns: ExportColumn[] = [
  { key: "requestNo", label: "Request number" },
  { key: "status", label: "Status" },
  { key: "phone", label: "Phone number", personal: true },
];

function deferred() {
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<void>(
    (res, rej) => ((resolve = res), (reject = rej)),
  );
  return { promise, resolve, reject };
}

describe("ExportDialog keyboard", () => {
  it("names the radio directly from the visible scope and count and keeps the label clickable", async () => {
    const user = userEvent.setup();
    render(
      <ExportDialog
        defaultOpen
        scopes={[{ value: "page", count: 2, label: "현재 화면" }, { value: "filtered", count: 42, label: "검색 결과" }]}
        columns={columns}
        labels={{ scopeCount: (count) => `${count}건` }}
        onExport={vi.fn()}
      />,
    );
    const radio = await screen.findByRole("radio", { name: "현재 화면 2건" });
    expect(radio.getAttribute("aria-labelledby")).toBeNull();
    expect(radio.getAttribute("aria-label")).toBe("현재 화면 2건");
    await user.click(screen.getByText("검색 결과"));
    expect(screen.getByRole("radio", { name: "검색 결과 42건" }).getAttribute("aria-checked")).toBe("true");
  });

  it("opens from the trigger, picks rows with the arrow keys, exports, and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn<(r: ExportRequest) => Promise<void>>(async () => {});
    render(
      <ExportDialog scopes={scopes} columns={columns} onExport={onExport} />,
    );
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Export" });
    expect(document.activeElement).toBe(trigger);
    await user.keyboard("{Enter}");
    const popup = await screen.findByRole("dialog", { name: "Export" });
    expect(popup.getAttribute("data-slot")).toBe("dialog");
    expect(popup.querySelector("[data-slot=export-dialog]")).toBeTruthy();
    // "Selected rows" has rows, so it is picked and takes focus.
    const selected = screen.getByRole("radio", { name: /Selected rows/ });
    await waitFor(() => expect(document.activeElement).toBe(selected));
    expect(
      screen.getByRole("radio", { name: "All search results 1,284 rows" }),
    ).toBeTruthy();
    await user.keyboard("{ArrowUp}");
    expect(
      screen
        .getByRole("radio", { name: /All search results/ })
        .getAttribute("aria-checked"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "Export 1,284 rows" }),
    ).toBeTruthy();

    // Uncheck Status from the keyboard, then export.
    screen.getByRole("checkbox", { name: "Status" }).focus();
    await user.keyboard(" ");
    screen.getByRole("button", { name: "Export 1,284 rows" }).focus();
    await user.keyboard("{Enter}");
    expect(onExport).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: "filtered",
        columns: ["requestNo", "phone"],
        reason: undefined,
        password: undefined,
      }),
    );
    expect(
      await screen.findByRole("status", { name: "Exported 1,284 rows" }),
    ).toBeTruthy();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Close" }),
      ),
    );
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("asks for a reason and a password, moves focus to the first field to fix, and sends them when valid", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn<(r: ExportRequest) => Promise<void>>(async () => {});
    render(
      <ExportDialog
        defaultOpen
        scopes={scopes}
        columns={columns}
        sensitive={{ reason: true, password: true }}
        onExport={onExport}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Export 3 rows" }));
    const reason = screen.getByRole("textbox", {
      name: "Why you're exporting",
    });
    expect(document.activeElement).toBe(reason);
    expect(reason.getAttribute("aria-invalid")).toBe("true");
    expect(reason.getAttribute("aria-describedby")).toBeTruthy();
    expect(
      screen.getByText("Enter why you're exporting this data."),
    ).toBeTruthy();
    expect(onExport).not.toHaveBeenCalled();

    await user.keyboard("Pickup list for the courier");
    await user.tab();
    const password = screen.getByLabelText("File password");
    expect(document.activeElement).toBe(password);
    await user.keyboard("short");
    await user.tab();
    await user.keyboard("short");
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(password);
    expect(
      screen.getByText("Use at least 8 characters, with letters and numbers."),
    ).toBeTruthy();

    await user.clear(password);
    await user.type(password, "returns2026");
    const confirm = screen.getByLabelText("Confirm password");
    await user.clear(confirm);
    await user.type(confirm, "returns2025{Enter}");
    expect(document.activeElement).toBe(confirm);
    expect(
      screen.getByText(
        "The passwords don't match. Enter the same password again.",
      ),
    ).toBeTruthy();

    await user.clear(confirm);
    await user.type(confirm, "returns2026{Enter}");
    expect(onExport).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: "selected",
        reason: "Pickup list for the courier",
        password: "returns2026",
      }),
    );
    expect(
      await screen.findByRole("status", { name: "Exported 3 rows" }),
    ).toBeTruthy();
    expect(
      screen.getByText(/Enter the password you set when you open it/),
    ).toBeTruthy();
  });

  it("asks for personal data only while a personal column is checked", async () => {
    const user = userEvent.setup();
    render(
      <ExportDialog
        defaultOpen
        scopes={scopes}
        columns={columns}
        sensitive={{ reason: true }}
        onExport={async () => {}}
      />,
    );
    await screen.findByRole("dialog");
    expect(
      screen.getByRole("textbox", { name: "Why you're exporting" }),
    ).toBeTruthy();
    await user.click(screen.getByRole("checkbox", { name: /Phone number/ }));
    expect(
      screen.queryByRole("textbox", { name: "Why you're exporting" }),
    ).toBeNull();
  });

  it("needs at least one column", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn(async () => {});
    render(
      <ExportDialog
        defaultOpen
        scopes={scopes}
        columns={columns}
        onExport={onExport}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("checkbox", { name: "All columns" }));
    await user.click(screen.getByRole("button", { name: "Export 3 rows" }));
    expect(screen.getByText("Choose at least one column.")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("checkbox", { name: "All columns" }),
    );
    expect(onExport).not.toHaveBeenCalled();
  });

  it("keeps focus on the button while exporting, stops with the signal, and focuses the button again", async () => {
    const user = userEvent.setup();
    let signal: AbortSignal | undefined;
    const pending = deferred();
    render(
      <ExportDialog
        defaultOpen
        scopes={scopes}
        columns={columns}
        onExport={(r) => {
          signal = r.signal;
          return pending.promise;
        }}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Export 3 rows" }));
    const busy = screen.getByRole("button", { name: "Exporting…" });
    expect(document.activeElement).toBe(busy);
    expect(busy.getAttribute("aria-disabled")).toBe("true");
    expect(
      screen
        .getByRole("checkbox", { name: "Status" })
        .hasAttribute("data-disabled"),
    ).toBe(true);
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(signal?.aborted).toBe(true);
    expect(
      screen.getByRole("status", {
        name: "Stopped exporting. Export again when you're ready.",
      }),
    ).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Export 3 rows" }),
    );
  });

  it("shows a failure, keeps the choices, and tries again", async () => {
    const user = userEvent.setup();
    const onExport = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network"))
      .mockResolvedValueOnce({ download: vi.fn() });
    render(
      <ExportDialog
        defaultOpen
        scopes={scopes}
        columns={columns}
        onExport={onExport}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("checkbox", { name: "Status" }));
    await user.click(screen.getByRole("button", { name: "Export 3 rows" }));
    expect(
      await screen.findByRole("alert", { name: "Couldn't make the file" }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("checkbox", { name: "Status" })
        .getAttribute("aria-checked"),
    ).toBe("false");
    const retry = screen.getByRole("button", { name: "Try again" });
    expect(document.activeElement).toBe(retry);
    await user.keyboard("{Enter}");
    expect(onExport).toHaveBeenLastCalledWith(
      expect.objectContaining({ columns: ["requestNo", "phone"] }),
    );
    expect(
      await screen.findByRole("button", { name: "Download again" }),
    ).toBeTruthy();
  });

  it("aborts the export when the dialog closes with Escape", async () => {
    const user = userEvent.setup();
    let signal: AbortSignal | undefined;
    render(
      <ExportDialog
        scopes={scopes}
        columns={columns}
        onExport={(r) => {
          signal = r.signal;
          return new Promise(() => {});
        }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Export" }));
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Export 3 rows" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(signal?.aborted).toBe(true);
  });

  it("disables a scope with no rows and picks another", async () => {
    render(
      <ExportDialog
        defaultOpen
        scopes={[
          { value: "page", count: 20 },
          { value: "selected", count: 0 },
        ]}
        columns={columns}
        onExport={async () => {}}
      />,
    );
    await screen.findByRole("dialog");
    expect(
      screen
        .getByRole("radio", { name: /Selected rows/ })
        .hasAttribute("data-disabled"),
    ).toBe(true);
    expect(
      screen
        .getByRole("radio", { name: /This page/ })
        .getAttribute("aria-checked"),
    ).toBe("true");
  });
});

it("keeps its submit from the form it is placed in", async () => {
  const user = userEvent.setup();
  const outer = vi.fn((event: React.FormEvent) => event.preventDefault());
  const onExport = vi.fn(async () => {});
  render(
    <form onSubmit={outer}>
      <ExportDialog scopes={scopes} columns={columns} onExport={onExport} />
    </form>,
  );
  await user.click(screen.getByRole("button", { name: "Export" }));
  await screen.findByRole("dialog");
  await user.click(screen.getByRole("button", { name: "Export 3 rows" }));
  expect(onExport).toHaveBeenCalledTimes(1);
  expect(outer).not.toHaveBeenCalled();
});

it("clears a password error once the password meets the rule, and a mismatch once both match", async () => {
  const user = userEvent.setup();
  render(
    <ExportDialog defaultOpen scopes={scopes} columns={columns} sensitive={{ password: true }} onExport={async () => {}} />,
  );
  await screen.findByRole("dialog");
  const password = screen.getByLabelText("File password");
  const confirm = screen.getByLabelText("Confirm password");
  const invalid = "Use at least 8 characters, with letters and numbers.";
  await user.type(password, "short{Enter}");
  expect(screen.getByText(invalid)).toBeTruthy();
  await user.type(password, "1");
  expect(screen.getByText(invalid)).toBeTruthy();
  await user.type(password, "23");
  expect(screen.queryByText(invalid)).toBeNull();
  expect(password.getAttribute("aria-invalid")).toBeNull();

  await user.type(confirm, "short12{Enter}");
  expect(screen.getByText(/The passwords don't match/)).toBeTruthy();
  await user.type(password, "{Backspace}");
  // "short12" is too short for the rule, but the two now match.
  expect(screen.queryByText(/The passwords don't match/)).toBeNull();
});
