import { CheckIcon, MinusIcon } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useFormat } from "@/components/ui/pottery-provider";
import type { MemberPermission, MemberRole } from "./types";
import { rolesTableLabel } from "./words";

export interface RoleTableProps {
  roles: MemberRole[];
  permissions: MemberPermission[];
}

/**
 * What each role can do, read-only: the roles in one line each, then a row per permission and a column per
 * role. Each cell says yes or no in words beside its mark, never by colour or an icon alone. Changing what a role
 * may do is another page (a role editor), not this table.
 */
export function RoleTable({ roles, permissions }: RoleTableProps) {
  const f = useFormat();
  const yes = f.text({ en: "Can", ko: "가능" });
  const no = f.text({ en: "Can't", ko: "불가" });
  return (
    <div className="flex flex-col gap-lg">
      <dl className="flex flex-col gap-sm">
        {roles.map((r) => (
          <div key={r.value} className="flex flex-col gap-3xs">
            <dt className="text-body-sm font-semibold text-fg">{r.label}</dt>
            <dd className="text-body-sm text-fg-subtle break-keep">{r.description}</dd>
          </div>
        ))}
      </dl>
      <Table surface="outlined" aria-label={rolesTableLabel(f)}>
        <TableHeader>
          <TableRow>
            <TableHead>{f.text({ en: "Permission", ko: "권한" })}</TableHead>
            {roles.map((r) => (
              <TableHead align="center" key={r.value} className="whitespace-nowrap">
                {r.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {permissions.map((p) => (
            <TableRow key={p.id}>
              <TableHead scope="row">
                <span className="font-medium break-keep">{p.label}</span>
              </TableHead>
              {roles.map((r) => {
                const can = p.roles.includes(r.value);
                return (
                  <TableCell align="center" key={r.value}>
                    <span className={`inline-flex items-center gap-2xs whitespace-nowrap ${can ? "text-fg" : "text-fg-subtle"}`}>
                      {can ? <CheckIcon aria-hidden size={16} /> : <MinusIcon aria-hidden size={16} />}
                      {can ? yes : no}
                    </span>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
