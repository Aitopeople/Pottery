import type * as React from "react";
import { Fieldset, FieldsetLegend } from "@/components/ui/fieldset";

export interface FormSectionProps {
  /** What the group of fields is about, in two or three words. Screen readers repeat it. */
  legend: string;
  /** One sentence on what these fields are for, when the legend alone does not say it. */
  description?: string;
  /** True while the record is sent: every control inside is locked, and keeps its value. */
  disabled?: boolean;
  children: React.ReactNode;
}

/**
 * One group of related fields of the record: a Fieldset named by its legend. A section holds two to six
 * Fields; fewer and it joins a neighbour, more and it splits. It has no button of its own: the page has one.
 */
export function FormSection({ legend, description, disabled, children }: FormSectionProps) {
  return (
    <Fieldset variant="plain" disabled={disabled}>
      <FieldsetLegend>{legend}</FieldsetLegend>
      {description && <p className="text-body-sm text-fg-subtle">{description}</p>}
      {children}
    </Fieldset>
  );
}
