import { formatBusinessNumber } from "@/components/ui/business-number-field";
import type { Format } from "@/lib/format";
import type { FieldErrors, FormField } from "../../shared/parts/form/types";
import { fromDateValue, fromDraft, toDraft, validateAll, type Draft } from "../../shared/parts/validate";
import { checkIdentity } from "./BusinessIdentity";
import type { WizardContent, WizardStep } from "./types";
import { yesNo } from "./words";

/*
 * What the page works out from the content: which fields a step holds, whether a step's values pass, which step
 * a field (or a refusal from the service) belongs to, and how a value reads on the review.
 */

/** Every form-page field of a step, in order. */
export const fieldsOf = <V>(step: WizardStep<V>): FormField<V>[] => step.sections.flatMap((s) => s.fields);

/** Every field the task collects, regional ones included, as one list of names. */
export function fieldNames<V>(content: WizardContent<V>): string[] {
  return [...content.steps.flatMap((s) => fieldsOf(s).map((f) => f.name as string)), ...content.identity.map((i) => i.name as string)];
}

/** The values as the form shows them (a number as the text typed), regional values included. */
export function toWizardDraft<V>(content: WizardContent<V>, values: V): Draft {
  const record = values as Record<string, unknown>;
  return {
    ...toDraft(content.steps.flatMap(fieldsOf), values),
    ...Object.fromEntries(content.identity.map((i) => [i.name, record[i.name] ?? ""])),
  };
}

/** The values as the service takes them, over the initial values so keys no step shows stay. */
export function fromWizardDraft<V>(content: WizardContent<V>, draft: Draft): V {
  const values = fromDraft(content.steps.flatMap(fieldsOf), draft, content.initialValues) as Record<string, unknown>;
  for (const i of content.identity) values[i.name] = String(draft[i.name] ?? "").replace(/\D/g, "");
  return values as V;
}

/** Every message of one step, by field name; empty when the step can be left. */
export function validateStep<V>(content: WizardContent<V>, index: number, draft: Draft): FieldErrors<V> {
  const step = content.steps[index];
  if (!step) return {};
  const errors: Record<string, string | undefined> = { ...validateAll(fieldsOf(step), draft) };
  for (const i of content.identity.filter((i) => i.step === step.id)) {
    const message = checkIdentity(i, draft[i.name]);
    if (message) errors[i.name] = message;
  }
  return errors as FieldErrors<V>;
}

/** The index of the step a field is in, or -1 when no step holds it. */
export function stepOfField<V>(content: WizardContent<V>, name: string): number {
  const regional = content.identity.find((i) => i.name === name);
  if (regional) return content.steps.findIndex((s) => s.id === regional.step);
  return content.steps.findIndex((s) => fieldsOf(s).some((f) => f.name === name));
}

/** The fields of a step in the order they show, regional ones where they sit, for the error summary. */
export function orderOf<V>(content: WizardContent<V>, index: number): string[] {
  const step = content.steps[index];
  if (!step) return [];
  return step.sections.flatMap((s) => [
    ...s.fields.map((f) => f.name as string),
    ...content.identity.filter((i) => i.step === step.id && i.section === s.id).map((i) => i.name as string),
  ]);
}

/** Where a draft carries on: the step it names, or the first step before it whose values do not pass yet. */
export function resumeIndex<V>(content: WizardContent<V>, step: string, draft: Draft): number {
  const review = content.steps.length;
  const named = step === "review" ? review : content.steps.findIndex((s) => s.id === step);
  const saved = named < 0 ? 0 : named;
  if (content.draft.resumeAt === "saved-step") return saved;
  for (let i = 0; i < Math.min(saved, review); i++) if (Object.keys(validateStep(content, i, draft)).length) return i;
  return saved;
}

/** A value as the review reads it: the content's own way first, then by the field's kind. Empty reads as nothing. */
export function showValue<V>(f: Format, content: WizardContent<V>, field: FormField<V>, draft: Draft, values: V): string {
  const raw = draft[field.name];
  const custom = content.review.show?.[field.name as keyof V & string];
  if (custom) return raw === "" || raw == null ? "" : custom(raw, values);
  switch (field.kind) {
    case "checkbox":
      return yesNo(f, Boolean(raw));
    case "select":
      return field.options.find((o) => o.value === raw)?.label ?? "";
    case "date": {
      const date = fromDateValue(raw);
      return date ? f.day(date) : "";
    }
    case "address": {
      const a = raw as { postcode?: string; address?: string; detail?: string } | undefined;
      return a?.address ? [a.postcode && `(${a.postcode})`, a.address, a.detail].filter(Boolean).join(" ") : "";
    }
    default:
      return String(raw ?? "").trim();
  }
}

/** A regional value as the review reads it. */
export const showIdentity = (raw: unknown) => (raw ? formatBusinessNumber(String(raw)) : "");
