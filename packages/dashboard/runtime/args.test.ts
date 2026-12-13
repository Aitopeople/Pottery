import { expect, it } from "vitest";
import { storyControls } from "./args.js";

it("never creates inputs for absent, mixed or complex values, even after an override", () => {
  const Default = { args: { presets: "default", labels: undefined, disabled: false } };
  const Other = { args: { presets: [{}], selected: ["A"], labels: {}, onRemove() {} } };
  const mod = { Default, Other };
  const { args, controls } = storyControls(mod, Default, { presets: "month", selected: "A", onRemove: "remove", disabled: true });
  expect(controls.map((c: { key: string }) => c.key)).toEqual(["disabled"]);
  expect(args).toEqual({ ...Default.args, disabled: true });
  expect(storyControls(mod, Other, { onRemove: "x" }).args.onRemove).toBe(Other.args.onRemove);
});

it("ignores fixed comparisons and restricts edits to declared choices and bounds", () => {
  const meta = { args: { size: "sm", step: 2, children: "Save" }, argTypes: {
    size: { options: ["sm", "md"] }, step: { control: { type: "number", min: 1, max: 4 } },
  } };
  const mod = { default: meta };
  expect(storyControls(mod, { render: () => null }).controls).toEqual([]);
  expect(storyControls(mod, {}, { step: -1, size: "huge" }).args).toEqual(meta.args);
  const changed = storyControls(mod, {}, { step: 4, size: "md" });
  expect(changed.controls[0]).toMatchObject({ initial: "sm", value: "md", type: "select" });
  expect(changed.args.step).toBe(4);
  expect(storyControls(mod, {}, {}).args).toEqual(meta.args);
});
