import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FileUpload, validateFiles } from "@/components/ui/file-upload";

describe.each(["pick", "drop"])("FileUpload %s", (method) => {
  function submit(files: File[]) {
    const zone = screen.getByRole("button", { name: /Drop files/ });
    if (method === "drop") fireEvent.drop(zone, { dataTransfer: { files } });
    else fireEvent.change(document.querySelector("input[type=file]")!, { target: { files } });
  }

  it("keeps the last valid file on cancellation, invalid type, invalid size or multiple files", () => {
    const onFilesChange = vi.fn();
    const old = new File(["a"], "orders.csv");
    const next = new File([new Uint8Array(1024 * 1024)], "2026-12-orders.CSV");
    render(<FileUpload multiple={false} accept=".csv" maxSizeMB={1} defaultFiles={[old]} onFilesChange={onFilesChange} />);
    submit([]);
    expect(screen.queryByRole("alert")).toBeNull();
    submit([new File(["x"], "orders.csv.zip")]);
    expect(screen.getByRole("alert").textContent).toContain("orders.csv.zip");
    submit([new File([new Uint8Array(1024 * 1024 + 1)], "large.csv")]);
    expect(screen.getByRole("alert").textContent).toContain("large.csv");
    submit([old, next]);
    expect(screen.getByRole("alert").textContent).toContain("only one");
    expect(screen.getByText(old.name)).toBeTruthy();
    expect(onFilesChange).not.toHaveBeenCalled();
    submit([next]);
    expect(onFilesChange).toHaveBeenCalledExactlyOnceWith([next]);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(old.name)).toBeNull();
    expect(screen.getByText(next.name).className).toContain("wrap-anywhere");
  });

  it("checks MIME types and extensions and appends only valid files", () => {
    const onFilesChange = vi.fn();
    const old = new File(["a"], "orders.csv");
    const photo = new File(["b"], "photo.jpg", { type: "image/jpeg" });
    const pdf = new File(["c"], "scan.pdf", { type: "application/pdf" });
    const bad = new File(["d"], "scan.pdf", { type: "text/plain" });
    render(<FileUpload accept="image/*, APPLICATION/PDF, .CSV" maxSizeMB={1} onFilesChange={onFilesChange} />);
    submit([old]);
    submit([bad, photo, pdf]);
    expect(onFilesChange).toHaveBeenLastCalledWith([old, photo, pdf]);
    expect(screen.getByRole("alert").textContent).toContain("scan.pdf");
    const large = new File([new Uint8Array(1024 * 1024 + 1)], "large.csv");
    const next = new File(["e"], "next.csv");
    submit([large, next]);
    expect(onFilesChange).toHaveBeenLastCalledWith([old, photo, pdf, next]);
    expect(screen.getByRole("alert").textContent).toContain("large.csv");
  });
});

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

  it("moves focus to the next remove button, then to the drop zone, as files are removed", async () => {
    const user = userEvent.setup();
    const files = [new File(["a"], "a.csv"), new File(["b"], "b.csv"), new File(["c"], "c.csv")];
    render(<FileUpload defaultFiles={files} />);
    const remove = (name: string) => screen.getByRole("button", { name: "Remove " + name });
    expect(remove("a.csv").className).toContain("focus-visible:outline-focus");

    await user.tab(); // drop zone
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(remove("b.csv"));
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(remove("c.csv")); // the file that took its place
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(remove("a.csv")); // the last one went, so the one before it
    await user.keyboard(" ");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Drop files here/ }));
    expect(document.activeElement).not.toBe(document.body);
  });
});

