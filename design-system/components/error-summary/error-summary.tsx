import * as React from "react";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { title: "There is a problem" };
const koreanLabels: typeof defaultLabels = { title: "입력한 내용을 확인해 주세요" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface ErrorSummaryError {
  /** The `id` of the field the message is about; the message links to `#id`. */
  id: string;
  /** What is wrong and how to fix it, the same words as the error next to the field. */
  message: React.ReactNode;
}

export interface ErrorSummaryProps extends Omit<React.ComponentProps<"div">, "title" | "children"> {
  /** One entry per invalid field, in the order the fields appear. Empty renders nothing. */
  errors: ErrorSummaryError[];
  /** Reveal a hidden step or tab. Resolve once the destination can be focused. */
  revealField?: (id: string) => void | Promise<void>;
  onRevealError?: (id: string, cause: unknown) => void;
  /** The heading. Defaults to `labels.title`, "There is a problem". */
  title?: React.ReactNode;
  /** Context for this list, such as why the user has been taken back to an earlier step. */
  description?: React.ReactNode;
  /** The heading's level, to fit the page's outline. */
  headingLevel?: 2 | 3;
  /**
   * Change it (a submit count, say) to take focus again while the summary stays shown, as after a second
   * submit that still fails. The summary always takes focus when it appears.
   */
  focusKey?: unknown;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
}

/** The first thing a person can type into or choose inside `target`, or `target` itself. */
function focusTarget(target: HTMLElement): HTMLElement {
  if (target.matches("input, select, textarea, button, [tabindex]")) return target;
  const controls = target.querySelectorAll<HTMLElement>("input:not([type=hidden]), select, textarea, button, [tabindex]:not([tabindex='-1'])");
  return Array.from(controls).find((control) => {
    if (control.matches(":disabled, [type=hidden]") || control.closest("[hidden], [inert], [aria-hidden=true], [aria-disabled=true]")) return false;
    for (let el: HTMLElement | null = control; el; el = el.parentElement) {
      if (getComputedStyle(el).display === "none") return false;
    }
    return getComputedStyle(control).visibility === "visible";
  }) ?? target;
}

/**
 * The errors of a submitted form, above the form: it takes focus when it appears, and each message links to
 * its field. Follows the GOV.UK error summary pattern.
 */
export function ErrorSummary({ errors, revealField, onRevealError, title, description, headingLevel = 2, focusKey, labels, className, ...props }: ErrorSummaryProps) {
  const l = useLabels(allLabels, labels);
  const ref = React.useRef<HTMLDivElement>(null);
  const shown = errors.length > 0;
  const navigation = React.useRef(0);
  React.useEffect(() => () => { navigation.current++; }, [shown, focusKey]);

  React.useEffect(() => {
    if (shown) ref.current?.focus();
  }, [shown, focusKey]);

  if (!shown) return null;
  const Heading = headingLevel === 3 ? "h3" : "h2";

  const goTo = async (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const link = event.currentTarget;
    const doc = link.ownerDocument;
    const attempt = ++navigation.current;
    if (revealField) {
      event.preventDefault();
      try {
        await revealField(id);
        await new Promise<void>(done => requestAnimationFrame(() => done()));
      } catch (cause) {
        if (attempt === navigation.current && link.isConnected) onRevealError?.(id, cause);
        return;
      }
      if (attempt !== navigation.current || !link.isConnected) return;
    }
    const target = doc.getElementById(id);
    if (!target) return; // Let the browser follow the hash.
    event.preventDefault();
    // Bring the field's label into view with it: the label says what the field is.
    const label = Array.from(doc.querySelectorAll("label")).find((l) => l.htmlFor === id) ?? target.closest("fieldset")?.querySelector("legend") ?? target;
    label.scrollIntoView?.({ block: "start" });
    focusTarget(target).focus({ preventScroll: true });
  };

  return (
    <div ref={ref} tabIndex={-1} data-slot="error-summary" className={cn("rounded-md border border-danger-line bg-danger-subtle p-md text-danger-fg focus:outline-2 focus:-outline-offset-2 focus:outline-danger-fg", className)} {...props}>
      <div role="alert" className="flex flex-col gap-xs">
        <Heading data-slot="error-summary-title" className="text-body-md font-semibold">
          {title ?? l.title}
        </Heading>
        {description && <div className="text-body-sm">{description}</div>}
        <ul data-slot="error-summary-list" className="flex flex-col gap-2xs">
          {errors.map((error) => (
            <li key={error.id}>
              <a
                href={`#${error.id}`}
                tabIndex={0}
                onClick={(event) => goTo(event, error.id)}
                className="inline-flex min-h-(--spacing-lg) min-w-(--spacing-lg) max-w-full items-center rounded-sm text-body-sm font-medium underline underline-offset-4 wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {error.message}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
