import type { AddressResult } from "@/components/ui/address-field";
import type { BusinessVerifyResult } from "@/components/ui/business-number-field";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { sample } from "@/lib/sample";
import { FormFields } from "../../form-page/parts/FormFields";
import { FormSection } from "../../form-page/parts/FormSection";
import type { FieldErrors, FormSelect } from "../../form-page/parts/types";
import { fieldId, type Draft } from "../../form-page/parts/validate";
import { BusinessIdentity } from "./BusinessIdentity";
import type { WizardIdentity, WizardStep } from "./types";

export interface StepFormProps<V> {
  step: WizardStep<V>;
  /** The regional values asked in this step, each at the end of its section. */
  identity: WizardIdentity<V>[];
  /** Every value of the task, by field name; a step shows its own. */
  values: Draft;
  errors: FieldErrors<V>;
  onChange: (name: string, value: unknown) => void;
  onBlur: (name: string) => void;
  /** True while the step is saved or the values are sent: every control is locked and keeps its value. */
  disabled?: boolean;
  /** The product's address provider, for an `address` field. */
  searchAddress?: (query: string) => Promise<AddressResult[]>;
  /** The product's business lookup, for `BusinessIdentity`. */
  verifyBusiness?: (digits: string) => Promise<BusinessVerifyResult>;
}

/*
 * A select field, as FormFields draws it but with a trigger that fills the field and may shrink below its own minimum width
 * (`min-w-[10rem]`), which at 360px with text at twice its size is wider than a section. `cn` joins classes rather
 * than merging them, so a class on Select cannot undo it; the wrapper sets it. FormFields is form-page's and has no
 * way to pass it; a note for the merge. Narrower than its value, the value ends in an ellipsis (Select's own `truncate`).
 */
function SelectField<V>({ field, value, error, onChange }: { field: FormSelect<V>; value: unknown; error?: string; onChange: (value: string) => void }) {
  return (
    <Field name={field.name} invalid={Boolean(error)} id={fieldId(field.name)}>
      <FieldLabel>
        {field.label}
        {!field.required && <span className="ms-2xs font-normal text-fg-subtle">{sample({ en: "(optional)", ko: "(선택)" })}</span>}
      </FieldLabel>
      <div className="[&>[data-slot=select]]:w-full [&>[data-slot=select]]:min-w-0">
        <Select options={field.options} placeholder={field.placeholder} value={(value as string) || null} onValueChange={(v) => onChange(v ?? "")} />
      </div>
      {field.description && <FieldDescription>{field.description}</FieldDescription>}
      {error && <FieldError match>{error}</FieldError>}
    </Field>
  );
}

/**
 * One step's sections and fields, with form-page's own parts: each section a Fieldset under its legend, each
 * field with its label, help and the error under it, tied to it and linked from the error summary
 * (`#field-<name>`). The rules for a field are form-page's, so they are written once.
 */
export function StepForm<V>({ step, identity, values, errors, onChange, onBlur, disabled, searchAddress, verifyBusiness }: StepFormProps<V>) {
  return (
    <>
      {step.sections.map((section) => (
        // A fieldset never shrinks below its content, and an input's own width (20 characters) at twice the text
        // size is wider than a 360px screen, so the section ran off it. FormSection takes no class: this wrapper
        // lets its fieldset shrink. Fieldset itself should (a note for the merge).
        <div key={section.id} className="min-w-0 [&>fieldset]:min-w-0">
          <FormSection legend={section.legend} description={section.description} disabled={disabled}>
            {section.fields.map((field) =>
              field.kind === "select" ? (
                <SelectField key={field.name} field={field} value={values[field.name]} error={errors[field.name]} onChange={(v) => onChange(field.name, v)} />
              ) : (
                <FormFields key={field.name} fields={[field]} values={values} errors={errors} onChange={onChange} onBlur={onBlur} searchAddress={searchAddress} />
              ),
            )}
            {identity
              .filter((i) => i.section === section.id)
              .map((i) => (
                <BusinessIdentity
                  key={i.name}
                  identity={i}
                  id={fieldId(i.name)}
                  value={String(values[i.name] ?? "")}
                  onChange={(digits) => onChange(i.name, digits)}
                  error={errors[i.name as keyof V & string]}
                  disabled={disabled}
                  verify={verifyBusiness}
                />
              ))}
          </FormSection>
        </div>
      ))}
    </>
  );
}
