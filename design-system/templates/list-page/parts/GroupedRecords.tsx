import type { Format } from "@/lib/format";
import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { Stack } from "@/components/ui/stack";

// Restricted amounts never enter the browser. An incomplete sum must not look like a zero.
export type Amount = number | null | "restricted";

export function sumValues(values: Amount[]): Amount {
  if (values.includes("restricted")) return "restricted";
  if (values.includes(null)) return null;
  return values.reduce<number>((sum, value) => typeof value === "number" ? sum + value : sum, 0);
}

export function displayAmount(f: Format, value: Amount, format: (n: number) => string) {
  if (value === "restricted") return f.text({ en: "Restricted", ko: "권한 없음" });
  if (value === null) return f.text({ en: "Unavailable", ko: "값 없음" });
  return format(value);
}

export function useGroupVisibility() {
  const [closed, setClosed] = useState<string[]>([]);
  return {
    visible: (key: string) => !closed.includes(key),
    toggle: (key: string) => setClosed(keys => keys.includes(key) ? keys.filter(k => k !== key) : [...keys, key]),
  };
}

interface GroupProps<T> {
  visibility: ReturnType<typeof useGroupVisibility>;
  matched: T[];
  page?: T[];
  group: (row: T) => string;
  value: (row: T) => Amount;
  format: (value: number) => string;
  label: (group: string) => string;
  locked?: boolean;
  children: (row: T) => ReactNode;
}

/** Group the visible rows after pagination. Counts and group totals span every matching page. */
export function GroupedRecords<T extends { id: string }>({ visibility, matched, page, group, value, format, label, locked, children }: GroupProps<T>) {
  const f = useFormat();
  const sum = (rows: T[]) => displayAmount(f, sumValues(rows.map(value)), format);
  function byGroup(rows: T[]) {
    const result = new Map<string, T[]>();
    for (const row of rows) {
      const key = group(row);
      if (!result.has(key)) result.set(key, []);
      result.get(key)!.push(row);
    }
    return result;
  }
  const groups = byGroup(matched);
  const visible = page ? byGroup(page) : groups;
  return (
    <Stack gap="md" className="min-w-0 wrap-anywhere tabular-nums">
      <Stack role="status" direction="row" wrap justify="between" gap="xs">
        <strong>{f.text({ en: `Total (${matched.length}) · ${sum(matched)}`, ko: `전체 ${matched.length}건 합계 · ${sum(matched)}` })}</strong>
        {page && <span>{f.text({ en: `This page · ${sum(page)}`, ko: `이 페이지 소계 · ${sum(page)}` })}</span>}
      </Stack>
      {Array.from(visible, ([key, rows]) => {
        const all = groups.get(key)!;
        const expanded = visibility.visible(key);
        const Icon = expanded ? ChevronDown : ChevronRight;
        return (
          <section key={key} className="min-w-0 border-t border-line pt-xs">
            <h2>
              <Button variant="ghost" aria-expanded={expanded} disabled={locked}
                onClick={() => visibility.toggle(key)}>
                <Icon aria-hidden />
                {f.text({ en: `${label(key)} (${all.length}) · ${sum(all)}`, ko: `${label(key)} ${all.length}건 · ${sum(all)}` })}
              </Button>
            </h2>
            {expanded && <ul>{rows.map(row => <li key={row.id} className="py-sm">{children(row)}</li>)}</ul>}
          </section>
        );
      })}
    </Stack>
  );
}
