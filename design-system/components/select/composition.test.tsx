import { act, render, renderHook, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useExportFlow } from "@/components/ui/export-dialog";
import { useImportFlow } from "@/components/ui/import-dialog";
import { Select } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

it("validates export fields and prevents repeated requests outside a dialog", async () => {
  const onExport = vi.fn(async () => undefined);
  const { result } = renderHook(() => useExportFlow({
    scopes: [{ value: "page", count: 1 }], columns: [{ key: "id", label: "ID" }],
    sensitive: { reason: true }, onExport,
  }));
  await act(() => result.current.submit());
  expect(result.current.errors.reason).toBeTruthy();
  expect(onExport).not.toHaveBeenCalled();
  act(() => result.current.setReason("report"));
  await act(async () => { await Promise.all([result.current.submit(), result.current.submit()]); });
  expect(onExport).toHaveBeenCalledTimes(1);
  expect(result.current.phase.name).toBe("done");
});

it("lets an independent upload panel stop a pending request", async () => {
  const onImport = vi.fn(async () => ({ succeeded: 1, failed: 0 }));
  const { result } = renderHook(() => useImportFlow({ onImport, accept: ".csv" }));
  act(() => result.current.chooseFile(new File(["id"], "data.csv")));
  await act(async () => {
    const pending = result.current.submit();
    result.current.stop();
    await pending;
  });
  expect(onImport).toHaveBeenCalledTimes(1);
  expect(result.current.phase).toMatchObject({ name: "pick", notice: "stopped" });
});

it.each([Select, Combobox])("accepts visual option content while preserving the option role", async (Control) => {
  render(<Control aria-label="Status" defaultOpen options={[{ value: "ok", label: "Ready" }]}
    renderOption={option => <strong>{option.label}</strong>} />);
  expect((await screen.findByRole("option")).querySelector("strong")?.textContent).toBe("Ready");
});

it("retains native and composite behavior without default visual classes", () => {
  const { container } = render(<>
    <Switch defaultChecked unstyled classNames={{ thumb: "my-thumb" }} />
    <Checkbox defaultChecked unstyled classNames={{ indicator: "my-indicator" }} />
    <NativeSelect unstyled classNames={{ control: "my-select" }}><option>One</option></NativeSelect>
    <Textarea unstyled className="notes" />
  </>);
  expect(container.querySelector(".my-thumb")).toBeTruthy();
  expect(container.querySelector(".my-indicator")).toBeTruthy();
  expect(screen.getByRole("combobox").className).toBe("my-select");
  expect(screen.getByRole("textbox").className).toBe("notes");
});
