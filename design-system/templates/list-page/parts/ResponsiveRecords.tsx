import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { nextSort } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { sample } from "@/lib/sample";
import { RecordTable, selectionLabels, type RecordTableProps } from "./RecordTable";

// Both layouts render the same controls in field order. Save the record ID, never its position.
const records = "tbody tr, [data-record]";
const header = "thead, [data-list-controls]";
const controls = 'summary, button, a[href], [role="checkbox"], input:not([type="hidden"]), select, textarea, [tabindex="0"]';
type Focus = { id?: string; control: number; portal: boolean };

type ResponsiveProps<T> = RecordTableProps<T> & { primaryKeys?: string[]; getRowLabel?: (row: T) => string };

export function ResponsiveRecords<T>(props: ResponsiveProps<T>) {
  const host = useRef<HTMLDivElement>(null);
  const rem = useRef<HTMLSpanElement>(null);
  const restore = useRef<Focus | null>(null);
  const [cards, setCards] = useState(false);
  const { rows, getRowId } = props;

  useLayoutEffect(() => {
    const root = host.current!;
    const unit = rem.current!;
    const pending = restore.current;
    restore.current = null;
    if (pending) {
      const group = pending.id === undefined ? root.querySelector(header)
        : root.querySelectorAll(records)[rows.findIndex(row => getRowId(row) === pending.id)];
      const targets = group?.querySelectorAll<HTMLElement>(controls);
      // The card's More fields disclosure has no equivalent in the table. Stay in its row.
      const target = pending.portal ? group?.querySelector<HTMLElement>('[aria-haspopup="menu"]')
        : targets?.[pending.control] ?? targets?.[targets.length - 1];
      const focus = () => { if (document.activeElement === document.body) target?.focus(); };
      // Base UI releases the menu focus trap as the portal unmounts.
      if (pending.portal) queueMicrotask(focus);
      else focus();
    }
    if (typeof ResizeObserver === "undefined") return;
    function measure() {
      const width = root.getBoundingClientRect().width;
      if (!width) return;
      const narrow = width < 40 * unit.getBoundingClientRect().width;
      if (cards === narrow) return;
      // Menu items live in a portal. Return to the owning trigger when its menu unmounts.
      const focused = document.activeElement;
      const menu = focused?.closest('[role="menu"]');
      const active = menu ? Array.from(root.querySelectorAll('[aria-haspopup="menu"][aria-expanded="true"]'))
        .find(trigger => trigger.getAttribute("aria-controls") === menu.id || trigger.id === menu.getAttribute("aria-labelledby")) : focused;
      const group = active?.closest(header + ", " + records);
      if (active && group && root.contains(group)) {
        const index = Array.from(root.querySelectorAll(records)).indexOf(group);
        restore.current = {
          id: index < 0 ? undefined : getRowId(rows[index]),
          portal: !!menu,
          control: Array.from(group.querySelectorAll(controls)).indexOf(active),
        };
      }
      setCards(narrow);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(unit);
    measure();
    return () => observer.disconnect();
  }, [cards, rows, getRowId]);

  return (
    <div className="relative min-w-0" ref={host}>
      <span ref={rem} aria-hidden className="invisible absolute size-[1rem]" />
      {cards ? <RecordCards {...props} /> : <RecordTable {...props} />}
    </div>
  );
}

function RecordCards<T>({ primaryKeys, columns, label, rows, getRowId, getRowLabel, sort, onSortChange, selected = [], onSelectedChange, selectionDisabled, loading, loadingRows, loadingLabel }: ResponsiveProps<T>) {
  const labels = selectionLabels();
  const more = sample({ en: "More fields", ko: "추가 정보" });
  const ids = rows.map(getRowId);
  const all = ids.length > 0 && ids.every(id => selected.includes(id));
  const sorts = columns.filter(col => col.sortable);
  return (
    <div className="flex flex-col gap-sm" aria-busy={loading || undefined}>
      {(onSelectedChange || sorts.length > 0) && <div data-list-controls="" className="flex flex-wrap items-center gap-sm">
        {onSelectedChange && (
          <label className="flex items-center gap-xs text-body-sm">
            <Checkbox aria-label={labels.selectAll} disabled={loading || selectionDisabled} checked={all}
              indeterminate={!all && ids.some(id => selected.includes(id))}
              onCheckedChange={checked => onSelectedChange(checked ? [...new Set([...selected, ...ids])] : selected.filter(id => !ids.includes(id)))} />
            {labels.selectAll}
          </label>
        )}
        {sorts.length > 0 && (
          <div role="group" aria-label={sample({ en: "Sort by", ko: "정렬 기준" })} className="flex flex-wrap items-center gap-xs">
            <span className="text-body-sm text-fg-subtle">{sample({ en: "Sort by", ko: "정렬 기준" })}</span>
            {sorts.map(col => {
              const direction = sort?.key === col.key ? sort.direction : null;
              const Icon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ArrowUpDown;
              return (
                <Button key={col.key} variant={direction ? "secondary" : "ghost"} size="sm"
                  aria-pressed={!!direction} onClick={() => onSortChange(nextSort(sort, col.key, col.sortFirst))}>
                  {col.header}
                  <Icon aria-hidden />
                  {direction && <span className="sr-only">{direction === "asc"
                    ? sample({ en: "Ascending", ko: "오름차순" }) : sample({ en: "Descending", ko: "내림차순" })}</span>}
                </Button>
              );
            })}
          </div>
        )}
      </div>}
      {loading ? (
        <>
          <span className="sr-only">{loadingLabel}</span>
          {Array.from({ length: loadingRows ?? (rows.length || 5) }, (_, i) => <Skeleton key={i} className="h-[8rem]" />)}
        </>
      ) : (
        <ul aria-label={label} className="flex flex-col gap-sm">
          {rows.map(row => {
            const id = getRowId(row);
            const field = (col: typeof columns[number]) => (
              <div key={col.key} className="flex flex-wrap items-baseline justify-between gap-x-md gap-y-3xs">
                <dt className="flex items-center gap-xs text-fg-subtle">
                  {col === columns[0] && onSelectedChange && (
                    <Checkbox disabled={selectionDisabled} checked={selected.includes(id)} aria-label={labels.selectRow(id)}
                      onCheckedChange={checked => onSelectedChange(checked ? [...selected, id] : selected.filter(s => s !== id))} />
                  )}
                  {col.header}
                </dt>
                <dd className="min-w-0 max-w-full [&_.whitespace-nowrap]:whitespace-normal">{col.cell(row)}</dd>
              </div>
            );
            const details = primaryKeys ? columns.filter(col => !primaryKeys.includes(col.key)) : [];
            return (
              <li key={id} data-record="">
                <Card variant="filled">
                  <dl className="flex flex-col gap-xs text-body-sm wrap-anywhere">
                    {columns.filter(col => !details.includes(col)).map(field)}
                  </dl>
                  {details.length > 0 && (
                    <details className="text-body-sm wrap-anywhere">
                      <summary aria-label={`${more} · ${getRowLabel?.(row) ?? id}`}
                        className="min-h-control-md cursor-pointer py-xs pointer-coarse:min-h-touch focus-visible:outline-2 focus-visible:outline-focus">
                        {more}
                      </summary>
                      <dl className="flex flex-col gap-xs pt-xs">{details.map(field)}</dl>
                    </details>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