describe("FileUpload disabled", () => {
  const file = new File(["a"], "a.csv");
  const cases: [string, React.ReactElement][] = [
    ["its own prop", <FileUpload key="prop" disabled defaultFiles={[file]} />],
    ["a disabled fieldset", <fieldset key="fieldset" disabled><FileUpload defaultFiles={[file]} /></fieldset>],
  ];
  it.each(cases)("takes no files, focus or removal through %s", async (_, ui) => {
    const user = userEvent.setup();
    const { container } = render(ui);
    const zone = screen.getByRole("button", { name: /Drop files/ });
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
    const onPick = vi.fn();
    input.addEventListener("click", onPick);
    const over = createEvent.dragOver(zone, { dataTransfer: { files: [] } });
    fireEvent(zone, over);
    expect(over.defaultPrevented).toBe(true); // otherwise the browser opens the dropped file
    expect(zone.hasAttribute("data-dragging")).toBe(false);
    fireEvent.drop(zone, { dataTransfer: { files: [new File(["b"], "b.csv")] } });
    fireEvent.change(input, { target: { files: [new File(["c"], "c.csv")] } });
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    await user.click(zone);
    await user.click(screen.getByRole("button", { name: "Remove a.csv" }));
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });
});

it("shows files under 1 KB in bytes", () => {
  render(<FileUpload defaultFiles={[new File([], "empty.txt"), new File(["x".repeat(300)], "small.txt"), new File(["x".repeat(2048)], "two.txt")]} />);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["empty.txt0 B", "small.txt300 B", "two.txt2 KB"]);
});

it("takes focus on mount with autoFocus, and hydrates without a mismatch", async () => {
  const { unmount } = render(<FileUpload autoFocus />);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: /Drop files/ }));
  unmount();
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(<FileUpload autoFocus />);
  const view = render(<FileUpload autoFocus />, { container, hydrate: true });
  expect(error).not.toHaveBeenCalled();
  view.unmount();
  container.remove();
  error.mockRestore();
});

describe("FileUpload in a form", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("hands every listed file to the form, blocks an empty required one, and goes back on reset", async () => {
    // jsdom has no DataTransfer, and its file inputs take only their own FileList.
    vi.stubGlobal("DataTransfer", class { files: File[] = []; items = { add: (file: File) => this.files.push(file) }; });
    const given = vi.spyOn(HTMLInputElement.prototype, "files", "set").mockImplementation(() => {});
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const user = userEvent.setup();
    const { container } = render(
      <form onSubmit={onSubmit}>
        <FileUpload name="invoice" required />
        <button>Send</button>
        <button type="reset">Clear</button>
      </form>,
    );
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).not.toHaveBeenCalled();
    const files = [new File(["a"], "a.csv"), new File(["b"], "b.csv")];
    for (const file of files) fireEvent.change(container.querySelector("input[type=file]:not([name])")!, { target: { files: [file] } });
    const last = given.mock.lastCall as unknown as [File[]];
    expect(last[0]).toEqual(files);
    expect(given.mock.instances.at(-1)).toBe(container.querySelector("input[name=invoice]"));
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    given.mockRestore();
  });

  it("changes to MB where the rounded KB would read 1024", () => {
    render(<FileUpload defaultFiles={[new File([new Uint8Array(1024 * 1024 - 100)], "a.csv")]} />);
    expect(screen.getByRole("listitem").textContent).toContain("1.0 MB");
  });
});

it("applies aggregate quotas and duplicates to existing and incoming files", () => {
  const a = new File(["aa"], "a");
  const b = new File(["b"], "b");
  const c = new File(["c"], "c");
  const batch = validateFiles([a,b,c], {files:[a],fileKey:f=>f.name,maxFiles:2});
  expect(batch.accepted.map(f=>f.name)).toEqual(["b"]);
  expect(batch.error).toBeTruthy();
  expect(validateFiles([a], {files:[b],maxTotalMB:2/1024/1024}).accepted).toEqual([]);
});

it("reports replacement and removal without changing the list callback", async () => {
  const change = vi.fn(), delta = vi.fn();
  const old = new File(["a"],"old.txt"), fresh = new File(["b"],"new.txt");
  render(<FileUpload multiple={false} defaultFiles={[old]} onFilesChange={change} onFilesDelta={delta} />);
  fireEvent.change(document.querySelector("input[type=file]")!,{target:{files:[fresh]}});
  expect(change).toHaveBeenCalledWith([fresh]);
  expect(delta).toHaveBeenCalledWith({reason:"add",files:[fresh],added:[fresh],removed:[old]});
  await userEvent.setup().click(screen.getByRole("button",{name:/Remove new/}));
  expect(delta.mock.calls.at(-1)?.[0].removed).toEqual([fresh]);
});
