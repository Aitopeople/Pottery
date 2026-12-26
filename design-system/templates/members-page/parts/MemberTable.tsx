import type * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useFormat } from "@/components/ui/pottery-provider";
import { ResponsiveRecords } from "../../shared/parts/ResponsiveRecords";
import type { Member } from "./types";

/** A column after the person: the role, the content's fields, the Korean example's contact, the row's action. */
export interface MemberColumn<T> {
  key: string;
  header: React.ReactNode;
  cell: (member: T) => React.ReactNode;
  width?: number;
  minWidth?: number;
  align?: "left" | "right";
}

export interface MemberTableProps<T extends Member> {
  /** The table's name for screen readers: who the rows are. */
  label: string;
  members: T[];
  /** The viewer's member id: that row says "You". */
  you: string;
  columns: MemberColumn<T>[];
  /** Rows are on their way: skeleton rows of the table's own size. */
  loading?: boolean;
  loadingRows?: number;
  loadingLabel: string;
}

/**
 * The people of the workspace, one row each: who they are (picture, name, email, and "You" on the viewer's
 * own row), then the columns the page passes in. It is only rendered with rows or while they load; an empty
 * list is ListEmpty, outside the table. Names and emails wrap in their cell; the table scrolls sideways in its
 * own container when needed. Narrow layouts show each member in field order.
 */
export function MemberTable<T extends Member>({ label, members, you, columns, loading, loadingRows, loadingLabel }: MemberTableProps<T>) {
  const f = useFormat();
  const youLabel = f.text({ en: "You", ko: "나" });
  return (
    <ResponsiveRecords<T>
      label={label}
      onSortChange={() => {}}
      loadingLabel={loadingLabel}
      getRowId={(m) => m.id}
      rows={members}
      sort={null}
      loading={loading}
      loadingRows={loadingRows}
      columns={[
        {
          key: "person",
          minWidth: 208,
          header: f.text({ en: "Name", ko: "이름" }),
          cell: (m) => (
            <div className="flex min-w-0 items-center gap-sm">
              <Avatar name={m.name} size="sm" decorative />
                <span className="flex flex-wrap items-center gap-xs">
                  <span className="text-body-sm font-medium text-fg break-keep wrap-anywhere">{m.name}</span>
                  {m.id === you && <Badge tone="primary">{youLabel}</Badge>}
                </span>
            </div>
          ),
        },
        { key: "email", header: f.text({ en: "Email", ko: "이메일" }), minWidth: 176, flex: 2, cell: m => m.email },
        ...columns,
      ]}
    />
  );
}
