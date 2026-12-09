import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import type { ServerErrors, SettingsField } from "./types";

export interface SettingsFieldsProps<V> {
  fields: SettingsField<V>[];
  /** The saved values, shown as each control's starting value. */
  values: V;
  serverErrors?: ServerErrors<V>;
}

/**
 * One section's Fields, from the content's field definitions. The rules every Field follows:
 * - It has a `name` (the saved value's key, and where a server error shows) and a visible label.
 * - Each rule the browser checks (required, type, pattern, min) has a FieldError that says how to fix it,
 *   matched to that rule; a rule only the server knows gets an unmatched FieldError while it applies. The
 *   error sits under its control and is tied to it.
 * - A description says what the setting changes or where it shows, only when the label does not.
 * - An option saved with the button is a Checkbox; a Switch applies the moment it is flipped.
 */
export function SettingsFields<V>({ fields, values, serverErrors = {} }: SettingsFieldsProps<V>) {
  return (
    <>
      {fields.map((field) => {
        const value = values[field.name] as unknown;
        if (field.kind === "checkbox") {
          return (
            <Field key={field.name} name={field.name}>
              <FieldLabel>
                <Checkbox defaultChecked={Boolean(value)} />
                <span className="ms-xs">{field.label}</span>
              </FieldLabel>
            </Field>
          );
        }
        return (
          <Field key={field.name} name={field.name}>
            <FieldLabel>{field.label}</FieldLabel>
            <FieldControl
              type={field.kind === "text" ? undefined : field.kind}
              inputMode={field.kind === "number" ? "numeric" : undefined}
              required={field.required}
              maxLength={field.maxLength}
              pattern={field.pattern}
              min={field.min}
              max={field.max}
              autoComplete={field.autoComplete}
              defaultValue={value as string | number}
            />
            {field.description && <FieldDescription>{field.description}</FieldDescription>}
            {Object.entries(field.errors ?? {}).map(([rule, message]) => (
              <FieldError key={rule} match={rule as keyof ValidityState}>
                {message}
              </FieldError>
            ))}
            {/* Rules only the server knows, such as an address another account already uses. */}
            {serverErrors[field.name] && <FieldError />}
          </Field>
        );
      })}
    </>
  );
}
