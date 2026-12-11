import type { AddressResult } from "@/components/ui/address-field";
import type { BusinessVerifyResult } from "@/components/ui/business-number-field";
import { FormFields } from "../../form-page/parts/FormFields";
import { FormSection } from "../../form-page/parts/FormSection";
import type { FieldErrors } from "../../form-page/parts/types";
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

/**
 * One step's sections and fields, with form-page's own parts: each section a Fieldset under its legend, each
 * field with its label, help and the error under it, tied to it and linked from the error summary
 * (`#field-<name>`). The rules for a field are form-page's, so they are written once.
 */
export function StepForm<V>({ step, identity, values, errors, onChange, onBlur, disabled, searchAddress, verifyBusiness }: StepFormProps<V>) {
  return (
    <>
      {step.sections.map((section) => (
        <FormSection key={section.id} legend={section.legend} description={section.description} disabled={disabled}>
          <FormFields fields={section.fields} values={values} errors={errors} onChange={onChange} onBlur={onBlur} searchAddress={searchAddress} />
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
      ))}
    </>
  );
}
