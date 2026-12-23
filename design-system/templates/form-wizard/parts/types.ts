import type { FormGroup } from "../../shared/parts/form/types";

/*
 * The shape of a form wizard's content (content.ts). Generic over the values the task collects, so a project's
 * own values type-check against the same shape. Each step holds its sections in the shape of form-page's
 * `sections`, so the fields, their rules and their messages are written the same way. The parts and the page
 * read these values; only content.ts knows the example domain.
 */

/** One step of input: a short name people see in the Stepper and the step's heading, and its sections. */
export interface WizardStep<V> {
  /** What `saveStep` and `draft.step` call the step. Never shown. */
  id: string;
  /** Two or three words naming what the step asks: "Payout account". Each step's title differs from the others'. */
  title: string;
  /** One sentence under the step's heading, when the title alone does not say why this is asked. */
  description?: string;
  /** Two to six related fields each, as in form-page. */
  sections: FormGroup<V>[];
}

/**
 * A regional value the example asks for with a part of its own (`BusinessIdentity`), not with a form-page
 * field kind. It sits at the end of one section of one step and is checked with that step.
 */
export interface WizardIdentity<V> {
  /** The step's `id` and the section's `id` it sits in. */
  step: string;
  section: string;
  name: keyof V & string;
  label: string;
  required?: boolean;
  /** The words for a missing value, and for one the check digit refuses. */
  errors: { valueMissing: string; invalid: string };
}

export interface WizardContent<V> {
  /**
   * What the task sets up, in the words of the page: the h1 and the line under it, and what happens when it is
   * sent (said on the review step, before the button).
   */
  task: { title: string; description: string; outcome: string };
  /** The steps of input, in order, three or four of them; the review is added after them as the last step. */
  steps: WizardStep<V>[];
  /** What every value starts with: empty, except a default people would rarely change. */
  initialValues: V;
  /** Whether progress is saved as people go, and where a saved draft carries on from. */
  draft: {
    /**
     * `first-unfinished`: the first step whose values do not pass yet, never later than the step the draft
     * names. `saved-step`: the step the draft names.
     */
    resumeAt: "first-unfinished" | "saved-step";
  };
  /** The review step: its name, and how a value reads there when it should not read as typed. */
  review: {
    title: string;
    description?: string;
    /** A value as the review shows it, by field name: an account number by its last four digits. */
    show?: Partial<Record<keyof V & string, (value: unknown, values: V) => string>>;
  };
  /** The last button, named for what it does, and what it says while the values are sent. */
  submit: { label: string; pending: string };
  /**
   * After the values are sent. With `next`, `WizardDone` says what happens now and what to do meanwhile;
   * without it a toast with `title` is enough and the product moves on (`onDone`).
   */
  done: { title: string; description: string; next?: string[]; action: string };
  /** Regional values with a part of their own: `f.text({ en: [], ko: [...] })` in the example. */
  identity: WizardIdentity<V>[];
}

/** What saving a step or sending the values answers: nothing when it is kept, or messages by field name. It throws when it could not be reached. */
export type WizardResult = void | { errors: Record<string, string> };

/** A draft saved earlier: its values, the step it names, and when it was saved. */
export interface WizardDraft<V> {
  values: Partial<V>;
  step: string;
  savedAt: Date;
}
