import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileUpload } from "@/components/ui/file-upload";

describe("FileUpload keyboard", () => {
  it("takes focus with Tab and opens the file dialog with Enter and Space", async () => {
    const user = userEvent.setup();
    const { container } = render(<FileUpload accept=".csv" />);
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
    const onPick = vi.fn();
    input.addEventListener("click", onPick);
    await user.tab();
    const zone = screen.getByRole("button", { name: /Drop files here or click to choose/ });
    expect(document.activeElement).toBe(zone);
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it("announces a file over the limit and removes a listed file from the keyboard", async () => {
    const user = userEvent.setup();
    const onFilesChange = vi.fn();
    const { container } = render(<FileUpload accept=".csv" maxSizeMB={1} onFilesChange={onFilesChange} />);
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
    await user.upload(input, [new File(["a,b"], "orders.csv", { type: "text/csv" }), new File([new Uint8Array(2 * 1024 * 1024)], "big.csv", { type: "text/csv" })]);
    expect(screen.getByRole("alert").textContent).toContain("big.csv");
    expect(onFilesChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: "orders.csv" })]);
    await user.tab(); // drop zone
    await user.tab(); // remove button of the listed file
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove orders.csv" }));
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(onFilesChange).toHaveBeenLastCalledWith([]);
  });
});
