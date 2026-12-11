import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderStory, storyNames, type StoryModule } from "../../test/stories.tsx";
import { content, samples, type Values } from "./content";
import type { SaveStep, SubmitValues } from "./page";
import * as stories from "./page.stories";
import { fieldsOf } from "./parts/steps";
import { backToReviewLabel, cancelLabel, editLabel, nextLabel, resumedTitle, startOverLabel } from "./parts/words";
import item from "./registry-item.json";

const mod = stories as unknown as StoryModule;
const setLocale = (value?: string) => {
  if (value === undefined) delete (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__;
  else (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ = value;
};
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact = (text: string) => new RegExp(`^${escape(text)}$`);
const labelled = (label: string) => new RegExp(`^${escape(label)}(\\s|$)`);
afterEach(() => setLocale(undefined));

const titles = [...content.steps.map((s) => s.title), content.review.title];
const filled = { ...content, initialValues: { ...content.initialValues, ...samples.complete } };
const labelOf = (name: string) => content.steps.flatMap(fieldsOf).find((f) => f.name === name)!.label;
const stepOf = (name: string) => content.steps.findIndex((s) => fieldsOf(s).some((f) => f.name === name));
const story = (args: Record<string, unknown>) => ({ ...mod, Case: { args } }) as StoryModule;
const next = (i: number) => screen.getByRole("button", { name: exact(nextLabel(titles[i + 1])) });
const heading = (i: number) => screen.findByRole("heading", { level: 2, name: exact(titles[i]) });

describe("form-wizard: the Korean example's part", () => {
  it("renders no BusinessIdentity on the English page", () => {
    renderStory(mod, "FirstStep");
    expect(screen.getByRole("heading", { level: 2, name: exact(titles[0]) })).toBeTruthy();
    expect(content.identity).toEqual([]);
    expect(document.querySelector('[data-slot="business-number-field"]')).toBeNull();
  });

  it("renders it in the Korean example's first step, and checks it with the step", async () => {
    setLocale("ko");
    vi.resetModules();
    const korean = (await import("./page.stories")) as unknown as StoryModule;
    const koContent = (await import("./content")).content;
    const user = userEvent.setup();
    renderStory(korean, "FirstStep");
    expect(document.querySelector('[data-slot="business-number-field"]')).not.toBeNull();
    const regional = koContent.identity[0];
    expect(screen.getByLabelText(regional.label)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: `다음: ${koContent.steps[1].title}` }));
    expect(await screen.findByRole("link", { name: regional.errors.valueMissing })).toBeTruthy();
  });
});

describe("form-wizard: a value the service refuses belongs to an earlier step", () => {
  it("sends the page to that step, with the message at the field and in the summary", async () => {
    const name = samples.refused.name;
    const submit = vi.fn<SubmitValues>(() => Promise.resolve({ errors: { [name]: samples.refused.message } }));
    const user = userEvent.setup();
    renderStory(story({ content: filled, submit }), "Case");
    for (let i = 0; i < content.steps.length; i++) {
      await user.click(next(i));
      await heading(i + 1);
    }
    await user.click(screen.getByRole("button", { name: content.submit.label }));
    expect(submit).toHaveBeenCalledWith(expect.objectContaining(samples.complete));

    const target = stepOf(name);
    expect(target).toBeLessThan(content.steps.length - 1);
    expect(await heading(target)).toBeTruthy();
    const link = await screen.findByRole("link", { name: samples.refused.message });
    // The summary takes focus, and links to the field.
    expect(document.activeElement?.contains(link)).toBe(true);
    const field = screen.getByLabelText(labelled(labelOf(name)));
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(field.closest('[data-slot="field"]')?.textContent).toContain(samples.refused.message);
    // The value stays as typed, and the way on goes straight back to the review.
    expect((field as HTMLInputElement).value).toBe(String(samples.complete[name as keyof Values]));
    await user.click(screen.getByRole("button", { name: backToReviewLabel() }));
    expect(await heading(content.steps.length)).toBeTruthy();
  });

  it("marks the step on the review until the value changes", async () => {
    const name = samples.refused.name;
    const submit: SubmitValues = () => Promise.resolve({ errors: { [name]: samples.refused.message } });
    const user = userEvent.setup();
    renderStory(story({ content: filled, submit }), "Case");
    for (let i = 0; i < content.steps.length; i++) await user.click(next(i));
    await user.click(screen.getByRole("button", { name: content.submit.label }));
    await screen.findByRole("link", { name: samples.refused.message });
    await user.click(screen.getByRole("button", { name: backToReviewLabel() }));
    await heading(content.steps.length);
    // Stepper: the step reads as needing another look, and the review says which value.
    const target = stepOf(name);
    expect(screen.getByRole("button", { name: new RegExp(`${escape(titles[target])},\\s*Needs attention`) })).toBeTruthy();
    expect(screen.getByText(samples.refused.message)).toBeTruthy();
  });
});

