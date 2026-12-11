import { forwardRef, useId } from "react";
import { Button } from "@/components/ui/button";

export interface WizardDoneProps {
  /** That it was sent: "Payout application received". */
  title: string;
  /** What happens now, and how long it takes. */
  description: string;
  /** What to do meanwhile, or what comes after. */
  next?: string[];
  /** The way out: where people go from here. */
  action: string;
  onAction: () => void;
}

/**
 * In place of the steps once the values were sent: that they were, what happens now (a review that takes days, a
 * check that follows) and what to do meanwhile, then the way out. Focus moves to its heading, since the button
 * that was pressed is gone.
 */
export const WizardDone = forwardRef<HTMLHeadingElement, WizardDoneProps>(function WizardDone({ title, description, next = [], action, onAction }, ref) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-md">
      <h2 ref={ref} id={titleId} tabIndex={-1} className="text-heading-sm font-semibold text-fg focus:outline-none">
        {title}
      </h2>
      <p className="text-body-md text-fg">{description}</p>
      {next.length > 0 && (
        <ul className="flex list-disc flex-col gap-2xs ps-lg text-body-sm text-fg">
          {next.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {/* The way out names a place, which can be longer than a button's line on a narrow screen with large text: the
          button grows in height and wraps (set from here, since a class on Button cannot undo its own). */}
      <div className="[&>button]:h-auto [&>button]:min-h-(--spacing-control-md) [&>button]:max-w-full [&>button]:whitespace-normal">
        <Button onClick={onAction}>
          <span className="py-2xs whitespace-normal break-keep wrap-break-word">{action}</span>
        </Button>
      </div>
    </section>
  );
});
