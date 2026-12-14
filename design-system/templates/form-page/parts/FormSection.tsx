import * as React from "react";
import { Fieldset } from "@/components/ui/fieldset";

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
 * One group of related fields of the record: a Fieldset named by its heading. A section holds two to six
 * Fields; fewer and it joins a neighbour, more and it splits. It has no button of its own: the page has one.
 */
export function FormSection({ legend, description, disabled, children }: FormSectionProps) {
  const heading = React.useId();
  return (
    <div className="grid min-w-0 items-start gap-md border-t border-line-subtle pt-lg @min-[42rem]:grid-cols-[1fr_2fr] @min-[42rem]:gap-xl">
      <div className="flex min-w-0 flex-col gap-2xs wrap-anywhere">
        <h2 id={heading} className="text-section-title font-semibold text-fg">{legend}</h2>
        {description && <p className="text-body-sm text-fg-subtle">{description}</p>}
      </div>
      <Fieldset aria-labelledby={heading} variant="plain" disabled={disabled}>
        {children}
      </Fieldset>
    </div>
  );
}
