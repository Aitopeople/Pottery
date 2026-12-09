import type * as React from "react";
import { Fieldset, FieldsetLegend } from "@/components/ui/fieldset";

export interface SettingsSectionProps {
  /** What the group of settings is about, in two or three words: "Store details". Screen readers repeat it. */
  legend: string;
  /** One sentence on what these settings change, when the legend alone does not say it. */
  description?: string;
  /** True while the form saves: every control inside is locked, and keeps its value. */
  disabled?: boolean;
  children: React.ReactNode;
}

/**
 * One group of related settings: a Fieldset named by its legend. A section holds two to six Fields; fewer
 * and it joins a neighbour, more and it splits. It has no save button of its own: the page has one.
 */
export function SettingsSection({ legend, description, disabled, children }: SettingsSectionProps) {
  return (
    <Fieldset disabled={disabled}>
      <FieldsetLegend>{legend}</FieldsetLegend>
      {description && <p className="text-body-sm text-fg-subtle">{description}</p>}
      {children}
    </Fieldset>
  );
}
