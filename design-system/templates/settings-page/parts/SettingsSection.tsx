import * as React from "react";
import { Fieldset } from "@/components/ui/fieldset";

export interface SettingsSectionProps {
  /** What the group of settings is about, in two or three words. Screen readers repeat it. */
  legend: string;
  /** One sentence on what these settings change, when the legend alone does not say it. */
  description?: string;
  /** True while the form saves: every control inside is locked, and keeps its value. */
  disabled?: boolean;
  children: React.ReactNode;
}

/**
 * One group of related settings: a Fieldset named by its heading. A section holds two to six Fields; fewer
 * and it joins a neighbour, more and it splits. It has no save button of its own: the page has one.
 */
export function SettingsSection({ legend, description, disabled, children }: SettingsSectionProps) {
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
