import type { ComponentType } from "react";
import type { BusinessVerifyResult } from "@/components/ui/business-number-field";
import { ToastProvider } from "@/components/ui/toast";
import { createFormat } from "@/lib/format";
import { contentIn, samplesIn, type Values } from "./content";
import { FormWizard, type SaveStep, type SubmitValues } from "./page";
import { fieldsOf } from "./parts/steps";
import type { WizardContent } from "./parts/types";
import { backLabel, backToReviewLabel, cancelLabel, editLabel, nextLabel, refusedTitle, saveLaterLabel, savedForLaterToast, savingLabel } from "./parts/words";

const f = createFormat();
const content = contentIn(f);
const samples = samplesIn(f);

/** The app's ToastProvider, which the notices need. A product wraps the app in it once. */
const withToasts = (Story: ComponentType) => (
  <ToastProvider>
    <Story />
  </ToastProvider>
);

/*
 * Stand-in services: one that answers, one that never answers, one that fails, and one that refuses a value of
 * an earlier step when everything is sent (only the service can check it). A story passes the one it needs;
 * none of them fakes a result the page did not ask for.
 */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const ok = async () => {
  await wait(200);
};
const never = () => new Promise<never>(() => {});
const fails = async () => {
  await wait(200);
  throw new Error("offline");
};
const refuses: SubmitValues = async () => {
  await wait(200);
  return { errors: { [samples.refused.name]: samples.refused.message } };
};
const saves: Record<"ok" | "never" | "fails", SaveStep> = { ok, never, fails };
const submits: Record<"ok" | "never" | "fails" | "refuses", SubmitValues> = { ok, never, fails, refuses };
/** A stand-in business lookup for the Korean example's business number; a product passes its own provider. */
const verifyBusiness = async (): Promise<BusinessVerifyResult> => {
  await wait(300);
  return { status: "active" };
};

export default {
  title: "Templates/Form wizard",
  component: FormWizard,
  decorators: [withToasts],
  args: { content, submit: submits.ok, onCancel: () => {}, onSaveLater: () => {}, onDone: () => {}, verifyBusiness: f.text({ en: undefined, ko: verifyBusiness }) },
};

// The flows find fields by their labels in content and buttons by the page's own words (parts/words.ts), so they
// still find their targets when content.ts is rewritten for another task.
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A name that must match the whole text; escaped, since under lang:pseudo it comes back bracketed. */
const exactly = (text: string) => new RegExp(`^${escape(text)}$`);
/** A field's label, with or without "(optional)" after it. */
const labelled = (label: string) => new RegExp(`^${escape(label)}(\\s|$)`);

const titlesOf = (c: WizardContent<Values>) => [...c.steps.map((s) => s.title), c.review.title];
const fields = content.steps.flatMap(fieldsOf);
const labelOf = (name: string) => fields.find((field) => field.name === name)?.label ?? content.identity.find((i) => i.name === name)?.label ?? name;
/** The first field of the first step that must be filled, and what its summary link says. */
const firstRequired = fieldsOf(content.steps[0]).find((field) => "required" in field && field.required);
const missingMessage = firstRequired && "errors" in firstRequired ? (firstRequired.errors?.valueMissing ?? firstRequired.label) : "";

/** Every value filled in, so a story can move through the steps with Next alone. */
const filled: WizardContent<Values> = { ...content, initialValues: { ...content.initialValues, ...samples.complete } };
/** The longest values, and step names as long as a real task's. */
const long: WizardContent<Values> = {
  ...filled,
  initialValues: { ...filled.initialValues, ...samples.longest },
  steps: content.steps.map((s, i) => ({ ...s, title: samples.longTitles[i] ?? s.title })),
  review: { ...content.review, title: samples.longTitles[content.steps.length] ?? content.review.title },
};

const nextFrom = (c: WizardContent<Values>, i: number) => ({ click: { role: "button", name: exactly(nextLabel(f, titlesOf(c)[i + 1])) } });
const headingOf = (c: WizardContent<Values>, i: number) => ({ waitFor: { role: "heading", name: exactly(titlesOf(c)[i]) } });
/** Next on every step of input, to the review. */
const toReview = (c: WizardContent<Values>) => [...c.steps.map((_, i) => nextFrom(c, i)), headingOf(c, c.steps.length)];
const send = { click: { role: "button", name: exactly(content.submit.label) } };

/** Types and picks one step's values the way a person does: text typed, an option chosen from its list. */
type Entry = { fill: { label: RegExp; value: string } } | { select: { label: RegExp; option: RegExp } };
function fillStep(i: number, values: Partial<Values>): Entry[] {
  const step = content.steps[i];
  const typed = fieldsOf(step).flatMap((field): Entry[] => {
    const value = values[field.name];
    if (value === undefined || value === null || value === "") return [];
    if (field.kind === "select") {
      const option = field.options.find((o) => o.value === value);
      return option ? [{ select: { label: labelled(field.label), option: exactly(option.label) } }] : [];
    }
    if (field.kind === "text" || field.kind === "number" || field.kind === "textarea") return [{ fill: { label: labelled(field.label), value: String(value) } }];
    return [];
  });
  const regional = content.identity.filter((r) => r.step === step.id && values[r.name]).map((r) => ({ fill: { label: labelled(r.label), value: String(values[r.name]) } }));
  return [...typed, ...regional];
}

