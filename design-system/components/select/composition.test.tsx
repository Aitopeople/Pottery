import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Select } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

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
