import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
type FlowName = string | RegExp;
export type Step =
  | { click: { role: string; name: FlowName } }
  | { fill: { label: FlowName; value: string } }
  | { select: { label: FlowName; option: FlowName } }
  | { press: string }
  | { waitFor: { role: string; name: FlowName } };
const matcher = (name: FlowName) => (typeof name === "string" ? new RegExp(escape(name), "i") : name);
const found = { timeout: 3000 };

export async function play(steps: Step[]) {
  const user = userEvent.setup();
  for (const step of steps) {
    if ("click" in step) await user.click(await screen.findByRole(step.click.role, { name: matcher(step.click.name) }, found));
    else if ("fill" in step) {
      const field = await screen.findByLabelText(matcher(step.fill.label), undefined, found);
      await user.clear(field);
      await user.click(field);
      await user.paste(step.fill.value);
    } else if ("select" in step) {
      await user.click(await screen.findByLabelText(matcher(step.select.label), undefined, found));
      await user.click(await screen.findByRole("option", { name: matcher(step.select.option) }, found));
    } else if ("press" in step) await user.keyboard(step.press.length === 1 ? step.press : `{${step.press}}`);
    else await screen.findByRole(step.waitFor.role, { name: matcher(step.waitFor.name) }, found);
  }
}
