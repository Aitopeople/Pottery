/*
 * The shape of a settings page's content (content.ts). Generic over the saved values, so a project's own
 * settings type-check against the same shape. The parts and the page read these values; only content.ts
 * knows the example domain.
 */

/** A rule the browser checks on a control, as `FieldError match` names it. */
export type ValidityRule = "valueMissing" | "typeMismatch" | "patternMismatch" | "tooLong" | "tooShort" | "rangeUnderflow" | "rangeOverflow" | "stepMismatch";

interface FieldBase<V> {
  /** The saved value's key, and where a server error for it shows. */
  name: keyof V & string;
  /** The setting, not the action: "Email address", not "Change your email". */
  label: string;
}

/** A value typed into a control. */
export interface SettingsInput<V> extends FieldBase<V> {
  kind: "text" | "email" | "tel" | "url" | "number";
  /** What the setting changes or where it shows, only when the label does not say it. */
  description?: string;
  required?: boolean;
  maxLength?: number;
  pattern?: string;
  min?: number;
  max?: number;
  autoComplete?: string;
  /** How to fix each rule the control checks, in the order they are shown. */
  errors?: Partial<Record<ValidityRule, string>>;
}

/** An option kept with the save button. A setting that applies the moment it is flipped is a Switch, on another page. */
export interface SettingsCheckbox<V> extends FieldBase<V> {
  kind: "checkbox";
}

export type SettingsField<V> = SettingsInput<V> | SettingsCheckbox<V>;

/** One group of two to six related settings. */
export interface SettingsGroup<V> {
  id: string;
  /** Two or three words naming what the group is about. */
  legend: string;
  /** One sentence on what these settings change, when the legend alone does not say it. */
  description?: string;
  fields: SettingsField<V>[];
}

export interface SettingsContent<V> {
  /** The page's h1: whose settings these are. */
  title: string;
  /** What can be changed here, in one sentence. */
  description: string;
  /** In order: the most often changed first; dangerous settings never share the save. */
  sections: SettingsGroup<V>[];
  /** The saved values. */
  values: V;
}

/** Errors the server returned for a field, by its `name`; the Form shows them in that field's FieldError. */
export type ServerErrors<V> = Partial<Record<keyof V & string, string>>;
