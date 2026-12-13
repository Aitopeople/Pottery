import { ko } from "react-day-picker/locale";
import type { AddressResult, AddressValue } from "@/components/ui/address-field";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TimeField } from "@/components/ui/time-field";
import { sample } from "@/lib/sample";
import { PostalAddress } from "./PostalAddress";
import type { FieldErrors, FormField } from "./types";
import { fieldId, fromDateValue, toDateValue, type Draft } from "./validate";

export interface FormFieldsProps<R> {
  fields: FormField<R>[];
  /** The form's values, by field name (`Draft`). */
  values: Draft;
  /** The message to show under each field, by name. */
  errors: FieldErrors<R>;
  onChange: (name: string, value: unknown) => void;
  /** A typed field lost focus: the page checks it then. */
  onBlur: (name: string) => void;
  /** Looks an address up with the product's provider; only an `address` field uses it. */
  searchAddress?: (query: string) => Promise<AddressResult[]>;
}

const optional = () => sample({ en: "(optional)", ko: "(선택)" });
const timeLabels = () =>
  sample({
    en: { hour: "Hour", minute: "Minute", period: "AM/PM", am: "AM", pm: "PM", empty: "Empty" },
    ko: { hour: "시", minute: "분", period: "오전/오후", am: "오전", pm: "오후", empty: "비어 있음" },
  });

/**
 * One section's Fields, from the content's field definitions, controlled by the page. The rules every Field
 * follows:
 * - A visible label that names the value; an optional field says so after its label, a required one does not.
 * - The error under the control, tied to it, in the same words as the error summary; the summary links to
 *   `#field-<name>`, which is the control, or the Field around a control that makes its own id.
 * - A description only when the label does not say the unit, the limits or where the value shows.
 */
export function FormFields<R>({ fields, values, errors, onChange, onBlur, searchAddress = () => Promise.resolve([]) }: FormFieldsProps<R>) {
  return (
    <>
      {fields.map((field) => {
        const value = values[field.name];
        const error = errors[field.name as keyof R & string];
        const id = fieldId(field.name);

        if (field.kind === "checkbox") {
          return (
            <Field key={field.name} name={field.name}>
              <FieldLabel>
                <Checkbox id={id} checked={Boolean(value)} onCheckedChange={(checked) => onChange(field.name, checked)} />
                <span className="ms-xs">{field.label}</span>
              </FieldLabel>
              {field.description && <FieldDescription>{field.description}</FieldDescription>}
            </Field>
          );
        }

        if (field.kind === "address") {
          return (
            <PostalAddress
              key={field.name}
              id={id}
              label={field.required ? field.label : `${field.label} ${optional()}`}
              description={field.description}
              value={value as AddressValue}
              onChange={(next) => onChange(field.name, next)}
              onSearch={searchAddress}
              required={field.required}
              error={error}
            />
          );
        }

        // Select, DatePicker and TimeField take their id from the Field, so the summary links to the Field.
        const linksToField = field.kind === "select" || field.kind === "date" || field.kind === "time";
        const typed = { id, required: field.required, "aria-invalid": error ? true : undefined, onBlur: () => onBlur(field.name) };
        return (
          <Field key={field.name} name={field.name} invalid={Boolean(error)} id={linksToField ? id : undefined}>
            <FieldLabel>
              {field.label}
              {!field.required && <span className="ms-2xs font-regular text-fg-subtle">{optional()}</span>}
            </FieldLabel>
            {field.kind === "text" && (
              <Input {...typed} value={String(value ?? "")} onValueChange={(v) => onChange(field.name, v)} maxLength={field.maxLength} autoComplete={field.autoComplete} />
            )}
            {field.kind === "number" && <Input {...typed} inputMode="numeric" value={String(value ?? "")} onValueChange={(v) => onChange(field.name, v)} />}
            {field.kind === "textarea" && (
              <FieldControl
                {...typed}
                value={String(value ?? "")}
                onValueChange={(v) => onChange(field.name, v)}
                render={<Textarea rows={field.rows ?? 4} maxLength={field.maxLength} />}
              />
            )}
            {field.kind === "select" && (
              <Select options={field.options} placeholder={field.placeholder} value={(value as string) || null} onValueChange={(v) => onChange(field.name, v ?? "")} />
            )}
            {field.kind === "date" && (
              <DatePicker
                placeholder={field.placeholder}
                locale={sample({ en: undefined, ko })}
                captionLayout="label"
                invalid={Boolean(error)}
                value={fromDateValue(value)}
                onChange={(d) => onChange(field.name, toDateValue(d))}
              />
            )}
            {field.kind === "time" && (
              <TimeField
                labels={timeLabels()}
                locale={sample({ en: "en" as const, ko: "ko" as const })}
                minuteStep={field.minuteStep}
                invalid={Boolean(error)}
                value={(value as string | null) ?? null}
                onChange={(v) => onChange(field.name, v)}
              />
            )}
            {field.description && <FieldDescription>{field.description}</FieldDescription>}
            {error && <FieldError match>{error}</FieldError>}
          </Field>
        );
      })}
    </>
  );
}