/** `SaveError`'s title, from settings-page. */
const saveErrorTitle = () => f.text({ en: "Couldn't save your changes", ko: "변경 사항을 저장하지 못했어요" });

/** The first step, empty: Cancel in place of Back, and Next naming the step it goes to. */
export const FirstStep = {};

/** A step in the middle: the steps before it finished (each a button back), Back to the one before (flow). */
export const MiddleStep = {
  args: { content: filled },
  flow: () => [nextFrom(filled, 0), headingOf(filled, 1)],
};

/** The review: every step's values read back, each step with Edit, what happens once sent, and the last button (flow). */
export const Review = {
  args: { content: filled },
  flow: () => toReview(filled),
};

/** A saved draft on its way: the first step's legends over Skeleton fields, and no buttons yet. */
export const Loading = { args: { status: "loading" } };

/** The saved draft could not be loaded: what happened, and Try again. */
export const LoadError = { args: { status: "error" } };

/** The longest values and step names: they wrap in the Stepper, the buttons and the review (flow). */
export const LongText = {
  args: { content: long },
  flow: () => toReview(long),
};

/** A value a field refuses is flagged when focus leaves it, under the field and tied to it (flow). */
export const Invalid = {
  flow: () => [{ fill: { label: labelled(labelOf(samples.invalid.name)), value: samples.invalid.value } }, { press: "Tab" }],
};

/** Next on an empty step: the error summary takes focus and links to each field of the step (flow). */
export const StepErrors = {
  flow: () => [nextFrom(content, 0), { waitFor: { role: "link", name: missingMessage } }],
};

/** The step's values typed, then Next: focus moves to the next step's heading, and the values stay (flow). */
export const NextStep = {
  flow: () => [...fillStep(0, samples.complete), nextFrom(content, 0), headingOf(content, 1)],
};

/** Back to the step before and on again: what was typed there is still there (flow). */
export const BackKeepsValues = {
  flow: () => [...fillStep(0, samples.complete), nextFrom(content, 0), headingOf(content, 1), { click: { role: "button", name: exactly(backLabel(f)) } }, headingOf(content, 0)],
};

/** Edit on the review opens that step, and its primary button goes back to the review (flow). */
export const EditFromReview = {
  args: { content: filled },
  flow: () => [...toReview(filled), { click: { role: "button", name: exactly(editLabel(f, content.steps[1].title)) } }, { waitFor: { role: "button", name: exactly(backToReviewLabel(f)) } }],
};

/**
 * Sent from the review, and the service refused a value of the first step: the page goes to that step, the
 * summary and the field say what is wrong, and the primary button goes back to the review (flow).
 */
export const EarlierStepError = {
  args: { content: filled, submit: submits.refuses },
  flow: () => [...toReview(filled), send, { waitFor: { role: "link", name: samples.refused.message } }, { waitFor: { role: "button", name: exactly(backToReviewLabel(f)) } }],
};

/** A draft saved earlier: the notice says when, and the steps carry on from the first one not finished. */
export const Resumed = { args: { saveStep: saves.ok, draft: samples.draft } };

/** Save and finish later: the step is kept, a toast says so, and the product takes people back (flow). */
export const SaveDraft = {
  args: { saveStep: saves.ok },
  flow: () => [
    { fill: { label: labelled(labelOf(samples.changed.name)), value: samples.changed.value } },
    { click: { role: "button", name: exactly(saveLaterLabel(f)) } },
    { waitFor: { role: "dialog", name: savedForLaterToast(f) } },
  ],
};

/** Next saves the step and the service takes a while: the button says so and keeps focus, the fields are locked (flow). */
export const StepSaving = {
  args: { content: filled, saveStep: saves.never },
  flow: () => [nextFrom(filled, 0), { waitFor: { role: "button", name: exactly(savingLabel(f)) } }],
};

/** The step could not be saved: the page stays on it, says so, and everything typed is still there (flow). */
export const StepSaveFailed = {
  args: { content: filled, saveStep: saves.fails },
  flow: () => [nextFrom(filled, 0), { waitFor: { role: "alert", name: saveErrorTitle() } }],
};

/** Sending takes a while: the last button says so and keeps focus (flow). */
export const Submitting = {
  args: { content: filled, submit: submits.never },
  flow: () => [...toReview(filled), send, { waitFor: { role: "button", name: exactly(content.submit.pending) } }],
};

/** Sending failed: nothing was sent, the page says so on the review, and the same button tries again (flow). */
export const SubmitFailed = {
  args: { content: filled, submit: submits.fails },
  flow: () => [...toReview(filled), send, { waitFor: { role: "alert", name: refusedTitle(f) } }],
};

/** Sent: in place of the steps, what happens now, what to do meanwhile, and the way out (flow). */
export const Done = {
  args: { content: filled },
  flow: () => [...toReview(filled), send, { waitFor: { role: "heading", name: exactly(content.done.title) } }],
};

/** Cancel with a value typed and nothing saved: asked before it is thrown away; keeping it comes first (flow). */
export const LeaveWithChanges = {
  flow: () => [
    { fill: { label: labelled(labelOf(samples.changed.name)), value: samples.changed.value } },
    { click: { role: "button", name: exactly(cancelLabel(f)) } },
    { waitFor: { role: "alertdialog", name: f.text({ en: "Discard your changes?", ko: "입력한 내용을 버릴까요?" }) } },
  ],
};
