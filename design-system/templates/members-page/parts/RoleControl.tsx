import { Select } from "@/components/ui/select";
import { useFormat } from "@/components/ui/pottery-provider";
import { roleFor } from "./words";
import type { MemberRole } from "./types";

export interface RoleControlProps {
  /** The member's name: it names the control ("Role for Jimin Lee"). */
  name: string;
  /** The member's role, a role's `value`. */
  value: string;
  roles: MemberRole[];
  /** The viewer may change roles. Without it the role is text. */
  editable: boolean;
  /** Why this role cannot change (the last member of the guarded role). With it the role is text, and this sentence under it. */
  locked?: string;
  /** A change is on its way: the control holds the new role and waits. */
  pending?: boolean;
  onChange: (role: string) => void;
}

/**
 * A member's role, changed in the row: the change applies at once and the page says what changed. When it
 * cannot change, the role is plain text and the reason is under it in words; never a control that does nothing.
 */
export function RoleControl({ name, value, roles, editable, locked, pending, onChange }: RoleControlProps) {
  const f = useFormat();
  const label = roles.find((r) => r.value === value)?.label ?? value;
  if (!editable || locked) {
    return (
      <div className="flex min-w-[min(10rem,100%)] flex-col gap-3xs wrap-anywhere">
        <span className="text-body-sm text-fg">{label}</span>
        {locked && <span className="text-label-sm text-fg-subtle break-keep">{locked}</span>}
      </div>
    );
  }
  return (
    <Select
      aria-label={roleFor(f, name)}
      options={roles.map((r) => ({ value: r.value, label: r.label }))}
      value={value}
      disabled={pending}
      onValueChange={(next) => next && next !== value && onChange(next)}
    />
  );
}
