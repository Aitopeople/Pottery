/*
 * The shape of a form page's content (content.ts). Generic over the record, so a project's own record
 * type-checks against the same shape. The parts and the page read these values; only content.ts knows the
 * example domain.
 */

import type { AddressValue } from "@/components/ui/address-field";

/**
 * A rule a field checks on submit, named as the browser names it (`ValidityState`), so the messages read
 * the same as a settings page's.
 */
export type FormRule = "valueMissing" | "tooShort" | "tooLong" | "patternMismatch" | "badInput" | "rangeUnderflow" | "rangeOverflow";

/** The keys of the record whose values are of type `T`. */
type KeysOf<R, T> = { [K in keyof R]-?: R[K] extends T ? K : never }[keyof R] & string;

interface FieldBase {
  /** What the value is, not the action: "Price", not "Enter a price". */
  label: string;
  /** What the value changes or where it shows, or its unit and limits, only when the label does not say it. */
  description?: string;
  required?: boolean;
  /** How to fix each rule the field checks: the same words in the error summary and under the field. */
  errors?: Partial<Record<FormRule, string>>;
}

/** One line of text. */
export interface FormText<R> extends FieldBase {
  kind: "text";
  name: KeysOf<R, string>;
  minLength?: number;
  maxLength?: number;
  /** A whole-value regular expression, as in the `pattern` attribute. */
  pattern?: string;
  autoComplete?: string;
}

/** Several lines of text. */
export interface FormTextarea<R> extends FieldBase {
  kind: "textarea";
  name: KeysOf<R, string>;
  minLength?: number;
  maxLength?: number;
  rows?: number;
}

/** A whole number, typed (a price, a count). `null` in the record when it is empty. */
export interface FormNumber<R> extends FieldBase {
  kind: "number";
  name: KeysOf<R, number | null>;
  min?: number;
  max?: number;
}

/** One of a few to a few dozen options. `""` in the record when none is chosen. */
export interface FormSelect<R> extends FieldBase {
  kind: "select";
  name: KeysOf<R, string>;
  options: { value: string; label: string }[];
  /** Shown before a choice is made: "Choose a category". */
  placeholder: string;
}

/** A calendar date, as `"YYYY-MM-DD"` in the record, `null` when empty. */
export interface FormDate<R> extends FieldBase {
  kind: "date";
  name: KeysOf<R, string | null>;
  placeholder: string;
}

/** A time of day, as `"HH:mm"` in the record, `null` when empty. */
export interface FormTime<R> extends FieldBase {
  kind: "time";
  name: KeysOf<R, string | null>;
  minuteStep?: number;
}

/** An option kept with the record. */
export interface FormCheckbox<R> extends Omit<FieldBase, "required" | "errors"> {
  kind: "checkbox";
  name: KeysOf<R, boolean>;
}

/**
 * A postal address found through a search the product provides (`PostalAddress`, an example part). Korean
 * stores need one for returns; a page without one deletes the kind.
 */
export interface FormAddress<R> extends FieldBase {
  kind: "address";
  name: KeysOf<R, AddressValue>;
}

export type FormField<R> = FormText<R> | FormTextarea<R> | FormNumber<R> | FormSelect<R> | FormDate<R> | FormTime<R> | FormCheckbox<R> | FormAddress<R>;

/** One group of two to six related fields. */
export interface FormGroup<R> {
  id: string;
  /** Two or three words naming what the group is about. */
  legend: string;
  /** One sentence on what these fields are for, when the legend alone does not say it. */
  description?: string;
  fields: FormField<R>[];
}

/** Text that differs between making a record and changing one. */
export interface ByMode<T> {
  create: T;
  edit: T;
}

export interface FormContent<R> {
  /** What one record is, in the words of the page: "product". */
  entity: { one: string };
  /** The page's h1: "New product" and "Edit product". */
  title: ByMode<string>;
  /** Under the title. On create, what the record is for; on edit, which record this is (its name). */
  description: { create: string; edit: (record: R) => string };
  /** The primary button, and what it says while the record is sent. */
  submit: ByMode<{ label: string; pending: string }>;
  /** The toast after the record is kept. */
  saved: ByMode<string>;
  /** In order: what people know first comes first; the record's name before its details. */
  sections: FormGroup<R>[];
  /** The values a new record starts with: empty, except a default people would rarely change. */
  newValues: R;
  /** An existing record, for the edit stories: the worst real values, the longest included. */
  record: R;
}

/** Messages by field name: from the rules on submit, or from the server for a value only it can check. */
export type FieldErrors<R> = Partial<Record<keyof R & string, string>>;
