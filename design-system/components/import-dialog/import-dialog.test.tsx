import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ImportDialog, type ImportResult } from "@/components/ui/import-dialog";

const csv = () =>
  new File(["request,type\nRT-1,return\n"], "returns.csv", {
    type: "text/csv",
  });
const fileInput = () =>
  document.querySelector<HTMLInputElement>(
    "[data-slot=import-dialog] input[type=file]",
  )!;

describe("ImportDialog keyboard", () => {
  it("keeps the shared dialog tokens and omits download instructions without a failure file", async () => {
    const user = userEvent.setup();
    render(<ImportDialog defaultOpen defaultFile={csv()} onImport={async () => ({ succeeded: 0, failed: 1 })} />);
    const popup = await screen.findByRole("dialog", { name: "Import" });
    expect(popup.getAttribute("data-slot")).toBe("dialog");
    expect(popup.querySelector("[data-slot=import-dialog]")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Import file" }));
    const again = await screen.findByRole("button", { name: "Import another file" });
    await waitFor(() => expect(document.activeElement).toBe(again));
    expect(screen.queryByText(/Download (the )?failed rows/)).toBeNull();
  });

  it("rejects an invalid file dropped on the page before the dialog opened", async () => {
    const user = userEvent.setup();
    const onImport = vi.fn(async () => ({ succeeded: 1, failed: 0 }));
    render(<ImportDialog defaultOpen defaultFile={new File(["x"], "orders.zip")} accept=".csv" onImport={onImport} />);
    expect((await screen.findByRole("alert")).textContent).toContain("orders.zip");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    expect(onImport).not.toHaveBeenCalled();
    await user.upload(fileInput(), csv());
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Import file" }));
    expect(onImport).toHaveBeenCalledOnce();
  });

  it("opens from the trigger, downloads the template, imports a picked file, and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onDownloadTemplate = vi.fn();
    const onImport = vi.fn(async (): Promise<ImportResult> => ({
      succeeded: 500,
      failed: 0,
    }));
    render(
      <ImportDialog
        onDownloadTemplate={onDownloadTemplate}
        accept=".xlsx,.csv"
        onImport={onImport}
      />,
    );
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Import" });
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog", { name: "Import" });
    const template = screen.getByRole("button", { name: "Download template" });
    await waitFor(() => expect(document.activeElement).toBe(template));
    await user.keyboard("{Enter}");
    expect(onDownloadTemplate).toHaveBeenCalledOnce();

    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /Drop files here/ }),
    );
    expect(fileInput().accept).toBe(".xlsx,.csv");
    expect(fileInput().multiple).toBe(false);
    await user.upload(fileInput(), csv());
    screen.getByRole("button", { name: "Import file" }).focus();
    await user.keyboard("{Enter}");
    expect(onImport).toHaveBeenCalledWith(
      expect.objectContaining({ name: "returns.csv" }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(
      await screen.findByRole("status", { name: "Imported 500 rows" }),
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

  it("asks for a file and moves focus to the drop zone", async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    render(<ImportDialog defaultOpen onImport={onImport} />);
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    expect(
      screen.getByRole("alert", { name: "Choose a file to import." }),
    ).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /Drop files here/ }),
    );
    expect(onImport).not.toHaveBeenCalled();
    await user.upload(fileInput(), csv());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("reports a partial import, downloads the failed rows, and starts over with focus on an empty drop zone", async () => {
    const user = userEvent.setup();
    const downloadFailures = vi.fn();
    render(
      <ImportDialog
        defaultOpen
        defaultFile={csv()}
        onImport={async () => ({
          succeeded: 482,
          failed: 18,
          downloadFailures,
        })}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    expect(
      await screen.findByRole("alert", {
        name: "Imported 482 rows. 18 rows weren't imported",
      }),
    ).toBeTruthy();
    const download = screen.getByRole("button", {
      name: "Download failed rows",
    });
    await waitFor(() => expect(document.activeElement).toBe(download));
    await user.keyboard("{Enter}");
    expect(downloadFailures).toHaveBeenCalledOnce();
    await user.click(
      screen.getByRole("button", { name: "Import another file" }),
    );
    const zone = screen.getByRole("button", { name: /Drop files here/ });
    await waitFor(() => expect(document.activeElement).toBe(zone));
    expect(screen.queryByText("returns.csv")).toBeNull();
  });

  it("says when no row was imported, and when the failed rows can't be downloaded", async () => {
    const user = userEvent.setup();
    render(
      <ImportDialog
        defaultOpen
        defaultFile={csv()}
        onImport={async () => ({
          succeeded: 0,
          failed: 18,
          downloadFailures: () => Promise.reject(new Error("Network")),
        })}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    expect(
      await screen.findByRole("alert", {
        name: "None of the 18 rows were imported",
      }),
    ).toBeTruthy();
    await user.click(
      screen.getByRole("button", { name: "Download failed rows" }),
    );
    expect(
      await screen.findByText("Couldn't download the failed rows. Try again."),
    ).toBeTruthy();
  });

  it("clears an unreadable file, shows the product's detail, and focuses the drop zone", async () => {
    const user = userEvent.setup();
    render(
      <ImportDialog
        defaultOpen
        defaultFile={csv()}
        onImport={async () => ({
          unreadable: true,
          detail: "Row 1 must be the template's header.",
        })}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    expect(
      await screen.findByRole("alert", { name: "Couldn't read this file" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Row 1 must be the template's header."),
    ).toBeTruthy();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: /Drop files here/ }),
      ),
    );
    expect(screen.queryByText("returns.csv")).toBeNull();
  });

  it("treats a file with no rows as nothing to import", async () => {
    const user = userEvent.setup();
    render(
      <ImportDialog
        defaultOpen
        defaultFile={csv()}
        onImport={async () => ({ succeeded: 0, failed: 0 })}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    expect(
      await screen.findByRole("alert", {
        name: "The file has no rows to import",
      }),
    ).toBeTruthy();
  });

  it("keeps the file after a failed upload and tries again", async () => {
    const user = userEvent.setup();
    const onImport = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network"))
      .mockResolvedValueOnce({ succeeded: 3, failed: 0 });
    render(
      <ImportDialog defaultOpen defaultFile={csv()} onImport={onImport} />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    expect(
      await screen.findByRole("alert", { name: "Couldn't upload the file" }),
    ).toBeTruthy();
    expect(screen.getByText("returns.csv")).toBeTruthy();
    const retry = screen.getByRole("button", { name: "Try again" });
    expect(document.activeElement).toBe(retry);
    await user.keyboard("{Enter}");
    expect(
      await screen.findByRole("status", { name: "Imported 3 rows" }),
    ).toBeTruthy();
    expect(onImport).toHaveBeenCalledTimes(2);
  });

  it("stops an upload with the signal, keeps the file, and focuses the button again", async () => {
    const user = userEvent.setup();
    let signal: AbortSignal | undefined;
    render(
      <ImportDialog
        defaultOpen
        defaultFile={csv()}
        onImport={(_file, options) => {
          signal = options.signal;
          return new Promise(() => {});
        }}
      />,
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    const busy = screen.getByRole("button", { name: "Importing…" });
    expect(document.activeElement).toBe(busy);
    expect(screen.getByText("Importing returns.csv…")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(signal?.aborted).toBe(true);
    expect(
      screen.getByRole("status", { name: /^Stopped importing/ }),
    ).toBeTruthy();
    expect(screen.getByText("returns.csv")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Import file" }),
    );
  });

  it("aborts the upload when the dialog closes with Escape", async () => {
    const user = userEvent.setup();
    let signal: AbortSignal | undefined;
    render(
      <ImportDialog
        defaultFile={csv()}
        onImport={(_file, options) => {
          signal = options.signal;
          return new Promise(() => {});
        }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Import" }));
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Import file" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(signal?.aborted).toBe(true);
  });

  it("leaves out the template step without onDownloadTemplate", async () => {
    render(
      <ImportDialog
        defaultOpen
        onImport={async () => ({ succeeded: 1, failed: 0 })}
      />,
    );
    await screen.findByRole("dialog");
    expect(
      screen.queryByRole("button", { name: "Download template" }),
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Choose the file" }),
    ).toBeTruthy();
  });
});
