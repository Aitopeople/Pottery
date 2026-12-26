import { Fieldset, FieldsetLegend } from "@/components/ui/fieldset";
import { Skeleton } from "@/components/ui/skeleton";
import { VStack } from "@/components/ui/stack";

export interface SettingsLoadingProps {
  /** The page's real sections: their legends, and how many Fields each has. */
  sections: { legend: string; fields: number }[];
  /** What a screen reader hears while the values load: "Loading settings". */
  status: string;
}

/**
 * The form's shape while the saved values load: the real section legends, with a Skeleton for each label
 * and control, so nothing moves when the values arrive. There is no save button until there is something
 * to save.
 */
export function SettingsLoading({ sections, status }: SettingsLoadingProps) {
  return (
    <VStack gap="lg" aria-busy="true">
      <span role="status" className="sr-only">
        {status}
      </span>
      {sections.map((section) => (
        <Fieldset variant="plain" key={section.legend} disabled>
          <FieldsetLegend>{section.legend}</FieldsetLegend>
          {Array.from({ length: section.fields }, (_, i) => (
            <VStack key={i} gap="2xs">
              <Skeleton className="h-(--spacing-sm) w-1/4" />
              <Skeleton className="h-(--spacing-control-md) w-full" />
            </VStack>
          ))}
        </Fieldset>
      ))}
    </VStack>
  );
}
