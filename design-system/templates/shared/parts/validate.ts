import type { AddressValue } from "@/components/ui/address-field";
import type { FieldErrors, FormField, FormRule } from "./form/types";

/*
 * The form's values while people type, and the rules each field checks. A typed number stays text until
 * the record is sent, so "12a" can be told apart from an empty field and explained.
 */

/** The values in the form, by field name: a number field's value is the text typed into it. */
export type Draft = Record<string, unknown>;

/** The `id` an error summary links to: the control, or the field around it when the control makes its own. */
export const fieldId = (name: string) => `field-${name}`;

/** The record's values as the form shows them. */
export function toDraft<R>(fields: FormField<R>[], record: R): Draft {
  const values = record as Record<string, unknown>;
  return Object.fromEntries(fields.map((f) => [f.name, f.kind === "number" ? (values[f.name] == null ? "" : String(values[f.name])) : values[f.name]]));
}

/** The form's values as the record keeps them, over `base` so keys the form does not show (an id) stay. */
export function fromDraft<R>(fields: FormField<R>[], draft: Draft, base: R): R {
  const values = Object.fromEntries(
    fields.map((f) => {
      const raw = draft[f.name];
      if (f.kind === "number") return [f.name, numberText(raw) === "" ? null : Number(numberText(raw))];
      if (f.kind === "text" || f.kind === "textarea") return [f.name, String(raw ?? "").trim()];
      return [f.name, raw];
    }),
  );
  return { ...base, ...values };
}

/** A typed number without its spaces and thousands separators: "12,000" and "12 000" are 12000. */
const numberText = (raw: unknown) => String(raw ?? "").replace(/[\s,]/g, "");

/** The first rule the value breaks, in the order a person fixes them: missing, then malformed, then out of range. */
export function brokenRule<R>(field: FormField<R>, raw: unknown): FormRule | undefined {
  switch (field.kind) {
    case "checkbox":
      return undefined;
    case "text":
    case "textarea": {
      const value = String(raw ?? "").trim();
      if (!value) return field.required ? "valueMissing" : undefined;
      if (field.minLength != null && value.length < field.minLength) return "tooShort";
      if (field.maxLength != null && value.length > field.maxLength) return "tooLong";
      if (field.kind === "text" && field.pattern && !new RegExp(`^(?:${field.pattern})$`, "u").test(value)) return "patternMismatch";
      return undefined;
    }
    case "number": {
      const value = numberText(raw);
      if (!value) return field.required ? "valueMissing" : undefined;
      if (!/^-?\d+$/.test(value)) return "badInput";
      if (field.min != null && Number(value) < field.min) return "rangeUnderflow";
      if (field.max != null && Number(value) > field.max) return "rangeOverflow";
      return undefined;
    }
    case "address": {
      const value = raw as AddressValue | undefined;
      return field.required && !value?.address ? "valueMissing" : undefined;
    }
    case "date":
      if (raw == null || raw === "") return field.required ? "valueMissing" : undefined;
      return fromDateValue(raw) ? undefined : "badInput";
    default:
      return field.required && (raw == null || raw === "") ? "valueMissing" : undefined;
  }
}

/** The message for the rule the value breaks, if any: the field's own words, or its missing-value words. */
export function validateField<R>(field: FormField<R>, raw: unknown): string | undefined {
  const rule = brokenRule(field, raw);
  if (!rule || field.kind === "checkbox") return undefined;
  return field.errors?.[rule] ?? field.errors?.valueMissing ?? field.label;
}

/** Every field's message, by name; empty when the form can be sent. */
export function validateAll<R>(fields: FormField<R>[], draft: Draft): FieldErrors<R> {
  const errors: FieldErrors<R> = {};
  for (const f of fields) {
    const message = validateField(f, draft[f.name]);
    if (message) errors[f.name as keyof R & string] = message;
  }
  return errors;
}

/** Local calendar dates in the draft use four-digit years, independent of the display locale. */
export const toDateValue = (date: Date | undefined) => {
  if (!date) return null;
  const year = String(date.getFullYear()).padStart(4, "0");
  return [year, String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
};
export const fromDateValue = (value: unknown) => {
  const m = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!m || m[1] === "0000") return undefined;
  // The numeric Date constructor interprets years 0–99 as 1900–1999.
  const date = new Date(2000, 0, 1);
  date.setFullYear(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toDateValue(date) === value ? date : undefined;
};