describe("form-wizard: progress kept, or asked about", () => {
  it("with saveStep, Next saves the step before moving on", async () => {
    const saveStep = vi.fn<SaveStep>(() => Promise.resolve());
    const user = userEvent.setup();
    renderStory(story({ content: filled, saveStep }), "Case");
    await user.click(next(0));
    await heading(1);
    expect(saveStep).toHaveBeenCalledTimes(1);
    expect(saveStep).toHaveBeenCalledWith(content.steps[0].id, expect.objectContaining(samples.complete));
    // Focus is on the new step's heading.
    expect(document.activeElement).toBe(await heading(1));
  });

  it("does not move on when the step could not be saved, and keeps the values", async () => {
    const saveStep: SaveStep = () => Promise.reject(new Error("offline"));
    const user = userEvent.setup();
    renderStory(story({ content: filled, saveStep }), "Case");
    await user.click(next(0));
    expect(await screen.findByRole("alert", { name: /Couldn't save/ })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: exact(titles[0]) })).toBeTruthy();
    expect((screen.getByLabelText(labelled(labelOf("legalName"))) as HTMLInputElement).value).toBe(samples.complete.legalName);
  });

  it("resumes a draft at its first unfinished step, with its values, and says it is a resumed draft", async () => {
    const user = userEvent.setup();
    renderStory(mod, "Resumed");
    expect(screen.getByRole("status", { name: resumedTitle() })).toBeTruthy();
    // The draft names the schedule step, but the account was left half done: it carries on there.
    expect(screen.getByRole("heading", { level: 2, name: exact(titles[1]) })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Completed,/ }).textContent).toContain(titles[0]);
    // The values of the draft are there, back on the step before.
    await user.click(screen.getByRole("button", { name: /^Back$/ }));
    expect((screen.getByLabelText(labelled(labelOf("legalName"))) as HTMLInputElement).value).toBe(samples.draft.values.legalName);
    // Start over empties the steps and drops the notice.
    await user.click(screen.getByRole("button", { name: startOverLabel() }));
    expect(screen.queryByRole("status", { name: resumedTitle() })).toBeNull();
    expect((screen.getByLabelText(labelled(labelOf("legalName"))) as HTMLInputElement).value).toBe("");
  });

  it("without saveStep, leaving with changes asks before throwing them away", async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    renderStory(story({ onCancel }), "Case");
    expect(screen.queryByRole("button", { name: /Save and finish later/ })).toBeNull();
    await user.type(screen.getByLabelText(labelled(labelOf(samples.changed.name))), "x");
    await user.click(screen.getByRole("button", { name: exact(cancelLabel()) }));
    const dialog = await screen.findByRole("alertdialog", { name: "Discard your changes?" });
    expect(onCancel).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Discard" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("leaves at once when nothing was typed", async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    renderStory(story({ onCancel }), "Case");
    await user.click(screen.getByRole("button", { name: exact(cancelLabel()) }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("Edit on the review opens the step, and its button goes back to the review", async () => {
    const user = userEvent.setup();
    renderStory(story({ content: filled }), "Case");
    for (let i = 0; i < content.steps.length; i++) await user.click(next(i));
    await user.click(await screen.findByRole("button", { name: editLabel(titles[1]) }));
    expect(await heading(1)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: backToReviewLabel() }));
    expect(await heading(content.steps.length)).toBeTruthy();
  });
});

/*
 * Design §7.2: the flows depend on content, not on the example's words. The stories are loaded again with
 * content.ts swapped for another task's (connecting a courier, eval task 19); every flow story is played the way
 * `pottery verify` plays it (targets by role and accessible name, a string matching as a case-insensitive
 * substring), and none of the payout example's sample terms may show on the page.
 */
type FlowName = string | RegExp;
type Step =
  | { click: { role: string; name: FlowName } }
  | { fill: { label: FlowName; value: string } }
  | { select: { label: FlowName; option: FlowName } }
  | { press: string }
  | { waitFor: { role: string; name: FlowName } };
const matcher = (name: FlowName) => (typeof name === "string" ? new RegExp(escape(name), "i") : name);
const found = { timeout: 3000 };

async function play(steps: Step[]) {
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
    } else if ("press" in step) await user.keyboard(`{${step.press}}`);
    else await screen.findByRole(step.waitFor.role, { name: matcher(step.waitFor.name) }, found);
  }
}

describe("form-wizard: the flows find their targets in another task's content", async () => {
  vi.resetModules();
  vi.doMock("./content", () => import("./test/courier-content"));
  const courier = (await import("./page.stories")) as unknown as StoryModule;
  const courierContent = (await import("./test/courier-content")).content;
  vi.doUnmock("./content");
  vi.resetModules();
  const flows = storyNames(courier).filter((name) => typeof (courier[name] as { flow?: unknown }).flow === "function");
  const terms = item.meta.template.sampleTerms.map((t) => t.toLowerCase());

  it("plays every flow the page ships (the design's must-ship ones among them)", () => {
    expect(flows).toEqual(expect.arrayContaining(["EarlierStepError", "SaveDraft"]));
    expect(flows.length).toBeGreaterThanOrEqual(15);
  });

  it("the swapped content is the courier's", () => {
    expect(courierContent.task.title).toBe("Connect a courier");
  });

  for (const name of storyNames(courier)) {
    it(`${name} finds every target, and no sample term of the payout example shows`, async () => {
      renderStory(courier, name);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(courierContent.task.title);
      const flow = (courier[name] as { flow?: () => Step[] }).flow;
      if (flow) await play(flow());
      const text = document.body.textContent!.toLowerCase();
      expect(terms.filter((t) => text.includes(t))).toEqual([]);
    });
  }
});
