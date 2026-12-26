import { useId } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { useFormat } from "@/components/ui/pottery-provider";
import { editLabel, refusedTitle } from "./words";

/** One step's values as the review reads them. */
export interface ReviewSection {
  title: string;
  items: { name: string; label: string; value: string; error?: string }[];
}

export interface ReviewStepProps {
  sections: ReviewSection[];
  /** Go to a step to change its values; it comes back here after. */
  onEdit: (index: number) => void;
  /** What happens once the values are sent, said before the button. */
  outcome: string;
  /** Refusals from the service that no field holds: said above the steps. */
  unplaced?: string[];
  /** True while the values are sent: nothing here can be changed. */
  disabled?: boolean;
}

/**
 * The last step, which asks nothing: every step's values again, read rather than edited (`DescriptionList`), each
 * step with Edit, and what happens once they are sent. A value the service refused is marked at its value in
 * words, so people see which value and which step before they go there.
 */
export function ReviewStep({ sections, onEdit, outcome, unplaced = [], disabled }: ReviewStepProps) {
  const f = useFormat();
  const refusedId = useId();
  const headingId = useId();
  return (
    <div className="flex flex-col gap-lg">
      {unplaced.length > 0 && (
        <Alert tone="danger" aria-labelledby={refusedId}>
          <AlertTitle id={refusedId}>{refusedTitle(f)}</AlertTitle>
          {unplaced.map((message) => (
            <AlertDescription key={message}>{message}</AlertDescription>
          ))}
        </Alert>
      )}
      {sections.map((section, index) => (
        <section key={section.title} aria-labelledby={`${headingId}-${index}`} className="flex flex-col gap-sm border-b border-line-subtle pb-lg last-of-type:border-b-0">
          <div className="flex flex-wrap items-center justify-between gap-xs">
            <h3 id={`${headingId}-${index}`} className="text-body-md font-semibold text-fg">
              {section.title}
            </h3>
            <Button variant="secondary" size="sm" aria-label={editLabel(f, section.title)} disabled={disabled} focusableWhenDisabled onClick={() => onEdit(index)}>
              {f.text({ en: "Edit", ko: "수정" })}
            </Button>
          </div>
          <DescriptionList labels={f.text({ en: { empty: "Not given" }, ko: { empty: "입력하지 않음" } })}>
            {section.items.map((item) => (
              <DescriptionItem key={item.name} term={item.label}>
                {item.error ? (
                  <>
                    {item.value || <span className="text-fg-subtle">{f.text({ en: "Not given", ko: "입력하지 않음" })}</span>}
                    <span className="mt-3xs block text-label-sm font-medium text-danger-fg">{item.error}</span>
                  </>
                ) : (
                  item.value
                )}
              </DescriptionItem>
            ))}
          </DescriptionList>
        </section>
      ))}
      <p className="text-body-sm text-fg-subtle">{outcome}</p>
    </div>
  );
}
