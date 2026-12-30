import * as React from "react";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { empty: "Not provided" };
const koreanLabels: typeof defaultLabels = { empty: "입력되지 않음" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

const LabelsContext = React.createContext(defaultLabels);

export interface DescriptionListProps extends React.ComponentProps<"dl"> {
  /**
   * `auto` (default): one column, two once the list's own width reaches `container.md`. `1`: always one
   * column, for a narrow panel or values that read best stacked.
   */
  gridClassName?: string;
  columns?: "auto" | 1;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
}

/**
 * Terms and their values, the fields of one record read rather than edited: a member's email, plan, joined
 * date. One or two columns by the space it gets.
 */
export function DescriptionList({ columns = "auto", gridClassName, labels, className, children, ...props }: DescriptionListProps) {
  const l = useLabels(allLabels, labels);
  return (
    // The wrapper is the container the columns follow, so a list in a side panel stays one column.
    <div data-slot="description-list" data-columns={columns} className={cn("@container", className)}>
      <dl className={cn("grid grid-cols-1 gap-x-(--description-list-column-gap) gap-y-(--description-list-row-gap)", columns === "auto" && !/(?:^|[\s:])!?grid-cols-/.test(gridClassName ?? "") && "@md:grid-cols-2", gridClassName)} {...props}>
        <LabelsContext.Provider value={l}>{children}</LabelsContext.Provider>
      </dl>
    </div>
  );
}

export interface DescriptionItemProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What the value is: "Email", "Plan". */
  term: React.ReactNode;
  actions?: React.ReactNode;
  empty?: React.ReactNode;
  /** The value. Nothing (null, undefined or "") shows a dash, read as `labels.empty`. */
  children?: React.ReactNode;
  /** `full` takes the whole row in two columns, for a long value such as an address or a note. */
  span?: "auto" | "full";
}

const isEmpty = (node: React.ReactNode) => node == null || node === "" || node === false;

/** One term and its value. */
export function DescriptionItem({ term, actions, empty, span = "auto", className, children, ...props }: DescriptionItemProps) {
  const l = React.useContext(LabelsContext);
  return (
    <div data-slot="description-item" data-span={span} className={cn("flex min-w-0 flex-col gap-3xs", span === "full" && "col-span-full", className)} {...props}>
      <dt className="text-label-sm text-fg-subtle">{term}</dt>
      <dd className="text-body-sm wrap-anywhere text-fg">
        {isEmpty(children) ? empty ?? (
          <>
            <span aria-hidden className="text-fg-subtle">
              —
            </span>
            <span className="sr-only">{l.empty}</span>
          </>
        ) : (
          children
        )}
        {actions != null && <div data-slot="description-actions" className="flex flex-wrap items-center gap-xs">{actions}</div>}
      </dd>
    </div>
  );
}
